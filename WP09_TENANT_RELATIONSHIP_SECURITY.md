# WP-09 TENANT RELATIONSHIP SECURITY & CROSS-TENANT ISOLATION
## Defense-in-Depth Relational Verification & Cross-Tenant Reference Prevention

---

# 1. Executive Summary & Zero-Trust Relational Policy

In a multi-tenant enterprise architecture, tenant isolation is not merely filtering queries by `companyId`. It requires **strict referential partition security**:

> **The Sovereign Tenant Rule**: A record owned by Tenant A (`companyId = "A"`) must **NEVER** reference, be linked to, or mutate any entity owned by Tenant B (`companyId = "B"`), even if a malicious user provides valid UUIDs of foreign entities.

Furthermore, frontend-supplied `companyId` parameters are treated as **completely untrusted**. The tenant context is derived authoritatively and exclusively from the authenticated user's physical `CompanyMembership` verified by `JwtStrategy`.

---

# 2. Comprehensive Relational Audit Across All 11 Task References

| Reference Field | Target Entity | DB-Level Constraint | Service-Level Validation Required | Security Risk if Unchecked |
| :--- | :--- | :--- | :--- | :--- |
| **`assigneeId`** | `User` | Foreign Key `User.id` | **MANDATORY**: Assert `CompanyMembership.findUnique({ userId: assigneeId, companyId })` exists and `status == ACTIVE`. | Assigning a task to a competitor company's employee. |
| **`reporterId`** | `User` | Foreign Key `User.id` | **MANDATORY**: Derived strictly from `req.user.id`. | Impersonating another user as the task reporter. |
| **`parentId`** | `DepartmentTask` | Foreign Key `DepartmentTask.id` | **MANDATORY**: Query `where: { id: parentId, companyId, deletedAt: null }`. Must exist. | Attaching a subtask to another company's confidential project. |
| **`sprintId`** | `Sprint` | Foreign Key `Sprint.id` | **MANDATORY**: Query `where: { id: sprintId, companyId, deletedAt: null }`. Must exist. | Injecting tasks into another company's sprint burndown board. |
| **`contractId`**| `CrmContract` | Foreign Key `CrmContract.id` | **MANDATORY**: Query `where: { id: contractId, companyId, deletedAt: null }`. Must exist. | Fabricating operational tasks tied to another company's legal contract. |
| **`dealId`** | `Deal` | Foreign Key `Deal.id` | **MANDATORY**: Query `where: { id: dealId, companyId, deletedAt: null }`. Must exist. | Exposing sales deal linkages to foreign tenants. |
| **`contactId`** | `Customer` | Foreign Key `Customer.id` | **MANDATORY**: Query `where: { id: contactId, companyId, deletedAt: null }`. Must exist. | Linking tasks to another company's private customer account. |
| **`serviceItemId`**| Service item in contract | Stored as String ID | **MANDATORY**: Validate `serviceItemId` belongs to the verified `contract.form.services` array. | Corrupting service line-item accounting. |
| **`TaskComment.taskId`**| `DepartmentTask` | Foreign Key `DepartmentTask.id` | **MANDATORY**: Verify `task.companyId === user.companyId`. | Reading or posting comments on another tenant's task. |
| **`TaskComment.authorId`**| `User` | Foreign Key `User.id` | **MANDATORY**: Enforce `authorId === req.user.id`. | Forging comments under another user's identity. |
| **`TaskAttachment.taskId`**| `DepartmentTask` | Foreign Key `DepartmentTask.id` | **MANDATORY**: Verify `task.companyId === user.companyId`. | Uploading or downloading attachments across tenant boundaries. |

---

# 3. Database vs. Service-Level Enforcement Architecture

### 3.1 Why Service-Level Assertion is Mandatory Alongside Foreign Keys
In PostgreSQL, foreign keys traditionally point to a primary key (`id: String`). However, because `User.id` is globally unique across the system (enforced by the One-Account-One-Company rule), a foreign key alone (`REFERENCES "User"("id")`) proves that the user exists in the system, but **does not natively prove they belong to the same company**.

Therefore, D-Arrow implements a **Two-Tier Verification Guard**:
1. **Tier 1 (Database Level)**: Foreign keys guarantee referential integrity (`ON DELETE CASCADE` or `ON DELETE SET NULL`), preventing orphaned pointers and dangling IDs.
2. **Tier 2 (Service Layer Pre-Flight Validator)**: The `TaskValidationService` executes an atomic pre-flight check asserting that every referenced ID belongs to the current tenant before any database insertion or mutation occurs.

---

# 4. Service-Level Pre-Flight Validator Implementation Pattern

```typescript
// src/tasks/tasks-validator.service.ts
import { Injectable, BadRequestException, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';

@Injectable()
export class TaskValidationService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Validates all entity relationships before creating or updating a task.
   * Throws BadRequestException immediately if any reference violates company ownership.
   */
  async validateTaskReferences(
    companyId: string,
    refs: {
      assigneeId?: string | null;
      parentId?: string | null;
      sprintId?: string | null;
      contractId?: string | null;
      dealId?: string | null;
      contactId?: string | null;
    }
  ): Promise<void> {
    // 1. Validate Assignee belongs to company
    if (refs.assigneeId) {
      const membership = await this.prisma.companyMembership.findFirst({
        where: {
          userId: refs.assigneeId,
          companyId,
          status: 'ACTIVE',
        },
      });
      if (!membership) {
        throw new BadRequestException({
          code: 'INVALID_ASSIGNEE',
          message: 'The assigned user does not exist or does not belong to your company organization.',
        });
      }
    }

    // 2. Validate Parent Task belongs to company (Prevent cross-tenant subtask nesting)
    if (refs.parentId) {
      const parentTask = await this.prisma.departmentTask.findFirst({
        where: {
          id: refs.parentId,
          companyId,
          deletedAt: null,
        },
      });
      if (!parentTask) {
        throw new BadRequestException({
          code: 'INVALID_PARENT_TASK',
          message: 'Referenced parent task not found in your company.',
        });
      }
    }

    // 3. Validate Sprint belongs to company
    if (refs.sprintId) {
      const sprint = await this.prisma.sprint.findFirst({
        where: {
          id: refs.sprintId,
          companyId,
          deletedAt: null,
        },
      });
      if (!sprint) {
        throw new BadRequestException({
          code: 'INVALID_SPRINT',
          message: 'Referenced sprint not found in your company.',
        });
      }
    }

    // 4. Validate Contract belongs to company
    if (refs.contractId) {
      const contract = await this.prisma.crmContract.findFirst({
        where: {
          id: refs.contractId,
          companyId,
          deletedAt: null,
        },
      });
      if (!contract) {
        throw new BadRequestException({
          code: 'INVALID_CONTRACT',
          message: 'Referenced contract not found in your company.',
        });
      }
    }

    // 5. Validate Deal belongs to company
    if (refs.dealId) {
      const deal = await this.prisma.deal.findFirst({
        where: {
          id: refs.dealId,
          companyId,
          deletedAt: null,
        },
      });
      if (!deal) {
        throw new BadRequestException({
          code: 'INVALID_DEAL',
          message: 'Referenced deal not found in your company.',
        });
      }
    }

    // 6. Validate Customer/Contact belongs to company
    if (refs.contactId) {
      const customer = await this.prisma.customer.findFirst({
        where: {
          id: refs.contactId,
          companyId,
          deletedAt: null,
        },
      });
      if (!customer) {
        throw new BadRequestException({
          code: 'INVALID_CUSTOMER',
          message: 'Referenced customer contact not found in your company.',
        });
      }
    }
  }
}
```

---

# 5. Automated Security Test Suite Design

To prove that cross-tenant references are completely impossible, the test suite `backend/test/tasks-security.e2e-spec.ts` must execute the following 7 test scenarios:

1. **Test SEC-01**: Tenant A attempts to create a task referencing Tenant B's `assigneeId` -> **Must return HTTP 400 (`INVALID_ASSIGNEE`)**.
2. **Test SEC-02**: Tenant A attempts to create a subtask with `parentId` pointing to Tenant B's task -> **Must return HTTP 400 (`INVALID_PARENT_TASK`)**.
3. **Test SEC-03**: Tenant A attempts to link a task to Tenant B's `sprintId` -> **Must return HTTP 400 (`INVALID_SPRINT`)**.
4. **Test SEC-04**: Tenant A attempts to convert services on Tenant B's `contractId` -> **Must return HTTP 404/400 (`INVALID_CONTRACT`)**.
5. **Test SEC-05**: Tenant A attempts to read comments from Tenant B's task (`GET /api/tasks/:id/comments`) -> **Must return HTTP 404**.
6. **Test SEC-06**: Tenant A attempts to edit a comment authored by Tenant B -> **Must return HTTP 403 (`Forbidden`)**.
7. **Test SEC-07**: Tenant A attempts to download an attachment belonging to Tenant B -> **Must return HTTP 404**.
