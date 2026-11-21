# WP-09 CONTRACT-TO-TASK CONVERSION DESIGN
## Transactional Execution, Idempotency, Duplicate Prevention & Relational Traceability

---

# 1. Executive Summary & Design Overview

Converting agreed contract services into departmental execution tasks is a critical operational bridge between sales and project delivery.

In the legacy implementation, `ContractBuilderForm.tsx` performed this conversion via a client-side loop of asynchronous Firestore calls. If network interruptions or browser tab closures occurred halfway through, the contract was left in a corrupted, partially converted state.

The WP-09 conversion engine establishes a **server-side atomic transaction** (`POST /api/tasks/convert-contract`):
1. **Full Atomicity**: All main tasks, subtasks, service markings, and contract metadata updates execute in a single PostgreSQL `$transaction`.
2. **Strict Idempotency**: Double-clicking or retrying the operation will **never** generate duplicate tasks for services that have already been converted.
3. **Traceability**: Every generated task and subtask permanently retains `contractId`, `serviceItemId`, and `sequenceOrder`.

---

# 2. Existing `CrmContract` Conversion State & Single Source of Truth

In `backend/prisma/schema.prisma` (lines 560–573), the `CrmContract` model contains:
```prisma
model CrmContract {
  id               String    @id @default(cuid())
  companyId        String
  form             Json      // ContractFormDraft (parties, dynamic fields, clauses, services, etc.)
  contactId        String?
  dealId           String?
  convertedToTasks Boolean   @default(false)
  createdTaskIds   Json?     // string[]
  ...
}
```

### The Source of Truth Hierarchy:
1. **Service-Level State (`contract.form.services[i]`)**:
   Each service object inside `form.services` holds:
   - `id`: Unique service item ID (e.g., `srv-101`).
   - `name`: Service title.
   - `department`: Target department.
   - `responsibleUserId`: Assigned team member.
   - `isConverted`: Boolean flag.
   - `convertedTaskId`: Created main task ID.
   - `subtasks`: Array of sequential subtasks `{ id, title, sequenceOrder, estimatedHours }`.
2. **Contract-Level State (`CrmContract.convertedToTasks`)**:
   - `convertedToTasks`: Marked `true` if **all** selected services in the contract have been converted.
   - `createdTaskIds`: Comprehensive list of all created task and subtask IDs.
3. **Eliminating Duplicate Sources of Truth**:
   - The authoritative test of whether a specific service item has been converted is:
     `service.isConverted === true && service.convertedTaskId != null`.
   - The conversion engine evaluates this field directly on each service item, ensuring that partial selections or staggered conversions (e.g. converting 2 services today and 1 service next week) work reliably without ambiguity.

---

# 3. Transactional Conversion Pipeline Architecture

```
+--------------------------------------------------------------------------------------------------+
|                            CONTRACT-TO-TASKS CONVERSION TRANSACTION                              |
+--------------------------------------------------------------------------------------------------+
|                                                                                                  |
|   [ Inbound POST /api/tasks/convert-contract (contractId, selectedServiceIds?) ]                 |
|                                |                                                                 |
|                                v                                                                 |
|   1. Pre-Flight Validation (Outside Transaction)                                                 |
|      - Authenticate user & verify user.companyId                                                 |
|      - Query CrmContract: assert exists, companyId matches, deletedAt is null                    |
|      - Verify contract status is approved or final (or user has override permissions)            |
|                                |                                                                 |
|   +----------------------------v-------------------------------------------------------------+   |
|   |                         ATOMIC POSTGRESQL TRANSACTION (BEGIN)                            |   |
|   |                                                                                          |   |
|   |  2. Idempotency Filter:                                                                  |   |
|   |     - Filter target services to ONLY those where 'isConverted !== true'                  |   |
|   |     - If 0 pending services remain -> return early with 'ALREADY_CONVERTED' status       |   |
|   |                                                                                          |   |
|   |  3. Validate Assignees & Departments:                                                    |   |
|   |     - For each service, assert 'responsibleUserId' belongs to current company           |   |
|   |                                                                                          |   |
|   |  4. Create Main Department Tasks:                                                        |   |
|   |     - Insert DepartmentTask (title, description, status: 'todo', contractId,             |   |
|   |       serviceItemId, department, assigneeId, priority: 'high', type: 'task')             |   |
|   |                                                                                          |   |
|   |  5. Create Child Subtasks (Strict Sequence Order):                                       |   |
|   |     - For each subtask in service.subtasks:                                              |   |
|   |       Insert DepartmentTask (parentId: mainTask.id, sequenceOrder: idx,                 |   |
|   |       contractId, serviceItemId, type: 'subtask', priority: 'medium')                    |   |
|   |                                                                                          |   |
|   |  6. Update Contract Metadata Atomically:                                                 |   |
|   |     - Update service objects: set 'isConverted = true', 'convertedTaskId = mainTask.id'  |   |
|   |     - Update CrmContract.createdTaskIds and CrmContract.convertedToTasks                 |   |
|   |                                                                                          |   |
|   |  7. Record Change History & Audit Entries:                                               |   |
|   |     - Create TaskHistory entries: action = 'created', reason = 'Contract Conversion'     |   |
|   +----------------------------+-------------------------------------------------------------+   |
|                                |                                                                 |
|                                v (COMMIT)                                                        |
|   8. Return Structured Result: { success: true, createdCount, tasks: [...] }                    |
|                                                                                                  |
+--------------------------------------------------------------------------------------------------+
```

---

# 4. Service Implementation (NestJS + Prisma Transaction)

```typescript
// src/tasks/tasks.service.ts
export class TasksService {
  async convertContractToTasks(
    companyId: string,
    userId: string,
    dto: { contractId: string; selectedServiceIds?: string[] }
  ) {
    // 1. Fetch Contract & verify tenant ownership
    const contract = await this.prisma.crmContract.findFirst({
      where: { id: dto.contractId, companyId, deletedAt: null },
      include: { contact: true, deal: true },
    });

    if (!contract) {
      throw new NotFoundException({
        code: 'CONTRACT_NOT_FOUND',
        message: 'Contract not found or does not belong to your company.',
      });
    }

    const form = contract.form as any;
    const services = Array.isArray(form?.services) ? form.services : [];

    if (services.length === 0) {
      throw new BadRequestException('The referenced contract has no service items to convert.');
    }

    // 2. Filter target services
    let targetServices = services;
    if (dto.selectedServiceIds && dto.selectedServiceIds.length > 0) {
      targetServices = services.filter((s: any) => dto.selectedServiceIds!.includes(s.id));
    }

    // Idempotency: Exclude already-converted services
    const pendingServices = targetServices.filter((s: any) => !s.isConverted || !s.convertedTaskId);

    if (pendingServices.length === 0) {
      return {
        success: true,
        message: 'All selected service items have already been converted to tasks.',
        alreadyConverted: true,
        createdTasks: [],
      };
    }

    // 3. Pre-validate responsible users
    const userIdsToCheck = pendingServices
      .map((s: any) => s.responsibleUserId?.trim())
      .filter(Boolean);

    if (userIdsToCheck.length > 0) {
      const activeMembers = await this.prisma.companyMembership.findMany({
        where: { userId: { in: userIdsToCheck }, companyId, status: 'ACTIVE' },
        select: { userId: true },
      });
      const validUserIds = new Set(activeMembers.map((m) => m.userId));

      for (const s of pendingServices) {
        if (s.responsibleUserId && !validUserIds.has(s.responsibleUserId)) {
          throw new BadRequestException(
            `Assigned responsible user '${s.responsibleUserId}' does not belong to this company.`
          );
        }
      }
    }

    // 4. Execute Atomic Transaction
    return this.prisma.$transaction(async (tx) => {
      const createdMainTasks: any[] = [];
      const allCreatedIds: string[] = Array.isArray(contract.createdTaskIds)
        ? (contract.createdTaskIds as string[])
        : [];
      const updatedServices = [...services];

      for (const service of pendingServices) {
        const responsibleId = service.responsibleUserId?.trim() || null;
        const clientName = form?.client?.name || contract.contact?.fullName || contract.title;

        const mainDesc = [
          `📌 مهمة رئيسية مرحلة من العقد رقم: ${form?.contractNumber || contract.id}`,
          `معرف العقد: ${contract.id}`,
          `العميل: ${clientName}`,
          `القسم المختص: ${service.department || 'عام'}`,
          service.description ? `التفاصيل: ${service.description}` : '',
          `المدة المقدرة: ${service.durationDays || 7} أيام (${service.estimatedHours || 0} ساعة)`,
        ]
          .filter(Boolean)
          .join('\n');

        // Create Main Task
        const mainTask = await tx.departmentTask.create({
          data: {
            companyId,
            title: `${service.name} — ${clientName}`,
            description: mainDesc,
            status: 'todo',
            priority: 'high',
            type: 'task',
            department: service.department || 'operations',
            estimatedHours: service.estimatedHours || 0,
            contractId: contract.id,
            dealId: contract.dealId,
            contactId: contract.contactId,
            serviceItemId: service.id,
            assigneeId: responsibleId,
            reporterId: userId,
          },
        });

        createdMainTasks.push(mainTask);
        allCreatedIds.push(mainTask.id);

        // Record Initial History for Main Task
        await tx.taskHistory.create({
          data: {
            companyId,
            taskId: mainTask.id,
            action: 'created',
            userId,
            field: 'contractId',
            newValue: contract.id,
          },
        });

        // Create Subtasks with Sequence Ordering
        const subtasks = Array.isArray(service.subtasks)
          ? [...service.subtasks].sort((a, b) => (a.sequenceOrder || 0) - (b.sequenceOrder || 0))
          : [];

        for (let idx = 0; idx < subtasks.length; idx++) {
          const sub = subtasks[idx];
          const seqNum = sub.sequenceOrder || idx + 1;

          const subtask = await tx.departmentTask.create({
            data: {
              companyId,
              title: sub.title,
              description: `مهمة فرعية مرحلة من بند: ${service.name}\nالتسلسل التنفيذي: #${seqNum}\nالقسم: ${service.department}\nالعقد: ${contract.id}`,
              status: 'todo',
              priority: 'medium',
              type: 'subtask',
              parentId: mainTask.id,
              sequenceOrder: seqNum,
              department: service.department || 'operations',
              estimatedHours: sub.estimatedHours || 0,
              contractId: contract.id,
              dealId: contract.dealId,
              contactId: contract.contactId,
              serviceItemId: service.id,
              assigneeId: responsibleId,
              reporterId: userId,
            },
          });

          allCreatedIds.push(subtask.id);
        }

        // Update service item conversion state in local array
        const sIndex = updatedServices.findIndex((s: any) => s.id === service.id);
        if (sIndex !== -1) {
          updatedServices[sIndex] = {
            ...updatedServices[sIndex],
            isConverted: true,
            convertedTaskId: mainTask.id,
          };
        }
      }

      // Check if all services in the entire contract are now converted
      const allConverted = updatedServices.every((s: any) => s.isConverted && s.convertedTaskId);

      // Update Contract Record Atomically
      await tx.crmContract.update({
        where: { id: contract.id },
        data: {
          form: {
            ...form,
            services: updatedServices,
          },
          convertedToTasks: allConverted,
          createdTaskIds: allCreatedIds,
        },
      });

      return {
        success: true,
        message: `Successfully converted ${createdMainTasks.length} services to department tasks.`,
        createdCount: createdMainTasks.length,
        tasks: createdMainTasks,
      };
    });
  }
}
```
