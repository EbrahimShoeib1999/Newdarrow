# D-ARROW — FIREBASE DEPENDENCY & DATA STORAGE INVENTORY

**Inventory Date:** November 19, 2026  
**Status:** Comprehensive Technical Baseline  
**Target:** 100% Decoupling to NestJS + PostgreSQL + Local Storage  

---

## 1. Overview of Firebase Footprint

The legacy D-Arrow frontend application interacts with Firebase across four primary services:
1. **Firebase Authentication:** Client SDK email/password, custom claims (`companyId`, `role`), token refresh, password resets.
2. **Cloud Firestore:** 29+ document collections and subcollections governed by `firestore.rules` (73,340 bytes).
3. **Firebase Storage:** Binary uploads (invoices, receipts, attachments, employee documents, avatars) governed by `storage.rules` (7,734 bytes).
4. **Firebase Local Emulators:** Auth (9099), Firestore (8080), Storage (9199).
*(Note: Cloud Functions are not deployed in this repository).*

---

## 2. Firestore Collection Inventory & Migration Mapping

| # | Collection / Subcollection Path | Owning Feature Domain | Primary Usage & Operations | NestJS + PostgreSQL Target | Current Cutover Status |
|---|---|---|---|---|:---:|
| **1** | `users/{userId}` | `auth`, `users` | User profile, avatar, role, onboarding status, portal access | `User`, `CompanyMembership` | **DUAL-PATH (Backend exists, Auth bridge active)** |
| **2** | `invites/{token}` | `auth`, `companies` | Employee onboarding invitations | `Invitation` model | **DUAL-PATH** |
| **3** | `otpResets/{id}` | `auth` | Password reset OTP verification | `AuthModule` (in-memory / Redis / DB token) | **FIREBASE DEPENDENT** |
| **4** | `publicInvoiceShares/{token}` | `billing` | Public read-only shared invoice links | `FinanceModule` public endpoints | **FIREBASE DEPENDENT** |
| **5** | `audit_logs/{logId}` (Root) | `admin`, `system` | Platform-level audit events | `AuditLog` model in PostgreSQL | **DUAL-PATH** |
| **6** | `companies/{companyId}` | `companies` | Company metadata, slug, activity, default currency | `Company` model in PostgreSQL | **MIGRATED (via `apiClient`)** ✅ |
| **7** | `companies/{id}/settings/{id}` | `companies`, `billing` | Company-specific settings, VAT, branding | `Company.settings` (JSONB) | **MIGRATED (via `apiClient`)** ✅ |
| **8** | `companies/{id}/customers/{id}` | `crm` | Customers and contacts | `Customer` model in PostgreSQL | **MIGRATED (100% PostgreSQL)** ✅ |
| **9** | `companies/{id}/leads/{id}` | `crm` | Sales leads and conversions | `Lead` model in PostgreSQL | **MIGRATED (100% PostgreSQL)** ✅ |
| **10** | `companies/{id}/deals/{id}` | `crm` | Sales pipeline deals | `Deal` model in PostgreSQL | **MIGRATED (100% PostgreSQL)** ✅ |
| **11** | `companies/{id}/activities/{id}` | `crm` | CRM timeline activities | `CrmActivity` model in PostgreSQL | **MIGRATED (100% PostgreSQL)** ✅ |
| **12** | `companies/{id}/notifications/{id}` | `crm` | CRM alert notifications | `CrmNotification` model in PostgreSQL | **MIGRATED (100% PostgreSQL)** ✅ |
| **13** | `companies/{id}/contracts/{id}` | `crm` | Contracts & dynamic clauses | `CrmContract` model in PostgreSQL | **MIGRATED (100% PostgreSQL)** ✅ |
| **14** | `companies/{id}/quotations/{id}` | `crm` | Price quotes and line items | `CrmQuotation` model in PostgreSQL | **MIGRATED (100% PostgreSQL)** ✅ |
| **15** | `companies/{id}/crm_tasks/{id}` | `crm` | CRM entity tasks | `CrmTask` model in PostgreSQL | **MIGRATED (100% PostgreSQL)** ✅ |
| **16** | `companies/{id}/notes/{id}` | `crm` | Entity meeting/client notes | `CrmNote` model in PostgreSQL | **MIGRATED (100% PostgreSQL)** ✅ |
| **17** | `companies/{id}/attachments/{id}` | `crm` | File attachment metadata | `CrmAttachment` model in PostgreSQL | **MIGRATED (Persistent Storage)** ✅ |
| **18** | `companies/{id}/client_reports/{id}`| `crm` | Client meeting & status reports | `CrmClientReport` model in PostgreSQL | **MIGRATED (100% PostgreSQL)** ✅ |
| **19** | `companies/{id}/employees/{id}` | `people` | Employee profiles, job titles, department, salary | `Employee` model in PostgreSQL | **FIREBASE DEPENDENT (Frontend not cut over)** |
| **20** | `companies/{id}/attendance/{id}` | `people` | Clock-in/out records, location, late minutes | `Attendance` model in PostgreSQL | **FIREBASE DEPENDENT (Frontend not cut over)** |
| **21** | `companies/{id}/leave_requests/{id}` | `people` | Vacation, sick leave, approvals | `LeaveRequest` model in PostgreSQL | **FIREBASE DEPENDENT (Frontend not cut over)** |
| **22** | `companies/{id}/hr_schedule_templates/{id}` | `people` | Work schedules, shifts | Proposed `WorkScheduleTemplate` | **FIREBASE DEPENDENT** |
| **23** | `companies/{id}/hr_lateness_policies/{id}` | `people` | Lateness grace periods and deduction rules | Proposed `LatenessPolicy` | **FIREBASE DEPENDENT** |
| **24** | `companies/{id}/invoices/{id}` | `billing` | Sales invoices and items | `Invoice`, `InvoiceItem` in PostgreSQL | **FIREBASE DEPENDENT (Frontend not cut over)** |
| **25** | `companies/{id}/bills/{id}` | `billing` | Supplier bills | Proposed `Bill`, `BillItem` in PostgreSQL | **FIREBASE DEPENDENT** |
| **26** | `companies/{id}/vouchers/{id}` | `billing` | Payment and receipt vouchers | Proposed `Voucher` in PostgreSQL | **FIREBASE DEPENDENT** |
| **27** | `companies/{id}/journals/{id}` | `billing`, `accounting` | Manual & automated journal entries | Proposed `JournalEntry`, `JournalLine` | **FIREBASE DEPENDENT** |
| **28** | `companies/{id}/tasks/{id}` | `tasks` | Department & project tasks | Proposed `Task`, `TaskComment` | **FIREBASE DEPENDENT** |
| **29** | `companies/{id}/conversations/{id}` | `chat` | Direct & group chat channels | Proposed `Conversation`, `Message` | **FIREBASE DEPENDENT** |
| **30** | `companies/{id}/module_definitions/{key}` | `custom-modules` | Custom module schemas and definitions | Proposed `ModuleDefinition` (JSONB schema) | **FIREBASE DEPENDENT** |
| **31** | `companies/{id}/mod_<act>_rec_<key>/{id}` | `custom-modules` | Custom business records | Proposed `ModuleRecord` (JSONB values) | **FIREBASE DEPENDENT** |
| **32** | `companies/{id}/rem_*` | `real-estate` | Properties, units, leases, tenant payments | Proposed `RealEstate` domain | **FIREBASE DEPENDENT** |

---

## 3. Frontend Feature Codebase Audit (Firebase Occurrences)

| Feature Directory | Code File Count | Firebase Imports | Primary Services & Hooks Impacted |
|---|:---:|:---:|---|
| `src/features/auth` | 18 | **58** | `auth.service.ts`, `otp.service.ts`, `map-user.ts`, `use-auth-listener.ts` |
| `src/features/people` | 42 | **27** | `people.service.ts`, `work-schedule.service.ts`, `attendance-notifications.service.ts` |
| `src/features/billing` | 55 | **26** | `billing.service.ts`, `generic-document.service.ts`, `invoice-share.service.ts` |
| `src/features/real-estate` | 38 | **20** | `rem-ops.service.ts`, `rem-lease.service.ts`, `rem-maintenance.service.ts` |
| `src/features/tasks` | 32 | **16** | `tasks.service.ts`, `comments.service.ts`, `task-notifications.service.ts` |
| `src/features/companies` | 14 | **12** | Legacy fallback hooks (main service uses `apiClient`) |
| `src/features/users` | 8 | **11** | `users.service.ts` (platform user queries, profile updates) |
| `src/features/custom-modules` | 23 | **11** | `custom-modules.service.ts` (definitions, record transactions) |
| `src/features/automation` | 12 | **11** | `automation.service.ts`, `rule-engine.service.ts` |
| `src/features/chat` | 16 | **10** | `conversations.service.ts`, `messages.service.ts`, `presence.service.ts` |
| `src/features/facilities` | 14 | **9** | `facilities.service.ts`, `maintenance.service.ts` |
| `src/features/activities` | 10 | **8** | `activity-domain.ts`, `activity-config.service.ts` |
| `src/features/agency` | 12 | **8** | `campaign.service.ts`, `brief.service.ts` |
| `src/features/crm` | 45 | **7** | **Zero active calls** (historical comments and legacy collections base) |
| `src/features/projects` | 18 | **6** | `projects.service.ts` (milestones, deliverables, team assignment) |
| `src/features/school` | 10 | **6** | `students.service.ts`, `classes.service.ts` |
| `src/features/accounting` | 12 | **4** | Chart of accounts, tax reporting |
| `src/features/meetings` | 8 | **4** | `meetings.service.ts` |
| `src/features/admin` | 4 | **4** | `audit-log.service.ts` |
| `src/features/notifications`| 6 | **4** | `notifications.service.ts` (global alert queries) |
| `src/features/assistant` | 6 | **3** | AI prompt history |
| `src/features/portals` | 15 | **0** | **100% decoupled (pure metadata & permission logic)** |
| `src/features/marketing` | 12 | **0** | **100% decoupled** |

---

## 4. Firebase Storage Replacement Architecture

Currently, file uploads outside CRM use Firebase Storage via `storage.rules`:
- Invoices & PDF share documents: `invoices/{companyId}/{invoiceId}/{file}`
- Tasks attachments: `tasks/{companyId}/{taskId}/{file}`
- Custom Module attachments: `custom_modules/{companyId}/{moduleKey}/{recordId}/{file}`
- Employee files: `employees/{companyId}/{employeeId}/{file}`

**Accepted Replacement Pattern (from CRM Migration):**
- Storage Interface: `IStorageService` (`backend/src/storage/storage.interface.ts`).
- Storage Adapter: `LocalStorageAdapter` (`backend/src/storage/local-storage.adapter.ts`).
- Secure Path Pattern: `backend/storage/<domain>/<companyId>/<entityType>/<entityId>/<uuid>.<ext>`.
- Content Delivery: Authenticated streaming via `GET /api/v1/<domain>/attachments/:id/content` with Bearer tokens and Blob URLs.

---

## 5. Firebase Authentication Replacement Plan

- The NestJS `AuthModule` already contains:
  - `POST /api/v1/auth/login` (email/password with bcrypt)
  - `POST /api/v1/auth/register` (company + admin creation)
  - `POST /api/v1/auth/refresh` (JWT refresh token rotation)
  - `POST /api/v1/auth/logout`
- **Transition Strategy:**
  1. The frontend auth store currently has a dual-token mechanism (`idToken` from Firebase, `accessToken` from NestJS).
  2. Once Stage 5 (WP-05 through WP-10) is completed and accepted, the Firebase Auth provider will be switched to native NestJS JWT credentials.
  3. The Firebase SDK initialization in `src/lib/firebase.ts` will be removed in Stage 6.
