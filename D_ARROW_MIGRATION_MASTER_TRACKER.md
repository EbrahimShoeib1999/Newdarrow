# D-ARROW MIGRATION MASTER TRACKER
## Exhaustive Work Package Inventory, Technical Status & Verified Evidence Ledger

---

# 1. Executive Summary & Work Package Status Dashboard

| WP Code | Domain / Functional Area | Migration Status | Backend Models | Backend API | Frontend Integration | Security / IDOR | Evidence Classification |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **WP-01** | CRM Customers & Contacts | **COMPLETED** | Complete | Complete | Complete | Complete | **[Verified by automated test]** & **[Verified in code]** |
| **WP-02** | CRM Leads & Conversion | **COMPLETED** | Complete | Complete | Complete | Complete | **[Verified by automated test]** & **[Verified in code]** |
| **WP-03** | CRM Deals & Pipelines | **COMPLETED** | Complete | Complete | Complete | Complete | **[Verified by automated test]** & **[Verified in database]** |
| **WP-04** | CRM Activities, Notes & Storage | **COMPLETED** | Complete | Complete | Complete | Complete | **[Verified by automated test]** & **[Verified in code]** |
| **WP-05** | HR Core (Employees & Org) | **MIGRATION PENDING**| Complete | Complete | Firebase (Pending) | Complete (BE) | **[Verified in code]** (BE) / **[Documented but not implemented]** (FE) |
| **WP-06** | HR Attendance & Leaves | **MIGRATION PENDING**| Complete | Complete | Firebase (Pending) | Complete (BE) | **[Verified in code]** (BE) / **[Documented but not implemented]** (FE) |
| **WP-07** | Financial Invoicing & Tax | **MIGRATION PENDING**| Partial | Partial | Firebase (Pending) | Partial | **[Documented but not implemented]** |
| **WP-08** | Financial Ledger & Vouchers | **NOT STARTED** | Not Started | Not Started | Firebase (Pending) | Not Started | **[Proposed architecture]** |
| **WP-09** | Department Tasks & Projects | **ACCEPTED WITH DOCUMENTED LIMITATIONS** | Complete | Complete | Complete | Complete | **[Verified by automated test]** & **[Verified in code]** |
| **WP-10** | Notifications, Audit & Settings | **MIGRATION PENDING**| Partial | Partial | Firebase (Pending) | Partial | **[Documented but not implemented]** |

---

# 2. Detailed Work Package Breakdown & Evidence Classification

### 2.1 WP-01 to WP-04: Customer Relationship Management (CRM)
- **Status**: **100% PRODUCTION READY & VERIFIED**
- **Classification**: **[Verified by automated test]**, **[Verified in code]**, **[Verified in database]**
- **Git Commit**: `15f937e`
- **PostgreSQL Models**: `Customer`, `Lead`, `Deal`, `CrmActivity`, `CrmNotification`, `CrmContract`, `CrmQuotation`, `CrmTask`, `CrmNote`, `CrmAttachment`, `CrmClientReport`, `CrmContactClassification`.
- **Backend Services**: `CustomersService`, `LeadsService`, `DealsService`, `ActivitiesService`, `AttachmentsService`, `CrmStorageService`.
- **Frontend Layer**: `src/features/crm/` fully connected to NestJS via `api-client.ts`. Zero Firestore dependencies remaining in core CRM operations.
- **Verification Evidence**:
  - 92/92 NestJS unit tests passing.
  - 37/37 CRM API acceptance integration tests passing.
  - 38/38 IDOR and cross-tenant security tests passing.
  - Deal-to-Contact relationship verified in live PostgreSQL database via read-only SQL inspection.
  - Local disk storage adapter with authenticated download endpoints verified (`/api/crm/attachments/:id/download`).
- **Remaining Workflow Caveat**:
  - `ContractBuilderForm.tsx` (lines 666-715) calls `TaskService.createTask()`, which writes to Firestore `companies/{companyId}/tasks`. This is addressed in WP-09.

---

### 2.2 WP-05: Human Resources Core (Employees, Departments, Branches)
- **Status**: **MIGRATION PENDING (Backend Built, Frontend Needs Switching)**
- **Classification**: **[Verified in code]** (Backend) / **[Documented but not implemented]** (Frontend Cutover)
- **PostgreSQL Models**:
  - `Employee`: `id`, `companyId`, `employeeNumber`, `firstName`, `lastName`, `email`, `department`, `position`, `salary`, `hireDate`, `status`, `userId`. **[Verified in code]** (`prisma/schema.prisma`).
  - `Branch`: `id`, `companyId`, `name`, `createdAt`, `updatedAt`, `deletedAt`. **[Verified in code]** (`prisma/schema.prisma`).
- **Backend Services & Controllers**:
  - `EmployeesController` (`/api/employees`) **[Verified in code]** (`backend/src/hr/employees.controller.ts`).
  - `EmployeesService` (CRUD, tenant-scoped, company membership sync). **[Verified in code]**.
- **Current Blocker / Gap**:
  - Frontend `src/features/people/api/employees.ts` imports and invokes `firebase/firestore`.
  - Need to switch frontend calls to `apiClient.get('/api/employees')`.

---

### 2.3 WP-06: HR Attendance, Leave Requests & Shifts
- **Status**: **MIGRATION PENDING (Backend Built, Frontend Needs Switching)**
- **Classification**: **[Verified in code]** (Backend) / **[Documented but not implemented]** (Frontend Cutover)
- **PostgreSQL Models**:
  - `Attendance`: `id`, `companyId`, `employeeId`, `date`, `checkIn`, `checkOut`, `status`, `totalHours`. **[Verified in code]** (`schema.prisma`).
  - `LeaveRequest`: `id`, `companyId`, `employeeId`, `leaveType`, `startDate`, `endDate`, `status`, `reason`, `approvedBy`. **[Verified in code]** (`schema.prisma`).
- **Backend Services & Controllers**:
  - `AttendanceController` (`/api/attendance`) **[Verified in code]**.
  - `LeaveRequestsController` (`/api/leaves`) **[Verified in code]**.
- **Current Blocker / Gap**:
  - Frontend `src/features/people/api/attendance.ts` and `leaves.ts` call Firestore subcollections.
  - Shift scheduling models not yet in Prisma schema.

---

### 2.4 WP-07: Financial Foundation & Invoicing (ZATCA Phase 2)
- **Status**: **MIGRATION PENDING (Prisma Draft Exists, Expansion Required)**
- **Classification**: **[Documented but not implemented]**
- **PostgreSQL Models**:
  - `Invoice`: `id`, `companyId`, `invoiceNumber`, `customerId`, `amount`, `status`, `dueDate`. **[Verified in code]** (`schema.prisma`).
- **Required New PostgreSQL Models**:
  - `InvoiceItem` (line items with VAT 15%, unit price, discount). **[Proposed architecture]**.
  - `ZatcaMetadata` (cryptographic hash SHA-256, QR code TLV Base64, compliance stamp). **[Proposed architecture]**.
- **Current Blocker / Gap**:
  - Frontend `src/features/billing/api/` uses Firestore (`companies/{id}/invoices`).

---

### 2.5 WP-08: Financial Ledger, Vouchers & Expense Management
- **Status**: **NOT STARTED (Requires Complete Schema & Backend Implementation)**
- **Classification**: **[Proposed architecture]**
- **Required PostgreSQL Models**:
  - `ChartOfAccounts`, `JournalEntry`, `JournalLineItem`, `PaymentVoucher`.
- **Current Blocker / Gap**:
  - Existing app uses lightweight Firestore documents for expenses without double-entry validation.
  - Architecture requires strict double-entry debits=credits validation at the database level.

---

### 2.6 WP-09: Department Tasks & Contract Conversion
- **Status**: **ACCEPTED WITH DOCUMENTED LIMITATIONS (Uncommitted Implementation)**
- **Classification**: **[Verified by automated test]**, **[Verified in code]**, **[Verified in database]**
- **Target Database**: `darrow_dev` (PostgreSQL 16)
- **PostgreSQL Models**:
  - `DepartmentTask`: Core operational task model with self-referencing hierarchy (`parentId`), sprint (`sprintId`), contract (`contractId`, `serviceItemId`), sequence ordering, priority, status, and tags.
  - `TaskComment`: Discussion threads linked to tasks and users.
  - `Sprint`: Milestone planning intervals with company isolation.
  - `TaskTimeLog`: Billable hours logging linked to tasks and users.
  - `TaskHistory`: Automatic audit trail recording task changes.
  - `TaskAttachment`: Filesystem binary storage metadata via `StorageService`.
- **Backend Services & Controllers**:
  - `TasksService`, `TaskValidationService`, `TasksController`, `CommentsController`, `SprintsController`, `TaskAttachmentsController`.
  - Transactional `convertContractToTasks` with dual-layer concurrency guarantee (PostgreSQL partial unique index `DepartmentTask_contract_service_main_unique_idx` + pessimistic row lock `SELECT ... FOR UPDATE`).
- **Frontend Layer**:
  - `src/features/tasks/api/tasks.service.ts` fully decoupled from Firebase Firestore.
  - `src/features/tasks/api/comments.service.ts` fully decoupled from Firestore subcollections.
  - `src/features/crm/components/ContractBuilderForm.tsx` converted from client loop to atomic `POST /api/v1/tasks/convert-contract`.
- **Verification Evidence**:
  - 99/99 backend unit tests passing (6/6 suites, including `src/tasks/tasks.spec.ts`).
  - 150/150 full backend E2E tests passing (10/10 suites).
  - 13/13 tasks functional E2E tests passing (`test/tasks.e2e-spec.ts`).
  - 6/6 multi-tenant IDOR security tests passing (`test/tasks-security.e2e-spec.ts`).
  - 7/7 concurrency and idempotency tests passing (`test/tasks-concurrency.e2e-spec.ts` via `Promise.all`).
  - Physical database scan: 0 duplicate records verified across all 39 contracts and all tenants.
  - Builds: `tsc -p tsconfig.json` clean (0 errors), `tsc -b && vite build` clean (0 errors, 6,331 modules).
- **Documented Known Limitations**:
  - **A. Prisma Migration Baseline:** Development database was provisioned through `prisma db push` and direct DDL; `_prisma_migrations` does not currently exist. A safe, non-destructive baselining strategy is documented in `WP09_PRISMA_BASELINE_STRATEGY.md`, but execution is deferred to controlled infrastructure operations. No destructive migration is authorized.
  - **B. Legacy Firebase Attachments:** Historical Firebase storage binaries have not been bulk-migrated. Legacy URLs remain supported where applicable, while new task attachments use the NestJS filesystem storage abstraction. Historical binary migration remains pending.
  - **C. Task Notifications:** `task-notifications.service.ts` retains an active Firestore dependency. Cross-module notification migration belongs to WP-10. This dependency must not be removed prematurely.
  - **D. Real-Time:** WP-09 does not introduce WebSocket/Socket.IO infrastructure. The frontend uses standard React Query invalidation and optimistic UI updates. Absence of WebSockets is not classified as a defect without an explicit business requirement.
- **Git Working Tree Status**:
  - Implementation is fully verified locally, but all source changes and new files currently remain uncommitted in the local Git working tree. Preservation of uncommitted changes is strictly enforced.

---

### 2.7 WP-10: Notifications, Audit Logs, Settings & Custom Modules
- **Status**: **MIGRATION PENDING (Mixed State)**
- **Classification**: **[Documented but not implemented]**
- **PostgreSQL Models**:
  - `CrmNotification`: Exists for CRM. **[Verified in code]**.
  - Global `Notification` model required for cross-module alerts. **[Proposed architecture]**.
  - `AuditLog` model required for universal change-tracking. **[Proposed architecture]**.
  - `ModuleDefinition` & `CustomRecord` (Hybrid EAV/JSONB). **[Proposed architecture]**.

---

# 3. Work Package Execution Order & Dependency Graph

```
[WP-01..04: CRM] (Verified & Accepted)
       |
       v
[WP-09: Department Tasks] (Sprint 1: Closes Contract-to-Tasks Loop)
       |
       v
[SaaS Foundation: Tenancy, Subscriptions, Entitlements] (Sprint 2)
       |
       +----------------------------+
       |                            |
       v                            v
[WP-05/06: HR Core & Leaves]  [WP-07/08: Finance & Invoicing]
(Sprint 3)                    (Sprint 4)
       |                            |
       +----------------------------+
       |
       v
[Custom Modules Engine] (Sprint 5)
       |
       v
[WP-10 & Complete Firebase Decoupling] (Sprint 6)
```
