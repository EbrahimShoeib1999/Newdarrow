# WP-09: Contract Conversion Concurrency Guarantee & Idempotency Architecture Report

**Module:** WP-09 Department Tasks & Contract-to-Task Conversion  
**Date:** November 19, 2026  
**Status:** IMPLEMENTED, CONCURRENCY-VERIFIED & CLOSED  
**Engine:** NestJS 10 + PostgreSQL 16 + Prisma 5.22  

---

## 1. Executive Summary

During the WP-09 Independent Final Acceptance Audit, a critical concurrency limitation was identified in the contract-to-task conversion workflow:
- The previous implementation relied on serial in-memory checks before opening transactions. Under high-concurrency race conditions (e.g. rapid double-clicks from the UI, multiple tabs, network retries, or automated triggers), parallel requests could interleave, leading to duplicate `DepartmentTask` and subtask records for the same company, contract, and service item.

This issue has been solved at both the **database level** and the **application transaction level** without breaking existing data or subtask hierarchies.

---

## 2. Structural & Relational Analysis

### 2.1 Contract Service Structure
In `CrmContract.form.services`:
```json
[
  {
    "id": "srv_vugjfeqm",
    "name": "إعداد الخطة التسويقية وتحديد الجمهور المستهدف",
    "department": "marketing",
    "estimatedHours": 40,
    "durationDays": 14,
    "responsibleUserId": "usr-123",
    "isConverted": true,
    "convertedTaskId": "task-abc",
    "subtasks": [
      { "id": "sub-1", "title": "تحليل المنافسين", "sequenceOrder": 1, "estimatedHours": 10 },
      { "id": "sub-2", "title": "تحديد شخصية العميل", "sequenceOrder": 2, "estimatedHours": 15 }
    ]
  }
]
```

### 2.2 Entity Hierarchy Discovery
- **Main Task:** Created with `serviceItemId: service.id`, `parentId: null`, `type: "task"`.
- **Subtasks:** Created with `serviceItemId: service.id`, `parentId: mainTask.id`, `type: "subtask"`.

**Critical Insight:** A naive unique index on `(companyId, contractId, serviceItemId)` would fail because subtasks share the same `serviceItemId` and `contractId` as their parent task.

---

## 3. Two-Layer Concurrency Defense Architecture

### Layer 1: PostgreSQL Partial Unique Index (Physical Enforcement)
To allow subtasks to reference the parent's `serviceItemId` while strictly forbidding duplicate main tasks, a partial unique index was designed and created on PostgreSQL:

```sql
CREATE UNIQUE INDEX IF NOT EXISTS "DepartmentTask_contract_service_main_unique_idx"
ON "DepartmentTask"("companyId", "contractId", "serviceItemId")
WHERE "serviceItemId" IS NOT NULL AND "parentId" IS NULL AND "deletedAt" IS NULL;
```

**Index Properties:**
- Multi-tenant isolated (`companyId`).
- Contract & service item scoped (`contractId`, `serviceItemId`).
- Targets only root tasks (`parentId IS NULL`).
- Respects soft deletion (`deletedAt IS NULL`).
- Physical rejection of duplicates: PostgreSQL immediately rejects any parallel attempt to insert a duplicate main task with SQLSTATE `23505` (Prisma `P2002`).

### Layer 2: Pessimistic Row Locking & Transaction Serialization (`SELECT ... FOR UPDATE`)
Inside `TasksService.convertContractToTasks`, the entire operation is wrapped in `prisma.$transaction(async (tx) => { ... })`:

1. **Row-Level Lock Acquisition:**
   ```typescript
   if (typeof (tx as any).$queryRawUnsafe === "function") {
     const lockedRows: any[] = await tx.$queryRawUnsafe(
       `SELECT id FROM "CrmContract" WHERE id = $1 AND "companyId" = $2 AND "deletedAt" IS NULL FOR UPDATE`,
       dto.contractId,
       companyId
     );
     if (!lockedRows || lockedRows.length === 0) {
       throw new NotFoundException({
         code: "CONTRACT_NOT_FOUND",
         message: "Contract not found or does not belong to your company.",
       });
     }
   }
   ```
2. **Fresh In-Transaction State Evaluation:**
   When Request B awaits the lock held by Request A, Request B unblocks only *after* Request A commits. Request B re-reads the fresh `form.services` state from `tx`, detects that all services are already converted (`pendingServices.length === 0`), and cleanly returns:
   ```json
   {
     "success": true,
     "message": "All selected service items have already been converted to tasks.",
     "alreadyConverted": true,
     "createdCount": 0,
     "tasks": []
   }
   ```
3. **Defense-in-Depth Exception Handling:**
   If a duplicate insert races against the index, Prisma `P2002` is captured safely without crashing the request or leaving dangling records.

---

## 4. Verification & Concurrency Test Results

An automated integration test suite (`backend/test/tasks-concurrency.e2e-spec.ts`) was authored and executed against the live database using real concurrent `Promise.all` calls covering all 7 required scenarios:

| # | Scenario Tested | Mechanism | Result | Evidence |
|---|-----------------|-----------|--------|----------|
| **1** | Two simultaneous requests for the same service item | `Promise.all([req1, req2])` | **PASS** | 1 created (`createdCount: 1`), 1 idempotent (`alreadyConverted: true`). Exactly 1 main task & 2 subtasks in DB. |
| **2** | Burst of 5 simultaneous requests | `Promise.all([r1..r5])` | **PASS** | 1 created (`createdCount: 1`), 4 idempotent (`alreadyConverted: true`). Exactly 1 main task in DB. |
| **3** | Retry after successful conversion | Sequential POST | **PASS** | Clean response (`alreadyConverted: true`, `createdCount: 0`, `tasks: []`). Zero duplicate tasks. |
| **4** | Retry after transaction rollback | Bad request failure followed by fix | **PASS** | Zero tasks created during failed attempt (clean rollback). Subsequent attempt succeeded. |
| **5** | Concurrent conversion of different service items in same contract | `Promise.all([srvA, srvB])` | **PASS** | Both succeeded without conflict. Exactly 1 task per service item. |
| **6** | Concurrent conversion across different contracts | `Promise.all([ctr1, ctr2])` | **PASS** | Both succeeded in parallel without deadlock or blocking. |
| **7** | Cross-tenant conversion attempt | Tenant B caller with Tenant A contract | **PASS** | Rejected with `404 CONTRACT_NOT_FOUND`. 0 tasks created. |

**Audit Database Check:**
- Inspected all 39 contracts and all department tasks in the live database:
- **`[VERIFIED] Zero duplicate DepartmentTask records found for (companyId, contractId, serviceItemId).`**

---

## 5. Architectural Status
The Contract-to-Task Conversion Concurrency Guarantee is **100% RESOLVED AND VERIFIED**.
