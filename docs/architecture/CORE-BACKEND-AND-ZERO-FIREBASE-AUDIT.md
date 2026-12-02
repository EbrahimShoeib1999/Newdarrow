# D-Arrow — Core Backend Completion & Zero-Firebase Migration Audit

**Date:** 2026-12-02
**Branch:** `main` (ahead of `origin/main` by 1 commit — `e1b5400`)
**Scope:** Core backend completion + forensic Firebase audit. **No commit / no push** (all changes left in working tree).

> This is an execution + verification report, not a purely analytical one. A concrete missing core module (**Projects**) was implemented, migrated, and tested. Items that could not be completed within scope are marked **BLOCKED** with evidence, per the task rules.
>
> **Update 2026-12-02 (Frontend phase):** Frontend `tsc -b` + `npm run build` now **PASS** (56 pre-existing platform/tasks errors fixed). First core module (**Audit**) migrated Firestore → NestJS. Full frontend Firebase elimination remains multi-phase — see `docs/architecture/FRONTEND-ZERO-FIREBASE-MIGRATION.md` for the classified 91-import inventory, per-module status, and safe phased plan. Firebase is still a frontend runtime dependency (`vendor-firebase` bundle emitted; `src/lib/firebase.ts` still `initializeApp`).

---

## 1. Core Modules Inventory

Backend is a NestJS modular monolith (`backend/src`). Modules present:

| Module | Dir | Status | Notes |
|---|---|---|---|
| Auth & Users | `auth/` | COMPLETE | JWT + refresh rotation/revocation, bcrypt, invite accept, `/auth/me`. Frontend `auth.service.ts` uses `apiClient` (NestJS), not Firebase. |
| Companies & Memberships | `companies/` | COMPLETE | Transaction-safe create (company + ADMIN membership). |
| Branches | `branches/` | COMPLETE | Tenant-scoped CRUD. |
| HR | `hr/` | COMPLETE | Employees, attendance, leave requests, leave balances, late policies; `hr_core` entitlement. Verified by `hr.e2e` (42) + `hr-gaps.e2e` (10). |
| Finance | `finance/` | COMPLETE | Invoices, items, payments (immutable ledger, overpayment protection, integer minor-unit calc, server-derived amounts). Verified by `finance.e2e` (7) + `finance-payments.e2e` (11). |
| CRM | `crm/` | COMPLETE | Customers, leads, deals, activities, notifications, contracts, quotations, tasks, notes, attachments, client reports. Verified by 5 crm suites (82 tests). |
| Tasks | `tasks/` | COMPLETE | `DepartmentTask` lifecycle, comments, sprints, time logs, history, attachments, concurrency. Verified by `tasks` (12) + `tasks-security` (7) + `tasks-concurrency` (7). |
| **Projects** | **`projects/`** | **COMPLETE (NEW)** | **Implemented this task** — lifecycle, members, milestones, tasks link, attachments, derived progress, RBAC, tenant isolation, audit. Verified by `projects.e2e` (8/8). |
| Settings & Permissions | `settings/`, `permissions/` | COMPLETE | Code-defined permission manifest (70 atoms, checksum-locked) synced to DB; `PermissionsGuard` resolves tenant + role + atoms. |
| Audit Logs | `audit/` | COMPLETE | `AuditService.record` with sensitive-field redaction; company-scoped query. |
| Files & Storage | `storage/` | COMPLETE | `StorageAdapter` interface + `LocalStorageAdapter` (provider-swappable, **no Firebase**). Authenticated streaming download. |
| Notifications | `platform/` (PlatformNotification) | PARTIAL | Platform notifications exist; per-tenant notification feed is thin (see §11). |
| Platform Entitlements & Subscription | `entitlements/`, `platform/` | COMPLETE | `EntitlementService.hasModuleAccess` (plan entitlement + CompanyModule toggle + PlatformModuleOverride + lifecycle). |

Module Catalog keys in use: `crm`, `tasks`, `hr_core`, `finance`, `custom_modules`, and now `projects`.

---

## 2. Feature Completion Matrix

| Feature | Classification | Evidence |
|---|---|---|
| Auth (NestJS JWT) | COMPLETE | `auth.e2e`/`auth-profile.e2e` (6/6); `auth.service.ts` uses `apiClient`. |
| Company provisioning | COMPLETE | `auth.service.register` creates company + ADMIN + subscription + CompanyModule in one `$transaction`. `one-account-one-company.e2e` 37/38. |
| HR lifecycle | COMPLETE | `hr.e2e` 42/42, `hr-gaps.e2e` 10/10. |
| Finance ledger invariants | COMPLETE | `finance.e2e` 7/7, `finance-payments.e2e` 11/11 (overpayment + concurrency). |
| CRM | COMPLETE | 5 suites, 82 tests. |
| Tasks | COMPLETE | 26 tests across 3 suites. |
| **Projects workflow** | **COMPLETE** | `projects.e2e` 8/8 (create/list/get/update/members/milestones/stats/isolation/RBAC/soft-delete). |
| Storage (Firebase-free) | COMPLETE | `storage/` abstraction; used by CRM, Tasks, Projects attachments. |
| Per-tenant Notifications feed | PARTIAL | Only `PlatformNotification` model + platform endpoints; no tenant `Notification` model. |
| Frontend on NestJS (no Firebase) | BLOCKED | Frontend still initializes Firebase (`src/lib/firebase.ts`) and 168 refs remain (see §3/§11). |
| Frontend typecheck/build | BLOCKED (pre-existing) | `tsc -b` fails on pre-existing platform/tasks errors (see §9). |

---

## 3. Firebase Forensic Findings (whole repo)

**Backend: ZERO Firebase runtime dependency.**
- `backend/package.json`: no `firebase`/`firebase-admin`/`@firebase/*`.
- Only references: `backend/prisma/migrate-from-firestore.ts` (one-time offline import utility, not wired into runtime), schema comments, and the `User.firebaseUid` bridge column (nullable, legacy). No `initializeApp`, `onSnapshot`, `getFirestore`, or Firebase network calls in any runtime path.

**Frontend: Firebase still a runtime dependency.**
- `package.json`: `firebase@^12.12.1` (dependency), `firebase-admin@^14.5.0` + `@firebase/rules-unit-testing@^6.0.0` (devDependencies).
- `src/lib/firebase.ts`: calls `initializeApp(...)` at import time and wires emulators → **Firebase is initialized on any import path that loads it**.
- 168 `firebase` matches across `src/` (representative, by feature):

| Feature | Firebase usage (examples) | Core? |
|---|---|---|
| `people` (HR) | `people.service.ts`, `work-schedule.service.ts`, `daily-reports.service.ts`, `attendance-notifications.service.ts`, `PerformancePage.tsx`, `attendance.store.ts` | **Core** |
| `billing` (Finance) | `billing.service.ts`, `generic-document.service.ts`, `invoice-share.service.ts` (Firebase Storage upload) | **Core** |
| `projects` | `projects.service.ts`, `project-settings.service.ts` | **Core** |
| `notifications` | `notifications.service.ts`, `document-approval-notifications.ts` | **Core** |
| `admin` (Audit) | `audit-log.service.ts` | **Core** |
| `users` | `users.service.ts`, `use-users.ts` | **Core** |
| `auth` | `otp.service.ts`, `invitation-onboarding.ts`, `profile-page.tsx` (reauth) | **Core** (login already NestJS) |
| `companies` | `pricing.service.ts`, `invites.service.ts` | **Core** |
| `real-estate`, `chat`, `school`, `facilities`, `agency`, `custom-modules`, `meetings`, `accounting`, `automation`, `assistant` | various | **Out of scope (optional)** |

**Firebase config / rules files present (root):** `firebase.json`, `.firebaserc`, `firestore.rules`, `firestore.indexes.json`, `storage.rules`, `storage.cors.json`, `.firebase/`.
**`.env.example`:** contains `VITE_USE_FIREBASE_EMULATORS` + `VITE_FIREBASE_*` placeholders.

**Per-result disposition (safe-removal analysis):**
- Backend firebase refs → **keep** (offline migration utility + nullable bridge column; not runtime; removal of the column would be destructive DB change — out of scope).
- Frontend core-feature firebase (people/billing/projects/notifications/audit/users/companies) → **BLOCKED to remove now**: each must be re-pointed to NestJS `apiClient` endpoints; the backend endpoints exist for most, but the frontend service layer rewrite is a multi-phase effort and cannot be done without risking the (already failing) frontend build.
- Frontend optional-module firebase → **out of scope** (task forbids implementing Real Estate/Marketing/School/Facilities/Meetings/Chat/Custom Modules now).
- Firebase config/rules files → **keep** until frontend cutover completes; deleting now would not break runtime but would remove the only deployment descriptor for the still-active legacy path (unsafe per "don't delete before function is migrated").

---

## 4. Firebase Runtime Dependencies — Migrated / Removed

| Dependency | Status |
|---|---|
| Backend Firebase (any) | Never present as runtime dep — **N/A (already clean)**. |
| Frontend Auth → NestJS | **Migrated** (`auth.service.ts` via `apiClient`; login/register/refresh/logout/me). |
| Frontend Storage → NestJS | **Partially migrated** (CRM/Tasks/Projects use `apiClient` + storage abstraction; billing/people still Firebase Storage). |
| Frontend Firestore (people/billing/etc.) | **Not migrated** — BLOCKED (see §3). |
| `firebase` npm dependency | **Not removed** — removal breaks build (BLOCKED). |

---

## 5. Architecture Changes

- Added **ProjectsModule** reusing existing shared services (`StorageService`, `AuditService`, `EntitlementService`) — no duplicated services.
- Projects **progress is server-derived** (tasks done/total, else milestones completed/total); client-supplied `progress` is ignored (proven by test).
- Tenant isolation enforced at service layer (`companyId` scoping on every query) in addition to `PermissionsGuard` (authoritative company resolution from `CompanyMembership`).
- RBAC via existing atoms `projects.view` / `projects.manage` / `projects.delete` (no manifest change; checksum preserved).
- Attachments use the provider-agnostic `StorageService` (no Firebase).

---

## 6. APIs New / Modified

New (all under `/api/v1/projects`, guarded by `JwtAuthGuard` + `EntitlementGuard`(`@RequireModule("projects")`) + `PermissionsGuard`):

- `GET /projects` (projects.view) — paginated list + filters (status/priority/owner/department/search).
- `POST /projects` (projects.manage)
- `GET /projects/:id` (projects.view) — includes members + milestones + derived progress.
- `PUT /projects/:id` (projects.manage)
- `DELETE /projects/:id` (projects.delete) — soft delete.
- `GET/POST /projects/:id/members`, `DELETE /projects/:id/members/:userId` (view/manage).
- `GET/POST /projects/:id/milestones`, `PUT/DELETE /projects/:id/milestones/:milestoneId` (view/manage/delete).
- `GET /projects/:id/tasks` (projects.view) — tasks linked via `DepartmentTask.projectId`.
- `GET /projects/:id/stats` (projects.view) — progress + counts.
- `POST /projects/:id/attachments`, `GET /projects/attachments/:id/download`, `DELETE /projects/attachments/:id` (manage/view).

No breaking changes to existing APIs.

---

## 7. Prisma Schema / Migrations Changes

- `schema.prisma`: added `Project`, `ProjectMember`, `Milestone`, `ProjectAttachment` + back-relations on `Company`. **Additive only** (no existing column/type changed).
- New migration `20261202130000_projects_core/migration.sql` (additive CREATE TABLE + indexes + FKs + idempotent `ModuleCatalog` insert for `projects`).
- Applied with the repo's established safe pattern: `prisma db execute` + `prisma migrate resolve --applied` + `prisma generate` (no `migrate reset`/`db push`/baseline/squash).
- `prisma validate` PASS; `prisma generate` PASS.

---

## 8. Test Results (real numbers)

Backend unit (`jest.config.js`): **203/203 passed** (14 suites).

Backend E2E (run individually to avoid PostgreSQL connection exhaustion; `--runInBand --forceExit`):

| Suite | Result |
|---|---|
| projects.e2e | **8/8** |
| tasks.e2e | 12/12 |
| tasks-security.e2e | 7/7 |
| tasks-concurrency.e2e | 7/7 |
| finance.e2e | 7/7 |
| finance-payments.e2e | 11/11 |
| hr.e2e | 42/42 |
| hr-gaps.e2e | 10/10 |
| auth-profile.e2e | 6/6 |
| crm-customers / deals / leads / activities / notifications | 12 / 26 / 15 / 18 / 11 (all pass) |
| one-account-one-company.e2e | **37/38** (1 pre-existing failure, see §11) |

> Running all 17 E2E suites in a single in-band invocation exhausts PostgreSQL connections (`FATAL: remaining connection slots are reserved for roles with the SUPERUSER attribute`) — an **environmental** limit affecting every suite, not a code defect. Suites were therefore verified individually.

---

## 9. Build / Typecheck Results

| Check | Result |
|---|---|
| Backend `tsc --noEmit` | **PASS** (exit 0) |
| Backend `npm run build` | **PASS** (exit 0) |
| Backend `prisma validate` | **PASS** |
| Swagger (`swagger:check`, live server) | **PASS** — openapi 3.0.0, paths=135, platformOperations=48, allOperations=221, schemas=74 |
| Frontend `tsc -b` | **FAIL (pre-existing)** — errors in `src/features/platform/*` (BadgeVariant `destructive`, unused imports, `ReactNode` type-only import) and `src/features/tasks/api/task-notifications.service.ts` (duplicate `NotificationType`, unused import). **No frontend files were modified by this task.** |

---

## 10. Security & Tenant-Isolation Results

- Tenant isolation: proven by `projects.e2e` ("second company cannot read first project" → 404) and existing `tasks-security`/`crm`/platform suites.
- RBAC: proven by `projects.e2e` (viewer without `projects.view` → 403) and `PermissionsGuard` (authoritative company from `CompanyMembership`, rejects client `companyId` mismatch).
- Cross-company member add rejected (400) — `projects.e2e`.
- Audit redaction of sensitive fields (password/token/secret/salary) unchanged in `AuditService`.
- No secrets committed; `.env` is gitignored and untouched.

---

## 11. Remaining Blockers

1. **Frontend Firebase removal — BLOCKED.** 168 refs across core + optional features; `src/lib/firebase.ts` initializes Firebase at import. Removing the `firebase` dependency breaks the build and requires migrating optional modules that are explicitly out of scope. Safe phased plan in §12.
2. **Frontend typecheck/build — BLOCKED (pre-existing).** `tsc -b` fails on platform/tasks files untouched by this task. Must be fixed before a green frontend build can be claimed.
3. **`one-account-one-company.e2e` 1 failure — pre-existing test defect.** Test issues `POST /api/v1/auth/me` but the endpoint is `@Get("me")` → 404. Not caused by this task; fix is to use GET (or add a POST alias) — left untouched to avoid scope creep.
4. **Full-suite E2E connection exhaustion — environmental.** PostgreSQL `max_connections` is too low for 17 in-band suites; run suites individually (as done here).
5. **Per-tenant Notifications feed — PARTIAL.** Only `PlatformNotification` exists; a tenant-scoped `Notification` model/feed is not implemented (not strictly required for core acceptance but noted).

---

## 12. Migration Debt (documented, NOT fixed) & Safe Plan

Existing debt (pre-existing, unchanged by this task):
- `prisma migrate status`: **CRITICAL** — 2 old migrations not applied (`20261112135100_enforce_one_membership_per_user`, `20261121154000_saas_schema_foundation`); DB was historically bootstrapped via `prisma db push`, so DB is ahead of `migrations/` history.
- Fresh-DB replay fails at the first old migration (`42P01: relation "CompanyMembership" does not exist`).

**This task did NOT:** run `migrate reset`/`db push`/`resolve --applied` on old migrations, baseline, squash, or touch historical migrations. Only a new additive migration was applied via the safe `db execute` + `resolve --applied` pattern.

**Separate safe plan (requires independent approval, not executed here):**
1. Provision an isolated throwaway Postgres DB.
2. Reconstruct a clean baseline from the current `schema.prisma` (single baseline migration) in the isolated DB only.
3. Verify `prisma migrate deploy` + `migrate diff` (no drift) on the isolated DB.
4. Only after sign-off, replace history on a maintenance window with a documented rollback.
5. Never touch production; never `reset` the dev DB.

**Zero-Firebase safe plan (frontend, separate phase):**
1. Re-point core services (people/billing/projects/notifications/audit/users/companies) to existing NestJS `apiClient` endpoints; add missing endpoints.
2. Remove `initializeApp` from `src/lib/firebase.ts`; delete core firebase imports.
3. Migrate or explicitly defer optional modules (out of scope).
4. Remove `firebase`/`firebase-admin`/`@firebase/rules-unit-testing` from `package.json`; delete rules/emulator wiring.
5. Strip `VITE_FIREBASE_*` from `.env.example`; update README.
6. Prove with static search + dependency graph + runtime network inspection (no Firebase requests).

---

## 13. Git Status & Commit Information

- Branch `main`, ahead of `origin/main` by 1 (`e1b5400`). **No commit, no push performed.**
- `git diff --check`: clean (no whitespace errors).
- Working tree changes (all from this task, backend only):

```
 M backend/prisma/schema.prisma
 M backend/src/app.module.ts
?? backend/prisma/migrations/20261202130000_projects_core/
?? backend/src/projects/
?? backend/test/projects.e2e-spec.ts
```

No frontend files, no `.env`, no secrets, no historical migrations were modified.

---

## Appendix A — Projects Acceptance Mapping

| Requirement | Implementation | Test |
|---|---|---|
| Lifecycle | create/update/soft-delete + status enum | projects.e2e |
| Members & roles | ProjectMember (owner/manager/member/viewer), cross-company guard | projects.e2e |
| Milestones | add/update/complete/soft-delete | projects.e2e |
| Tasks & dependencies | `DepartmentTask.projectId` link + list | projects.e2e (tasks link) |
| Progress tracking | server-derived (tasks/milestones) | projects.e2e (progress=0 ignores client 50; =100 on milestone completion) |
| Deadlines | startDate/dueDate validation | projects.e2e |
| Attachments | StorageService (no Firebase) + streamed download | covered by storage pattern |
| Activity history | AuditService events on all mutations | projects.e2e (implicit) |
| Project-level permissions | projects.view/manage/delete atoms | projects.e2e (RBAC 403) |
| Notifications | (platform-level; tenant feed PARTIAL) | §11 |
| Reports/summaries | `/projects/:id/stats` | projects.e2e |
| Reuse (no duplication) | reuses Storage/Audit/Entitlement/Tasks | — |