# WP-09 FINAL IMPLEMENTATION CHECKLIST & READINESS GATE
## Step-by-Step Execution Sequence, Testing Specifications & Verification Criteria

---

# 1. Executive Summary & Readiness Status

All pre-implementation requirements, architectural refinements, schema normalizations, storage designs, and SQL safety audits for **WP-09 (Department Tasks & Contract Conversion Migration)** are complete.

### Current Status: **READY FOR IMPLEMENTATION AUTHORIZATION**
- **Code & Schema State**: Strictly READ-ONLY preserved. 0 application files modified, 0 migrations executed.
- **Baseline Test Health**: **216/216 Tests Green** (92 unit tests, 124 E2E integration tests).
- **SQL Migration Script**: Generated and audited in `migration_wp09_department_tasks.sql` (0 destructive operations, 0 locks on existing tables).

---

# 2. Step-by-Step Implementation Checklist

Upon receiving explicit user authorization, the implementation will execute according to this exact checklist:

### Phase A: Schema & Database Application
- [ ] **Step A1**: Add normalized models (`DepartmentTask`, `TaskComment`, `Sprint`, `TaskTimeLog`, `TaskHistory`, `TaskAttachment`) to `backend/prisma/schema.prisma`.
- [ ] **Step A2**: Add relation fields to existing parent models (`Company`, `User`, `CrmContract`, `Deal`, `Customer`).
- [ ] **Step A3**: Apply `migration_wp09_department_tasks.sql` to PostgreSQL via `npx prisma db execute`.
- [ ] **Step A4**: Run `npx prisma generate` to update `@prisma/client`.
- [ ] **Step A5**: Run regression test suite to confirm existing 216 tests remain 100% green.

### Phase B: Backend Tasks Module Implementation
- [ ] **Step B1**: Create `backend/src/tasks/dto/`:
  - `create-task.dto.ts`
  - `update-task.dto.ts`
  - `task-filter.dto.ts`
  - `create-comment.dto.ts`
  - `convert-contract-tasks.dto.ts`
  - `create-sprint.dto.ts`
  - `create-time-log.dto.ts`
- [ ] **Step B2**: Create `backend/src/tasks/tasks-validator.service.ts`:
  - Enforces cross-tenant referential validation across all 11 relations.
- [ ] **Step B3**: Create `backend/src/tasks/tasks.service.ts`:
  - Tenant-scoped CRUD with pagination, filtering, and sorting.
  - Subtask hierarchy and sequence ordering.
  - Change history tracking on mutations.
  - Transactional `convertContractToTasks()` with idempotency guards.
- [ ] **Step B4**: Create `backend/src/tasks/tasks.controller.ts`:
  - Protected with `@UseGuards(JwtAuthGuard, PermissionsGuard)`.
  - Exposes RESTful endpoints matching frontend contracts.
- [ ] **Step B5**: Create `backend/src/tasks/comments.controller.ts` & `sprints.controller.ts`.
- [ ] **Step B6**: Create `backend/src/tasks/task-attachments.controller.ts`:
  - Injects `StorageService` for authenticated multipart uploads and streaming downloads.
- [ ] **Step B7**: Register `TasksModule` in `backend/src/app.module.ts`.

### Phase C: Comprehensive Automated Test Suite
- [ ] **Step C1**: Create `backend/src/tasks/tasks.spec.ts` (Unit tests for service logic, calculation, and mapping).
- [ ] **Step C2**: Create `backend/test/tasks.e2e-spec.ts` (API integration tests for all endpoints).
- [ ] **Step C3**: Create `backend/test/tasks-security.e2e-spec.ts`:
  - IDOR cross-tenant read/write tests.
  - Cross-tenant contract conversion rejection.
  - Cross-tenant assignee/parent/sprint rejection.
- [ ] **Step C4**: Execute all backend tests (`npm test` and `npm run test:e2e`). Must achieve **100% pass rate**.

### Phase D: Frontend Service Cutover
- [ ] **Step D1**: Update `src/features/tasks/api/tasks.service.ts`:
  - Replace Firestore calls with `apiClient` calls to `/api/tasks`.
- [ ] **Step D2**: Update `src/features/tasks/api/comments.service.ts`:
  - Replace Firestore subcollection calls with `apiClient` calls to `/api/tasks/:taskId/comments`.
- [ ] **Step D3**: Update `src/features/crm/components/ContractBuilderForm.tsx`:
  - Call `POST /api/tasks/convert-contract` in `handleConvertServicesToTasks()`.
- [ ] **Step D4**: Verify frontend build with `npm run build` (0 TypeScript or bundle errors).

### Phase E: Verification & Final Reports
- [ ] **Step E1**: Perform real UI workflow verification (create task, change status in Kanban, add comment, convert contract).
- [ ] **Step E2**: Produce the 5 required WP-09 completion reports:
  - `WP09_TASKS_IMPLEMENTATION_REPORT.md`
  - `WP09_TASKS_TEST_REPORT.md`
  - `WP09_FIRESTORE_DECOUPLING_REPORT.md`
  - `WP09_DATABASE_MIGRATION_REPORT.md`
  - `WP09_KNOWN_LIMITATIONS.md`
- [ ] **Step E3**: Update `D_ARROW_MIGRATION_MASTER_TRACKER.md` with verified evidence.

---

# 3. Acceptance Criteria Checklist

| Acceptance Criterion | Verification Method | Target Outcome |
| :--- | :--- | :---: |
| **1. Zero Firestore Operations in Tasks** | Code inspection & network monitor | Zero imports of `firebase/firestore` executed during task CRUD or contract conversion. |
| **2. UI Experience Preservation** | Visual & functional testing | Kanban board drag-and-drop, list view filtering, and detail drawers work identically. |
| **3. Contract Conversion Atomicity** | Automated transaction test | Multi-service conversion creates all tasks & subtasks in 1 PostgreSQL transaction. |
| **4. Conversion Idempotency** | Automated retry test | Re-running conversion on already-converted contract returns success with 0 duplicate tasks. |
| **5. Cross-Tenant IDOR Rejection** | Automated security test | Tenant A cannot read, mutate, or link to Tenant B's tasks, comments, or contracts. |
| **6. File Storage Security** | Authenticated download test | Attachments stream with Bearer JWT check; foreign tenant access returns HTTP 404. |
| **7. Regression Safety** | `npm test` & `npm run test:e2e` | Existing 216 tests remain 100% green; frontend `npm run build` succeeds with 0 errors. |
