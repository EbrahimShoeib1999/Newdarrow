# D-ARROW — STAGE 5 CURRENT STATE RECONCILIATION AUDIT
**Execution Mode:** STRICT READ-ONLY / EVIDENCE-BASED AUDIT  
**Audit Timestamp:** November 21, 2026  
**Auditor Role:** Principal Enterprise Architect, Database Architect, Migration QA Lead  
**Audit Scope:** Full repository reconciliation (`D_ARROW_MIGRATION_MASTER_TRACKER.md`, Git tree, NestJS Backend, PostgreSQL schema, Frontend features, Test suites, and Architecture designs)

---

## 1. Executive Summary

This audit establishes a strictly reconciled, evidence-based baseline of the unified D-Arrow platform. The objective is to verify actual implementation across all domains, distinguish working code from planned architecture, identify remaining Firebase Firestore dependencies, and calibrate the approved migration execution sequence before authorising subsequent sprints.

### Core Findings
1. **WP-01 to WP-04 (CRM Core, Leads, Deals, Activities & Notifications):**
   - **Status:** **ACCEPTED & CLOSED IN GIT** (Commit `15f937e`).
   - **PostgreSQL Persistence:** Complete (`Customer`, `Lead`, `Deal`, `CrmActivity`, `CrmNotification`, `CrmContract`, `CrmQuotation`, `CrmTask`, `CrmNote`, `CrmAttachment`, `CrmClientReport`, `CrmContactClassification`).
   - **Frontend Decoupling:** Fully cut over to NestJS API client. Zero active Firestore calls remain in `src/features/crm/`.
   - **Test Evidence:** 37/37 CRM API acceptance tests, 38/38 security/IDOR tests, 92/92 CRM unit tests passing.
2. **WP-09 (Department Tasks & Contract Conversion Migration):**
   - **Status:** **IMPLEMENTED & VERIFIED LOCALLY (UNCOMMITTED)**.
   - **PostgreSQL Persistence:** Complete (`DepartmentTask`, `TaskComment`, `TaskTimeLog`, `TaskHistory`, `TaskAttachment`, `Sprint`).
   - **Concurrency Guarantee:** Fully resolved and physically enforced via a PostgreSQL partial unique index (`DepartmentTask_contract_service_main_unique_idx`) and pessimistic row locking (`SELECT ... FOR UPDATE`).
   - **Test Evidence:** 7/7 concurrency integration tests (`Promise.all`), 13/13 tasks functional tests, 6/6 tasks security tests, 0 duplicate records in database scan.
   - **Caveat:** Implementation exists in the local working directory and has not yet been committed or pushed to `origin/main`.
3. **HR / People (WP-05 & WP-06):**
   - **Status:** **DISCONNECTED HYBRID (Backend Partial / Frontend 100% Firebase)**.
   - **Backend:** Basic CRUD exists in `backend/src/hr` for `Employee`, `Attendance`, and `LeaveRequest`.
   - **Missing Backend Models:** `DailyReport`, `WorkSchedule`, `Shift`, `ShiftAssignment`, and `LatenessPolicy` do not exist in PostgreSQL.
   - **Frontend:** `src/features/people/api/` (`people.service.ts`, `attendance-notifications.service.ts`, `daily-reports.service.ts`, `work-schedule.service.ts`) is 100% reliant on Firebase Firestore. Zero E2E tests exist for HR.
4. **Accounting & Finance (WP-07 & WP-08):**
   - **Status:** **DISCONNECTED HYBRID (Invoices Minimal / Ledger Not Started / Frontend 100% Firebase)**.
   - **Backend:** `Invoice` and `InvoiceItem` exist in Prisma with basic CRUD in `backend/src/finance/invoices.controller.ts`.
   - **Missing Backend Models:** `ChartOfAccounts`, `JournalEntry`, `JournalLineItem`, `PaymentVoucher`, `ReceiptVoucher`, `Bill`, `CreditNote`, `CostCenter`, and ZATCA Phase 2 compliance models do not exist.
   - **Frontend:** `src/features/billing/api/billing.service.ts` and `src/features/accounting/services/accountingService.ts` are 100% reliant on Firebase Firestore. Zero E2E tests exist for Finance.
5. **Custom Modules Engine:**
   - **Status:** **ARCHITECTURE ONLY vs LIVE FIRESTORE IMPLEMENTATION**.
   - **Production Frontend:** `src/features/custom-modules/api/custom-modules.service.ts` writes directly to Firestore (`companies/{companyId}/module_definitions` and `companies/{companyId}/mod_<activity>_rec_<key>`).
   - **Backend:** 0% implemented. No NestJS controllers, no PostgreSQL EAV/JSONB models in `schema.prisma`.
6. **Platform Control Plane & SaaS Foundation:**
   - **Status:** **ARCHITECTURE ONLY**.
   - **Architecture:** Complete and rigorous specifications generated (RBAC matrix, tenant provisioning, subscription engine, module entitlement engine).
   - **Backend Implementation:** 0% implemented. No models for `PlatformUser`, `SubscriptionPlan`, `Subscription`, or `CompanyModuleEntitlement` exist in `schema.prisma`.

---

## 2. Reconciled Work Package Status Matrix

| WP Code | Domain / Area | Planned Stage | Actual Implementation Status | Backend Models (Prisma) | Backend API (NestJS) | Frontend Decoupling | Automated Tests Verified | Remaining Firebase Dependency |
|:---:|:---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| **WP-01** | CRM Customers & Contacts | Stage 4 | **Production Ready** | Complete | Complete | Complete | **PASS** (E2E + Unit) | None |
| **WP-02** | CRM Leads & Conversion | Stage 4 | **Production Ready** | Complete | Complete | Complete | **PASS** (E2E + Unit) | None |
| **WP-03** | CRM Deals & Pipelines | Stage 4 | **Production Ready** | Complete | Complete | Complete | **PASS** (E2E + Unit) | None |
| **WP-04** | CRM Activities & Notifications | Stage 4 | **Production Ready** | Complete | Complete | Complete | **PASS** (E2E + Unit) | None (CRM-specific) |
| **WP-09** | Department Tasks & Contract Conversion | Stage 5 / Sprint 1 | **Implemented Locally (Uncommitted)** | Complete | Complete | Complete | **PASS** (99 Unit, 150 E2E) | None |
| **SaaS** | Platform Control Plane & Subscriptions | Stage 5 / Sprint 2 | **Architecture Only** | Not Started | Not Started | Firestore / Mock | None | Frontend Admin queries Firestore `users` & `audit_logs` |
| **WP-05** | HR Core (Employees, Branches, Depts) | Stage 5 / Sprint 3 | **Backend Partial / Frontend Unmigrated** | Partial (`Employee`, `Branch`, `Department`) | Partial (`/api/employees`) | **0% (Firebase)** | None | `companies/{id}/employees` |
| **WP-06** | HR Attendance, Shifts & Leaves | Stage 5 / Sprint 3 | **Backend Partial / Frontend Unmigrated** | Partial (`Attendance`, `LeaveRequest`) | Partial (`/api/attendance`, `/api/leaves`) | **0% (Firebase)** | None | `companies/{id}/attendance`, `daily_reports`, `work_schedules` |
| **WP-07** | Invoicing & ZATCA Phase 2 | Stage 5 / Sprint 4 | **Backend Partial / Frontend Unmigrated** | Minimal (`Invoice`, `InvoiceItem`) | Minimal (`/api/invoices`) | **0% (Firebase)** | None | `companies/{id}/invoices` |
| **WP-08** | Financial Ledger & Vouchers | Stage 5 / Sprint 4 | **Not Started** | None | None | **0% (Firebase)** | None | `companies/{id}/vouchers`, `accounts`, `journals` |
| **WP-10** | Universal Notifications, Audit & Settings | Stage 5 / Sprint 6 | **Partial Architecture / CRM Scoped** | CRM Only (`CrmNotification`, `AuditLog`) | CRM Only | **0% (Firebase)** | CRM Only | Global notifications and system settings on Firestore |
| **CME** | Custom Modules Engine | Stage 5 / Sprint 5 | **Architecture Only (Live on Firestore)** | None | None | **0% (Firebase)** | None | `module_definitions`, `mod_*_rec_*` collections |

---

## 3. Deep-Dive Reconciliation by Domain

### 3.1 WP-04: CRM Activities, Notes, Attachments & Notifications
- **Implementation Verification:**
  - Controllers: [activities.controller.ts](file:///e:/real%20projects/DArrow/NewDArrow/d-arrow-business/backend/src/crm/activities.controller.ts), [notifications.controller.ts](file:///e:/real%20projects/DArrow/NewDArrow/d-arrow-business/backend/src/crm/notifications.controller.ts), [attachments.controller.ts](file:///e:/real%20projects/DArrow/NewDArrow/d-arrow-business/backend/src/crm/attachments.controller.ts).
  - Storage: Local storage adapter implemented in [storage.service.ts](file:///e:/real%20projects/DArrow/NewDArrow/d-arrow-business/backend/src/storage/storage.service.ts) and authenticated download endpoint `/api/crm/attachments/:id/download` verified.
- **Database Ownership:**
  - Tables: `CrmActivity`, `CrmNotification`, `CrmNote`, `CrmAttachment`.
- **Remaining Blockers / Dependencies:**
  - Zero blockers within the CRM domain.
  - *Distinction:* `CrmNotification` is strictly scoped to CRM entities (leads, contacts, deals, crm tasks). Cross-module system-wide notifications belong to WP-10.

---

### 3.2 WP-09: Department Tasks & Contract-to-Task Conversion
- **Implementation Verification:**
  - Backend Module: [tasks.module.ts](file:///e:/real%20projects/DArrow/NewDArrow/d-arrow-business/backend/src/tasks/tasks.module.ts) imported into [app.module.ts](file:///e:/real%20projects/DArrow/NewDArrow/d-arrow-business/backend/src/app.module.ts).
  - Controllers: [tasks.controller.ts](file:///e:/real%20projects/DArrow/NewDArrow/d-arrow-business/backend/src/tasks/tasks.controller.ts), [comments.controller.ts](file:///e:/real%20projects/DArrow/NewDArrow/d-arrow-business/backend/src/tasks/comments.controller.ts), [sprints.controller.ts](file:///e:/real%20projects/DArrow/NewDArrow/d-arrow-business/backend/src/tasks/sprints.controller.ts), [task-attachments.controller.ts](file:///e:/real%20projects/DArrow/NewDArrow/d-arrow-business/backend/src/tasks/task-attachments.controller.ts).
  - Services: [tasks.service.ts](file:///e:/real%20projects/DArrow/NewDArrow/d-arrow-business/backend/src/tasks/tasks.service.ts) (894 lines), [tasks-validator.service.ts](file:///e:/real%20projects/DArrow/NewDArrow/d-arrow-business/backend/src/tasks/tasks-validator.service.ts).
- **PostgreSQL Persistence & Concurrency:**
  - Models in [schema.prisma](file:///e:/real%20projects/DArrow/NewDArrow/d-arrow-business/backend/prisma/schema.prisma): `DepartmentTask`, `TaskComment`, `Sprint`, `TaskTimeLog`, `TaskHistory`, `TaskAttachment`.
  - Concurrency Lock: `SELECT id FROM "CrmContract" WHERE id = $1 AND "companyId" = $2 FOR UPDATE` inside `tx`.
  - Database Constraint: Partial unique index `DepartmentTask_contract_service_main_unique_idx` on `("companyId", "contractId", "serviceItemId") WHERE "serviceItemId" IS NOT NULL AND "parentId" IS NULL AND "deletedAt" IS NULL`.
- **Frontend Decoupling Evidence:**
  - [ContractBuilderForm.tsx](file:///e:/real%20projects/DArrow/NewDArrow/d-arrow-business/src/features/crm/components/ContractBuilderForm.tsx#L630-L700): Client-side creation loop replaced with atomic `apiClient.post("/tasks/convert-contract", ...)`.
  - [tasks.service.ts](file:///e:/real%20projects/DArrow/NewDArrow/d-arrow-business/src/features/tasks/api/tasks.service.ts): All Firestore imports (`getDocs`, `addDoc`, `doc`, `collection`) removed; converted to `apiClient`.
  - [comments.service.ts](file:///e:/real%20projects/DArrow/NewDArrow/d-arrow-business/src/features/tasks/api/comments.service.ts): Decoupled from Firestore; converted to `apiClient`.
- **Test Evidence:**
  - Concurrency Test Suite: [tasks-concurrency.e2e-spec.ts](file:///e:/real%20projects/DArrow/NewDArrow/d-arrow-business/backend/test/tasks-concurrency.e2e-spec.ts) (7/7 tests passed).
  - Tasks Functional Suite: [tasks.e2e-spec.ts](file:///e:/real%20projects/DArrow/NewDArrow/d-arrow-business/backend/test/tasks.e2e-spec.ts) (13/13 tests passed).
  - Tasks Security Suite: [tasks-security.e2e-spec.ts](file:///e:/real%20projects/DArrow/NewDArrow/d-arrow-business/backend/test/tasks-security.e2e-spec.ts) (6/6 tests passed).
  - Total E2E tests: **150 / 150 passing across all suites**.
  - Total Unit tests: **99 / 99 passing**.
  - Frontend Build: `tsc -b && vite build` passed (0 errors, 6,331 modules transformed).
- **Status & Git Blocker:**
  - **The implementation is 100% verified locally, but is UNCOMMITTED.** All changes are in the working tree.

---

### 3.3 CRM & Tasks Integration Status
- **Analysis:** In previous audits, the final remaining CRM link was the `ContractBuilderForm.tsx` Firestore task-generation loop.
- **Current State:**
  - `ContractBuilderForm.tsx` now dispatches an atomic call to NestJS `/tasks/convert-contract`.
  - `CrmTask` (sales/lead follow-ups) and `DepartmentTask` (post-sale execution) are distinctly decoupled in PostgreSQL models and API endpoints.
  - When a contract is approved and converted, it produces `DepartmentTask` entities with `contractId`, `serviceItemId`, and `dealId` links intact.
  - **Verdict:** CRM Tasks integration is **100% COMPLETE**. There are no outstanding CRM dependencies on Firestore.

---

### 3.4 HR / People (WP-05 & WP-06)
- **Backend Reality:**
  - Models: `Employee`, `Attendance`, `LeaveRequest`, `Branch`, `Department`.
  - Controllers: [employees.controller.ts](file:///e:/real%20projects/DArrow/NewDArrow/d-arrow-business/backend/src/hr/employees.controller.ts), [attendance.controller.ts](file:///e:/real%20projects/DArrow/NewDArrow/d-arrow-business/backend/src/hr/attendance.controller.ts), [leave-requests.controller.ts](file:///e:/real%20projects/DArrow/NewDArrow/d-arrow-business/backend/src/hr/leave-requests.controller.ts).
  - Missing Models: Shifts, Work Schedules, Overtime/Lateness policies, and Daily Reports are completely absent from PostgreSQL.
  - Tests: **0 automated tests exist** in `backend/test/` for HR.
- **Frontend Reality:**
  - `src/features/people/api/people.service.ts` (59,324 bytes) connects directly to Firestore `companies/{companyId}/employees`.
  - `src/features/people/api/attendance-notifications.service.ts` queries Firestore `users`.
  - `src/features/people/api/daily-reports.service.ts` (16,152 bytes) writes to Firestore `companies/{companyId}/daily_reports`.
  - `src/features/people/api/work-schedule.service.ts` (53,707 bytes) reads and writes Firestore `work_schedules`.
- **Verdict:** The master tracker's label of "Backend Complete" is misleading. The backend only implements simple CRUD stubs, lacks operational models (shifts, daily reports), has zero automated tests, and the frontend remains 100% reliant on Firebase.

---

### 3.5 Accounting & Finance (WP-07 & WP-08)
- **Backend Reality:**
  - Models: `Invoice`, `InvoiceItem` in `schema.prisma`.
  - Controller: [invoices.controller.ts](file:///e:/real%20projects/DArrow/NewDArrow/d-arrow-business/backend/src/finance/invoices.controller.ts) provides simple CRUD.
  - Missing Models: `ChartOfAccounts`, `JournalEntry`, `JournalLineItem`, `PaymentVoucher`, `ReceiptVoucher`, `Bill`, `CreditNote`, `CostCenter`.
  - Missing ZATCA Phase 2: Cryptographic stamps, ECDSA signing, and QR TLV generation are absent.
  - Tests: **0 automated tests exist** in `backend/test/` for Finance.
- **Frontend Reality:**
  - `src/features/billing/api/billing.service.ts` (30,859 bytes) reads and writes Firestore `companies/{companyId}/invoices` and `vouchers`.
  - `src/features/accounting/services/accountingService.ts` writes directly to Firestore `accounts`, `journals`, `entries`, and `items`.
- **Verdict:** Finance migration is at its earliest stage. The master tracker accurately states WP-08 is "NOT STARTED", but WP-07 has only skeletal invoice tables without double-entry validation or tax compliance.

---

### 3.6 Custom Modules: Existing Firestore vs Planned Engine
- **Existing Production Implementation (Firestore):**
  - Code: [custom-modules.service.ts](file:///e:/real%20projects/DArrow/NewDArrow/d-arrow-business/src/features/custom-modules/api/custom-modules.service.ts) (24,808 bytes), [module-engine.ts](file:///e:/real%20projects/DArrow/NewDArrow/d-arrow-business/src/features/custom-modules/lib/module-engine.ts) (28,344 bytes).
  - Storage: Firestore subcollections:
    - Definitions: `companies/{companyId}/module_definitions/{key}`
    - Dynamic Records: `companies/{companyId}/mod_<activity>_rec_<key>/{id}`
  - Execution: Pure client-side validation and dynamic schema rendering via React.
- **Planned Custom Modules Engine (PostgreSQL / NestJS):**
  - Specifications: [CUSTOM_MODULES_ARCHITECTURE.md](file:///e:/real%20projects/DArrow/NewDArrow/d-arrow-business/CUSTOM_MODULES_ARCHITECTURE.md), [CUSTOM_MODULES_FINAL_DESIGN_DECISIONS.md](file:///e:/real%20projects/DArrow/NewDArrow/d-arrow-business/CUSTOM_MODULES_FINAL_DESIGN_DECISIONS.md).
  - Architecture: Hybrid EAV/JSONB with PostgreSQL GIN indexing, tenant isolation, and marketplace distribution.
  - Current Backend Code: **0% implemented**. No NestJS controllers, services, or Prisma models exist.

---

### 3.7 Platform Control Plane: Architecture vs Actual Code
- **Completed Architecture (Specifications):**
  - 8 comprehensive blueprints exist: `PLATFORM_CONTROL_PLANE_ARCHITECTURE.md`, `PLATFORM_ADMIN_RBAC_MATRIX.md`, `SAAS_FOUNDATION_IMPLEMENTATION_SCOPE.md`, `SUBSCRIPTION_ENGINE_ARCHITECTURE.md`, `TENANT_MANAGEMENT_ARCHITECTURE.md`, `TENANT_PROVISIONING_WORKFLOW.md`, `EXISTING_TENANTS_SAAS_ONBOARDING_PLAN.md`, `MODULE_ENTITLEMENT_ENGINE.md`.
- **Actual Implementation State:**
  - Backend: **0% implemented**. There are no `PlatformAdmin`, `SubscriptionPlan`, `Subscription`, or `CompanyModuleEntitlement` models in `schema.prisma`. There is no `platform` module in `backend/src/`.
  - Database: Multi-tenancy currently relies on `Company`, `User`, and `CompanyMembership` with `CompanyMembership_userId_key` (One Account = One Company).
  - Frontend: `PlatformAdminDashboardPage.tsx` exists, but its user listing and audit logging functions call Firestore collections (`users`, `audit_logs`).

---

## 4. Inconsistencies & Tracker Calibrations

| Item / Claim in Prior Documents | Actual Evidence in Codebase | Severity | Required Calibration |
|:---|:---|:---:|:---|
| **WP-05 & WP-06 Backend marked "Complete" in Tracker** | Backend has only basic CRUD stubs for Employee/Attendance. Models for Shifts, Schedules, and Daily Reports are missing. Zero E2E tests exist. | **HIGH** | Downgrade WP-05/06 Backend to **"Partial / Basic Stubs Only"**. |
| **WP-09 marked "COMPLETED" in Tracker** | Implementation is functionally complete, tested, and concurrency-hardened, but **all files remain uncommitted in the local Git working tree**. | **MEDIUM** | Calibrate status to **"Implemented Locally (Awaiting Commit & Acceptance)"**. |
| **Prisma Migrate Status Code 1** | Prior reports assumed migrations were out of sync. Audit revealed `_prisma_migrations` table **does not exist** in PostgreSQL (managed via `db push`). | **MEDIUM** | Non-destructive baselining strategy is documented in `WP09_PRISMA_BASELINE_STRATEGY.md`, but must not be executed blindly. |
| **HR Daily Reports linking to Tasks** | `daily-reports.service.ts` links daily reports to tasks by updating Firestore `companies/{id}/tasks`. Since tasks are now in PostgreSQL, this creates a split-brain condition for daily reports. | **HIGH** | Must be addressed when migrating WP-05/WP-06. |

---

## 5. Verified Blockers & Dependencies

1. **Uncommitted WP-09 Changes:**
   - The verified WP-09 implementation (`TasksModule`, database partial unique index, concurrency locks, E2E tests, and frontend service rewrites) is sitting in the working directory.
   - *Dependency:* Before starting any new sprint, WP-09 must be officially accepted and committed.
2. **Missing Prisma Migration Baseline:**
   - Staging/Production CI pipelines cannot run `prisma migrate deploy` until the existing live PostgreSQL schema is baselined (`0_init`) using the non-destructive procedure.
3. **Firestore Split-Brain on Secondary Features:**
   - Features like `daily-reports.service.ts` still attempt to write task history into Firestore `tasks`, while the main task UI now reads from PostgreSQL `DepartmentTask`. This cross-boundary dependency will corrupt daily reporting until WP-05/06 are migrated.

---

## 6. Recommended Next Actions & Execution Order

Following the approved execution order:

```
[Step 1: WP-04 Final Acceptance & Closure] (VERIFIED COMPLETE - Commit 15f937e)
                        │
                        ▼
[Step 2: WP-09 Tasks Official Acceptance & Commit] (READY FOR AUTHORIZATION)
                        │
                        ▼
[Step 3: SaaS Foundation & Platform Control Plane] (Sprint 2: Plans, Subscriptions, Entitlements)
                        │
                        ▼
[Step 4: WP-05 & WP-06 HR Core, Attendance & Leaves] (Sprint 3: Full Cutover & Decoupling)
                        │
                        ▼
[Step 5: WP-07 & WP-08 Invoicing, Accounting & ZATCA] (Sprint 4: Double-Entry & Tax Compliance)
                        │
                        ▼
[Step 6: Custom Modules Engine] (Sprint 5: PostgreSQL EAV/JSONB Engine)
                        │
                        ▼
[Step 7: WP-10 Universal Notifications, Audit & Firebase Decoupling] (Sprint 6: Final Decoupling)
                        │
                        ▼
[Step 8: Production Hardening & Baselining]
```

### Immediate Next Step
- **Do NOT begin coding Sprint 2 (SaaS Foundation).**
- Request explicit user authorization to review, stage, commit, and officially close **WP-09 (Department Tasks & Contract Conversion Migration)** so the working tree is clean and baseline tests remain locked in version control.
