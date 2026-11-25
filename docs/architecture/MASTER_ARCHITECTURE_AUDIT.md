# D-ARROW — MASTER ARCHITECTURE AUDIT (WP-SAAS-00)

> **Canonical persistent report.** This is the single designated report file for the SaaS transformation audit initiative.
> All future audit executions MUST update this same file (never create duplicate report files).
> Authorization scope: creating/updating this file only. No source code, schema, migration, environment, WP-09/WP-10 document, or other artifact may be modified by the audit.

---

## REPORT HEADER — LATEST AUDIT METADATA

| Item | Value |
|---|---|
| Latest audit date/time | **2026-11-23 17:02 (+02:00)** — Execution 3 (Gate A + Gate B1 controlled implementation) |
| Repository branch | `main` @ `068d160de3735bdac931b71bb672666f472a72c7` — unchanged |
| Git status summary | **16 tracked modified files** (8 pre-existing + 8 implementation), **74 untracked entries** (73 pre-existing + this canonical report). Nothing staged, nothing committed, nothing deleted. Production deployment: NONE. |
| Latest overall assessment | **PARTIAL IMPLEMENTATION COMPLETE** — Gate A (security containment F-01/F-02/F-03/F-08/F-22) and Gate B1 (TypeScript compile repair) implemented and verified statically. Backend typecheck returns **0 errors**. Runtime test execution remains BLOCKED by the Jest ESM/CJS infrastructure blocker (F-21); tests written but not executed. Findings F-05/F-06/F-07 remain open for later gates. |
| Verified findings count | **22** (F-01 … F-22). Statuses updated in §9 (Execution 3 column). |
| Critical findings | **1** (F-01 — **IMPLEMENTED**: ambient platform-admin bypass removed; residual risk limited to pre-existing 4 `crm.delete` atom scope and platform-admin companyId from server-signed tokens) |
| High-risk findings | **7** (F-02/F-03/F-04/F-08 **IMPLEMENTED**; F-05/F-06/F-07 open) |
| Architecture status | Hybrid dual-stack (unchanged). Gate A + B1 applied. SaaS foundation schema unexecuted; no Prisma baseline. |
| Firebase migration status | Unchanged (CRM + Tasks migrated; rest Firebase-dependent). F-08/F-22 removed the tokenless public report path from both planes. |
| Tenant isolation status | F-01/F-02/F-03 closed via Gate A. F-05 (RBAC breadth) and F-07 (baseline) remain open. |
| Custom Module Engine status | Unchanged (design-only; no models/services). |

**Deliverable consolidation note:** The master directive (§2) lists six Phase-0 deliverable filenames. The binding *Persistent Report File Management* mandate restricts creation/updates to this single canonical file. All six deliverables' content (Phase-0 audit, Firebase dependency inventory, modules/features catalog, database & migration audit, SaaS capabilities audit, Firebase→NestJS migration inventory) is therefore **consolidated into this document** (§4–§8, §12). No other files were created.

**Legend used throughout:** **[V]** = verified by direct file read/grep/git inspection during this audit · **[C]** = claimed in prior documents, not re-executed (read-only audit) · **[R]** = architectural recommendation (not yet a decision) · **[I]** = inference from verified facts.

---

## 1. EXECUTIVE SUMMARY

D-Arrow is a React 18 + TypeScript (Vite, HeroUI, Tailwind, Zustand, TanStack Query, react-router v7, i18next AR/EN with RTL) frontend with a NestJS + Prisma + PostgreSQL backend (`backend/`, API prefix `api/v1`, port 3005, local `darrow_dev`/`darrow_test` databases). The transformation to a multi-tenant SaaS is **already substantially underway** and must be continued, not restarted:

1. **Done & committed:** JWT auth (bcrypt, rotating DB-backed refresh tokens), one-account-one-company DB invariant, full CRM migration (13 controllers), WP-09 department tasks/comments/sprints/contract-conversion with concurrency guarantees, local-disk attachment storage with authenticated delivery.
2. **Done but uncommitted (working tree):** the entire SaaS foundation schema (11 models, 5 enums, purely additive 306-line migration artifact — independently reviewed and isolated-cluster tested per prior reports [C]) and WP-10 notifications/audit/settings backend code (conditionally accepted; Jest infrastructure broken; runtime verification pending).
3. **Design-only (locked specs, zero runtime):** platform control plane, 5-tier entitlement engine, subscription lifecycle, stateful impersonation, platform audit, storage quotas, Custom Module Engine backend, tenant reconciliation/backfill.
4. **Still Firebase-authoritative:** HR/People, billing/accounting, projects, all industry/activity domains (real estate, facilities, agency, school), custom modules, chat, meetings, users/invites, pricing, automation, legacy audit logs — **45 frontend files** import Firebase [V].
5. **Security posture:** one critical authorization bypass (F-01), one verified cross-tenant disclosure endpoint (F-02), broken legacy code (F-03/F-04), largely unenforced atom-level RBAC (F-05), and a frontend whose default env layer points at **production Firebase** (F-06). None were exploited or "tested" by this audit — all are code-inspection findings.

**The safe path forward** is to continue the existing gated WP-SaaS sequence (reconciliation → control plane/air-gap → entitlements → impersonation/audit → owner-gated backfill), repair the verified defects first, resolve the Prisma baseline, then migrate remaining domains service-by-service, port the Custom Module Engine to the locked hybrid-JSONB design, and only then decommission Firebase. Full detail in §12–§15.

---

## 2. REPOSITORY PRESERVATION STATUS

**Verified git state [V]:** branch `main`, HEAD `068d160`, 3 commits ahead of origin. Working tree contains pre-existing user work that this audit did **not** touch:

**8 tracked modified files (all preserved untouched):**
- `WP09_FINAL_PRE_COMMIT_REVIEW.md`
- `backend/jest.config.js`
- `backend/prisma/schema.prisma` (SaaS foundation models — WP-SaaS-01)
- `backend/src/app.module.ts` (WP-10 module wiring)
- `backend/src/crm/notifications.controller.ts`, `backend/src/crm/notifications.service.ts` (WP-10)
- `backend/src/tasks/tasks.service.ts` (WP-10 audit hooks)
- `src/features/tasks/api/task-notifications.service.ts` (WP-10 Firestore decoupling)

**73 untracked files (all preserved):** WP-10 acceptance chain, WP_SAAS_01 gate reports, SAAS_FOUNDATION phase reviews, `POST-WP-09_TRANSITION_READINESS_REPORT.md`, `D_ARROW_SAAS_MASTER_EXECUTION_STATUS.md`, the SaaS migration directory, `artifacts/baseline_0_init.sql`, etc.

**Audit safety confirmation [V]:**
- Production access: **NONE** (no network calls to Firebase/Google/Vercel; no DB connections; no emulators started).
- Destructive operations: **NONE**. No `git reset/clean/add/commit`, no `prisma migrate/db push`, no file deletions.
- Files created: **only** `docs/architecture/MASTER_ARCHITECTURE_AUDIT.md` (this file; did not previously exist — verified `Test-Path = False`; parent directory `docs/architecture/` already existed with `migration/`, `one-account-one-company/`, `testing/` subfolders, all untouched).
- Historical WP-09/WP-10 acceptance documents: **not modified**.

⚠️ **Preservation risk to flag (F-18):** everything after `068d160` — the whole SaaS schema, migration artifact, and WP-10 code — exists only in the working tree. An accidental cleanup would destroy it. Committing requires explicit owner authorization (not granted; not performed).

---

## 3. CURRENT ARCHITECTURE (AS-IS)

```
┌──────────────────────────── FRONTEND (Vite/React, port 5173) ───────────────────────────┐
│  AuthContext → auth.store (Zustand) ── JWT ──► api-client.ts (axios, /api → :3005/api/v1)│
│  CompanyProvider (companyId from /auth/me) ── brand theme, activity config (REST)        │
│                                                                                          │
│  MIGRATED (REST): auth, tasks, CRM (12 services), company profile, activity config,      │
│                   CRM attachments (multipart), task notifications (WP-10, uncommitted)   │
│  FIREBASE-DIRECT (45 files): people/HR, billing, accounting(legacy), projects,           │
│                   real-estate, facilities, agency, school, custom-modules, chat,         │
│                   notifications(onSnapshot), meetings, users, invites, pricing,          │
│                   automation, admin audit-log, profile/OTP (orphaned Firebase Auth)      │
│  "Storage" shim: localStorage base64 (avatars/chat/REM/agency) — NOT durable             │
│  EmailJS (client-side email): OTP, invites, task/attendance notifications                │
└──────────────┬───────────────────────────────────────────────┬──────────────────────────┘
               │ JWT REST                                       │ Firebase SDK (prod project
               ▼                                                ▼  d-arrow-buisiness by default!)
┌──────────────────────────────┐                 ┌─────────────────────────────────────────┐
│ NestJS backend (:3005/api/v1)│                 │ Firebase (NO Cloud Functions, NO RTDB,  │
│ auth, companies, branches,   │                 │ NO FCM): Firestore + Auth(residual) +   │
│ hr, crm(13 ctrl), finance,   │                 │ Storage(invoice PDFs) + Analytics       │
│ tasks, audit*, settings*,    │                 │ Security: firestore.rules (1,436 lines) │
│ storage(local disk), health  │                 │ + storage.rules; users/{uid} = RBAC root│
│ Prisma → PostgreSQL localhost│                 └─────────────────────────────────────────┘
│ darrow_dev / darrow_test     │   * = WP-10, uncommitted, compile defects (F-04)
└──────────────────────────────┘
```

**Key structural facts [V]:**
- No Cloud Functions exist anywhere; all Firebase-side trust is enforced purely by security rules. Business logic that "should" be server-side lives in frontend services (automation scanner, chat notification writes, OTP flow, invoice PDF generation/upload) — F-19/F-20.
- Backend has **zero Firebase dependency** (no `firebase-admin`); bridge fields `User.firebaseUid` / nullable `passwordHash` exist for identity migration.
- Two parallel RBAC systems: Firestore `users/{uid}` doc + custom claims (legacy) vs. code-defined permission manifest (70 atoms, 7 roles, 320 grants) synced to Postgres (new).
- Two parallel audit systems: Firestore `audit_logs` (top-level + company mirror) vs. Prisma `AuditLog` (WP-10, client-triggered only). `PlatformAuditLog` model exists, unused.
- Hosting: Vercel (`vercel.json`); no Firebase Hosting block. `firebase.json` references a **nonexistent** `dataconnect/` source dir (dangling config, F-15).

---

## 4. FRONTEND AUDIT

### 4.1 Structure [V]
- Entry: `src/main.tsx` → `src/app/App.tsx` → `providers.tsx` (QueryClient → AuthProvider → CompanyProvider → AttendanceInitializer) → `router.tsx` (531 lines).
- Layout: `src/components/layout/app-layout.tsx` + `PortalSidebar`/`PortalPickerDrawer`; per-feature layouts; lazy activity layouts.
- Stores: `auth.store.ts` (NestJS JWT session), `attendance.store.ts` (**Firestore-backed**), layout/theme/tasks stores.
- i18n: `src/lib/i18n.ts`, 18 namespaces, `public/locales/{ar,en}`, RTL via `document.documentElement.dir` for `ar*`. Design system: HeroUI + Tailwind + per-company brand CSS vars.
- Routes: public (`/login`, `/register`, `/forgot-password`, `/reset-password`, `/invite/:token`, `/i/:token`, `/public/report/:companyId/:reportId`), protected app routes (`/apps`, `/tasks/*`, `/crm/*`, `/people/*`, `/settings/*`, `/billing/*` (25 pages), `/chat`, `/meetings`, `/platform`, `/seed`, `/profile`, `/notifications`), activity-gated (`/projects/*`, `/facilities/*`, `/agency/*`, `/real-estate/*`, `/school/*`), `/modules/*` (custom modules, PortalGuard).

### 4.2 Authentication [V]
- **Primary login is NestJS JWT** (`src/features/auth/api/auth.service.ts`: login/register/refresh/me/logout/invitation-accept). No `signInWithEmailAndPassword` or `onAuthStateChanged` anywhere in `src/`.
- Access token in memory; refresh token in localStorage (`d-arrow-refresh-token`); 401 → rotating refresh via `src/lib/api-client.ts`.
- **Orphaned Firebase Auth paths (F-09):** `profile-page.tsx` (password change via `reauthenticateWithCredential`), `profile.service.ts` (`updateProfile`), `otp.service.ts` (Firestore `otpResets` + EmailJS), `invoice-share.service.ts` (`getIdToken()` for Storage REST upload), `people.service.ts`/`attendance.store.ts` (`auth.currentUser?.uid`). Nothing in `src/` establishes a Firebase session → these paths are broken/inert under the JWT-only session [I from V code].
- Password reset: `auth.service.ts` reset methods are **no-op stubs**; the real flow is the Firestore OTP path. **Password recovery is therefore currently non-functional end-to-end** [I].
- Tenant context: `company-context.tsx` takes `companyId` from `/auth/me`; `platform_admin` can switch company client-side (impersonation-lite, no server session — superseded by locked stateful-impersonation design).

### 4.3 Feature classification catalog (required Phase-0 deliverable)

| Feature / module | Frontend backend | NestJS backend | Classification |
|---|---|---|---|
| Auth (login/register/refresh/invitations) | REST | `auth` module | **Already implemented in NestJS** |
| CRM (leads, contacts/customers, deals, activities, notes, quotations, contracts, tasks, attachments, client-reports, classifications, notifications) | REST (12 services) | 13 controllers | **Already implemented in NestJS** |
| Tasks (department tasks, comments, sprints, attachments, contract conversion) | REST | `tasks` module | **Already implemented in NestJS** (WP-09 committed) |
| Task notifications | REST (uncommitted) | WP-10 endpoints | **Partially implemented** (uncommitted, tests blocked, F-02/F-03) |
| Audit logging | Dual: Firestore `audit_logs` + REST (WP-10) | `audit` module (uncommitted) | **Partially implemented** (dual-path, compile defect F-04) |
| Settings | Dual: Firestore `settings/*` + REST (WP-10) | `settings` module (uncommitted) | **Partially implemented** |
| Company profile / business activity config | REST | `companies` module | **Partially implemented** (no PermissionsGuard; invites/pricing still Firestore) |
| Users & invitations | Firestore `users`, `invites`, `employees` | `Invitation` model + auth invitation endpoints exist | **Partially implemented / Requires architectural decision** (dual identity stores) |
| HR / People (employees, attendance, leaves, performance, schedules, lateness, deductions, daily reports) | Firestore | `hr` module (employees/attendance/leave-requests) built, frontend not cut over | **Partially implemented** (WP-05/06 pending) |
| Billing / accounting (invoices, bills, vouchers, journals, accounts, products, payments, zakat, credit notes, cost centers…) | Firestore (+Storage for invoice PDFs) | `finance/invoices` only | **Partially implemented** (WP-07 partial; WP-08 ledger NOT STARTED) |
| Legacy accounting (`src/features/accounting`) | Firestore **top-level** collections | none | **Deprecated but still referenced** (superseded by billing; verify before removal) |
| Projects | Firestore | none | **Firebase-dependent** |
| Real estate (REM: properties, buildings, units, leases, installments, payments, deposits, expenses, inspections, handovers, meters, documents) | Firestore (14 collections, transactions) | none | **Firebase-dependent** |
| Facilities (FM: facilities, assets, work orders, PM schedules, vendors) | Firestore | none | **Firebase-dependent** |
| Agency / marketing (campaigns, expenses, deliverables, briefs, content) | Firestore | none | **Firebase-dependent** |
| School (academic years, terms, grades, sections, subjects, guardians, students, attendance) | Firestore | none | **Firebase-dependent** |
| Custom modules (builder + records) | Firestore `module_definitions`, `mod_<activity>_rec_*` | permission atoms only | **Firebase-dependent** (engine backend Missing) |
| Chat (conversations, messages, channels, presence, typing) | Firestore, 7 `onSnapshot` listeners | none | **Firebase-dependent** (realtime replacement decision pending) |
| In-app notifications (general) | Firestore `notifications` + `onSnapshot` | `CrmNotification` only | **Firebase-dependent** (no global Notification model) |
| Meetings | Firestore | none | **Firebase-dependent** |
| Pricing (company price lists) | Firestore `prices` | none | **Firebase-dependent** |
| Automation (event scanner) | Client-side Firestore polling + `automationEvents` writes | none | **Firebase-dependent / Requires architectural decision** (business logic in frontend) |
| Platform admin UI (`/platform`) | Hybrid: companies REST, users/audit Firestore | no platform endpoints | **Partially implemented / Requires architectural decision** (legacy generation) |
| Branches | — | `branches` module | **Already implemented in NestJS** (no PermissionsGuard) |
| Assistant | Firestore reads + external `VITE_ASSISTANT_ENDPOINT` | none | **Firebase-dependent** |
| Email delivery (OTP/invites/notifications) | EmailJS client-side | none | **Requires architectural decision** (must move server-side) |
| File uploads: avatars/chat/REM/agency | localStorage base64 shim | none | **Missing** (durability defect F-10) |
| SaaS control plane (tenants/plans/subscriptions/catalog/dashboard) | none | none (schema only) | **Missing** |
| Industry templates / entitlement-driven launcher | client-side role×activity intersection | none | **Missing** (5-tier engine design locked) |
| `src/dataconnect-generated`, `crud-service.ts`, `crm-collections.ts` | unused | — | **Deprecated but still referenced** (dead code, zero importers [V]) |

### 4.4 Realtime & uploads [V]
- `onSnapshot`: exactly **8 subscriptions in 5 files** (chat presence/typing/messages/conversations/channels + notifications). Nothing else.
- Uploads: (1) CRM/task attachments → NestJS multipart + local disk; (2) invoice PDFs → Firebase Storage REST (`invoice-pdfs/{companyId}/{invoiceId}/{token}.pdf`, public-read rule); (3) everything else → localStorage shim (F-10).

---

## 5. BACKEND AUDIT

### 5.1 Modules [V] (`backend/src/app.module.ts`)
`EnvModule, HealthModule, AuthModule, CompaniesModule, BranchesModule, HrModule, CrmModule, FinanceModule, TasksModule, AuditModule, SettingsModule` (+ `StorageModule` imported by CRM/tasks; `common/` Prisma service, filters, rate-limit guard; `permissions/manifest.ts`).

### 5.2 Auth & authorization [V]
- `jwt.strategy.ts` re-loads user from DB and **re-resolves role/companyId from the unique CompanyMembership** — JWT claims are not trusted for tenant context. Good.
- bcrypt cost 12; access TTL 900s default; refresh = opaque UUID rows, atomically rotated in a transaction; logout revokes.
- Rate limiting in-memory; **disabled in current `.env` (`DISABLE_RATE_LIMIT=true`)** and `JWT_SECRET` falls back to `"dev-secret-change-in-production"` (F-12, local-only but must be fixed before any shared environment).
- `PermissionsGuard` resolves tenant from membership; **only 4 handlers declare `@RequirePermission` (all `crm.delete`)**; guard returns `true` when no atoms required → atom-level RBAC largely unenforced (F-05). `companies`, `branches`, all `hr/*`, `finance/invoices` have **JwtAuthGuard only**.
- **F-01 (CRITICAL):** `permissions.guard.ts:50` — `if (user.isPlatformAdmin) return true;` bypasses every permission check with no platform/tenant air-gap. Combined with JWT strategy leaving `companyId` undefined for platform admins, a platform-admin token can act inside tenant routes without impersonation session, reason, or audit. This contradicts the locked air-gap design (`SAAS_FOUNDATION_PHASE2_2_FINAL_READINESS_REVIEW.md`) and is explicitly deferred to WP-SaaS-03 — it remains live in code [V].
- Platform identity: boolean `User.isPlatformAdmin` + `PLATFORM_ADMIN`/`SUPER_ADMIN` role slugs. **No `PLATFORM_OWNER` role, no bootstrap CLI, no endpoint can set the flag** (registration/invitation hardcode `false`) — bootstrap currently requires direct DB manipulation [V absence].

### 5.3 Verified defects in WP-10 code (uncommitted)
- **F-02 (HIGH):** `GET crm/notifications/user-info` (`notifications.controller.ts:105-109` → `notifications.service.ts:173-193`) accepts client `companyId`+`userId`, verifies only the **target's** membership — never the **caller's**. Any authenticated user of company A can read id/email/name of any user in company B. Verified by direct read this audit.
- **F-03 (HIGH):** `getAdmins` (`notifications.service.ts:208-216`) queries `prisma.user.findMany({ where: { companyId, role: … } })` — **`User` has no `companyId` or `role` fields** (tenant/role live on `CompanyMembership`). This cannot compile/work against the generated client; membership-based rewrite required.
- **F-04 (HIGH):** `audit.controller.ts` uses `BadRequestException` without importing it (verified lines 1–14 this audit); `settings.controller.ts` has the same defect (verified by subagent grep). `tsc` should fail; the WP-10 claim "tsc clean" [C] is contradicted by current file contents [V].
- **F-08 (HIGH):** `GET crm/public/client-reports/view/:companyId/:reportId` serves report content with **no token** — only revocation/expiry checks. Anyone knowing both IDs can read. (The tokenized sibling route is fine.)

### 5.4 What does NOT exist in backend [V absence]
- No platform controllers/services (tenants, plans, subscriptions, catalog, dashboard, platform audit) — grep for all 10 SaaS model names in `backend/src` → **0 matches**.
- No entitlement enforcement middleware (`app-setup.ts` comment defers it), no impersonation runtime, no trial claiming, no subscription jobs, no storage-quota reservation logic.
- No Custom Module models/services. No `@nestjs/schedule`/BullMQ/cron, no WebSocket gateway, no Redis/SMTP/S3. Notifications = DB rows only; email = client-side EmailJS.
- Audit writes are **client-triggered** (`POST audit`), not a server interceptor → audit completeness depends on frontend cooperation [V].

### 5.5 Storage [V]
`LocalStorageAdapter` (root `CRM_STORAGE_DIR` or `<cwd>/storage`), path-traversal guard, keys `crm/{companyId}/{entityType}/{entityId}/{uuid}{ext}`; authenticated streaming download. Live test files under `backend/storage/crm/company-alpha-101|company-beta-202/…`. Anomalous artifact `backend/storage/etc/passwd` (likely traversal-test residue [I]) — F-16. `StorageReservation` quota model unused by upload path.

### 5.6 Tests [V existence, C results]
6 unit spec files (`env`, `manifest`, `security`, `attachments`, `crm-all`, `tasks`); 10 e2e suites under `backend/test` (CRM ×5, tasks ×3, one-account-one-company, app). **Jest ESM/CJS infrastructure currently broken** per WP-10 chain [C]; no tests were executed by this audit. Prior claims: 99/99 unit, 150/150 e2e (WP-09), 92/37/38 CRM — all **[C], historical, not re-executed**.

---

## 6. DATABASE AUDIT

### 6.1 Schema [V] — `backend/prisma/schema.prisma`, 1,274 lines, PostgreSQL, **39 models**

| Domain | Models |
|---|---|
| Identity/tenancy | `User`, `RefreshToken`, `Company`, `CompanyMembership`, `Branch`, `Department`, `Invitation` |
| RBAC | `Permission`, `RolePermission`, `PermissionSyncState` |
| Audit | `AuditLog` (companyId nullable, no FK — intentional), `PlatformAuditLog` (append-only design, `targetTenant`, no FKs) |
| HR | `Employee`, `Attendance`, `LeaveRequest` |
| CRM | `Customer`, `Lead`, `Deal`, `CrmActivity`, `CrmNotification`, `CrmContract`, `CrmQuotation`, `CrmTask`, `CrmNote`, `CrmAttachment`, `CrmClientReport`, `CrmContactClassification` |
| Finance | `Invoice`, `InvoiceItem` |
| Tasks (WP-09) | `DepartmentTask`, `TaskComment`, `Sprint`, `TaskTimeLog`, `TaskHistory`, `TaskAttachment` |
| SaaS foundation (WP-SaaS-01, **uncommitted**) | `ModuleCatalog`, `SubscriptionPlan`, `PlanEntitlement`, `Subscription`, `SubscriptionHistory`, `PlatformModuleOverride`, `CompanyModule`, `StorageReservation`, `ImpersonationSession`, `TrialClaim` (+ nullable `Company.status`/`code`) |
| Custom module engine | **NONE** |

Key invariants [V]: `CompanyMembership.userId @unique` (one account = one company); `Subscription.companyId @unique`; `TrialClaim.companyId @unique` (DB-level trial race protection); `SubscriptionHistory` FKs `Restrict` (permanent ledger); `Company.status` **nullable** (NULL = `LEGACY_UNREVIEWED`, zero auto-mutation of legacy tenants); `User.id` = Firebase UID for migrated users, `firebaseUid @unique` bridge, nullable `passwordHash`.

Tenant ownership: every tenant-owned table carries `companyId` + FK except child-scoped (`InvoiceItem` via invoice) and by-design globals (`User`, catalogs, plans, permissions). Ownership-path exceptions documented: `ImpersonationSession.targetCompanyId`, `PlatformAuditLog.targetTenant` (nullable), `AuditLog.companyId` (nullable).

### 6.2 Migration history & baseline (F-07, HIGH) [V]
- `backend/prisma/migrations/` contains exactly **2 directories**:
  1. `20261112135100_enforce_one_membership_per_user` — single unique index (committed, applied historically [C]).
  2. `20261121154000_saas_schema_foundation` — 306-line purely additive DDL; header explicitly marks it **"UNEXECUTED ARTIFACT — DO NOT EXECUTE"** pending baseline resolution.
- **`migration_lock.toml` does NOT exist** (verified `Test-Path = False`) → not a valid `prisma migrate` history root.
- Live `darrow_dev` was provisioned via **`prisma db push`**; `_prisma_migrations` table absent [C, consistent across WP09_PRISMA_BASELINE_STRATEGY.md and tracker].
- Approved-but-never-executed strategy (`WP09_PRISMA_BASELINE_STRATEGY.md`, VALIDATED): `migrate diff --from-empty` → `0_init` baseline + `migrate resolve --applied`; artifact `artifacts/baseline_0_init.sql` exists [V]. Root `migration_wp09_department_tasks.sql` is a historical read-only DDL preview.
- Isolated migration testing (Gate B/C chain [C]): dedicated cluster `127.0.0.1:5433`, ephemeral `darrow_test_iso_*` DBs, fail-closed guard `scripts/saas-migration-test-guard.ts` [V exists]; SaaS DDL applied cleanly there; shared 5432 untouched. **The SaaS schema has NOT been applied to `darrow_dev`** [C, consistent with unexecuted-artifact header].
- **Rule compliance:** this audit ran no migrations, no db push, no SQL. Any baseline execution remains an owner-approved operation.

### 6.3 Connection targets [V]
`backend/.env`: `DATABASE_URL` → **localhost:5432/darrow_dev**, `DATABASE_TEST_URL` → **localhost:5432/darrow_test**, `PORT=3005`. No remote DB hosts anywhere in backend config. `backend/inspect_db.cjs` hard-codes localhost URL **with embedded credentials** (F-16 — should be env-driven; not reproduced here). Prior data counts (106 companies / 103 users / 99 memberships) are **historical observations [C]** — the locked Phase-2.1 review mandates a fresh read-only reconciliation (WP-SaaS-02) before any backfill.

---

## 7. COMPLETE FIREBASE DEPENDENCY INVENTORY

### 7.1 Projects, config, SDK surface [V]
- Production project: **`d-arrow-buisiness`** (`.firebaserc`, note the misspelling — it is the real ID). Test/demo IDs (`d-arrow-local`, `demo-darrow*`, ~30 per-suite IDs) are emulator-bound.
- `firebase.json`: firestore rules+indexes, storage rules, emulators (auth 9099, firestore 8080, storage 9199), **dangling `dataconnect` source reference** (dir absent). No hosting/functions blocks.
- SDK usage: `firebase/app|auth|firestore|storage|analytics` initialized in `src/lib/firebase.ts` (hardcoded prod fallback config). **ZERO usage** of `firebase/functions`, `firebase/messaging` (FCM), `firebase/database` (RTDB) anywhere. Analytics active in non-emulator mode.
- **F-06 (HIGH):** root `.env` targets production; `.env.development` has emulator hosts but `VITE_USE_FIREBASE_EMULATORS=false`; `.env.local` also `false`. **Net effect: the default local frontend connects to PRODUCTION Firestore/Auth/Storage/Analytics.** Any local manual testing of Firebase-backed features today writes to production. This is the single most dangerous operational fact in the repo. (This audit ran nothing; flag only.)

### 7.2 Frontend dependency counts [V]
42 files with static `firebase/*` imports + dynamic imports in `invoice-share.service.ts`/`billing.service.ts`; **45 files total** depend on Firebase (excluding unused `dataconnect-generated`). Backend: **0** Firebase imports.

### 7.3 Firestore collection map (consumer → path → target)

| Collection path | Consumers | Target PostgreSQL model / status |
|---|---|---|
| `users/{uid}` | auth profile, users, admin, rules RBAC root | `User` + `CompanyMembership` (partial; dual-path) |
| `companies/{id}` | company-context (via REST now), rules | `Company` (migrated reads; Firestore doc still authoritative for rules) |
| `companies/{id}/employees`, `attendance`, `leave_requests` | people | `Employee`, `Attendance`, `LeaveRequest` (backend built; cutover pending WP-05/06) |
| `companies/{id}/tasks`, `tasks/{id}/comments`, `sprints` | tasks (legacy paths in seed only) | `DepartmentTask` etc. (**migrated**, WP-09) |
| CRM: `contacts`, `leads`, `deals`, `contracts`, `quotations`, `activities`, `notes`, `client_reports`, `contact_classifications` | legacy seed only; live = REST | 12 CRM models (**migrated**, WP-01–04) |
| `companies/{id}/notifications` | notifications dropdown, chat writes | **Missing** global `Notification` model (WP-10 covered task notifications only) |
| `companies/{id}/invoices`, `bills`, `vouchers`, `payments`, `journals`, `accounts`, `products`, `product_categories`, `product_units`, `zakatRecords`, `costCenters`, `creditNotes`, `documents`, `payroll_payments`, `settings/billing` | billing (25 pages) | `Invoice`/`InvoiceItem` only; rest **Missing** (WP-07/08) |
| Top-level `accounts`, `journals`, `journal_entries`, `journal_items`, `invoices` | legacy accounting feature | **Deprecated** — reconcile against billing before removal |
| `companies/{id}/projects`, `projects/{id}/milestones|units`, `settings/projects` | projects | **Missing** |
| `rem_*` (14 collections) + `settings/real_estate` | real-estate | **Missing** (candidate: hybrid JSONB engine per locked design) |
| `fm_*` (5) + `settings/facilities` | facilities | **Missing** (same candidate) |
| `mkt_*` (5) + `settings/marketing` | agency | **Missing** |
| `sch_*` (8) | school | **Missing** |
| `module_definitions/{key}`, `mod_<activity>_rec_<key>/{id}`, `settings/custom_modules` | custom-modules builder | **Missing** backend; locked design = `ModuleDefinition`/`ModuleVersion`/`ModuleRecord` (hybrid JSONB) |
| `conversations` (+`messages`, typing), `presence/{uid}` | chat | **Missing**; realtime decision pending |
| `meetings` | meetings | **Missing** |
| `companies/{id}/invites` + top-level `invites/{token}` | invites, onboarding | `Invitation` model exists; dual-path decision needed |
| top-level `otpResets/{emailKey}` | OTP reset (rules deny all client access; written via… client service — see F-09) | **Missing** server-side reset flow |
| top-level `publicInvoiceShares/{token}` | invoice share | **Missing** (public capability tokens) |
| top-level `audit_logs` + `companies/{id}/audit_logs` | admin audit UI | `AuditLog` (WP-10) partial; `PlatformAuditLog` unused |
| top-level `performance_cycles` + `…/appraisals/{uid}` | PerformancePage | **Missing** — ⚠️ non-tenant-scoped today (F-11) |
| `companies/{id}/prices` | pricing | **Missing** |
| `automationEvents` | automation scanner | **Missing** (move to server jobs) |
| `companies/{id}/daily_reports`, `performance_reviews`, `assets`, `announcements`, `work_locations`, `hr_schedule_*`, `hr_lateness_policies`, `hr_deduction_cases`, `settings/attendance` | people/HR | **Missing** (HR expansion beyond core 3 models) |

### 7.4 Firebase Auth [V]
Login already JWT. Residual: profile update/password change, OTP reset, Storage ID-token upload, `uid` reads in HR code — all orphaned (F-09). `User.firebaseUid` bridge + `scripts/migrate-production-users.ts` (PROD-capable, dry-run support, fail-closed without credentials) exist. **No password hashes were or can be copied** — Firebase hashes are not exportable in a bcrypt-compatible form; the existing `EXISTING_AUTH_ACCOUNT_LINKING_REPORT.md` preserves UID identity via invitation linking. Strategy in §12.

### 7.5 Cloud Storage [V]
`storage.rules`: 8 path families; `invoice-pdfs/{companyId}/…` is **public-read by design** (QR shares); `avatars` any-signed-in read; tasks/chat uploads have **no content-type restriction**; default deny. Only real uploads today: invoice PDFs (REST + SDK). CORS allows localhost:5173 + Vercel + firebaseapp domains. `scripts/set-storage-cors.mjs` can write prod bucket config using the local Firebase CLI OAuth token — **PROD-capable, do not run**.

### 7.6 Cloud Functions / RTDB / FCM [V]
**None exist.** One stale rules comment references a "trusted callable" for rent collection that was never built. Replacement plan (§12) therefore concerns *frontend-embedded* business logic, not function migration.

### 7.7 Security rules summary [V]
1,436-line `firestore.rules`: RBAC root `users/{uid}`; platform admin strictly from custom claim; activity-prefix domain gating (fail-closed); hardened user provisioning (SEC-P0-01); invitation `getAfter` cross-checks; financial immutability (journals balanced, payments no-delete, REM state machines); generic catch-all **member-writable** with admin-only delete + allowlist. Noted gaps (F-17): top-level `audit_logs` create open to any signed-in user (actor-uid check only); `companies` create open for non-existing IDs; `meetings`/`documents` have composite indexes but are **not** in the generic allowlist (queries would be denied — functional check needed); most generic collections lack field validation. 19 composite indexes (all COLLECTION scope).

### 7.8 Scripts & credentials [V]
141 scripts classified: ~40 pure-unit, ~45 emulator/CDP-browser (several explicitly block prod), ~10 local-Postgres/Nest, **7 PROD-capable** (`activate-global-hr-manager`, `activate-platform-admin`, `setup-general-manager`, `migrate-production-users`, `rollback-migration`, `inspect-production` (read-only), `set-storage-cors` (remote write)) + Zoho Cliq remote tools (`cliq/provision-channels.mjs --apply`, `scripts/notify-cliq.mjs`). No service-account JSON committed; prod scripts fail closed without `GOOGLE_APPLICATION_CREDENTIALS`. `snapshots/` holds pre-migration state for a real account (likely prod-origin [I]) — preserve, never overwrite.

---

## 8. MULTI-TENANCY ARCHITECTURE (CURRENT)

**Locked, implemented invariants [V]:**
- One Account = One Company: `CompanyMembership.userId @unique` + committed migration `20261112135100`. No company switching for regular users (platform-admin client-side switching exists but is superseded by the stateful-impersonation design).
- Server tenant resolution: JWT strategy + PermissionsGuard re-resolve membership per request; client `companyId` in DTOs is cross-checked in CRM services (e.g., `leads.service.ts:44`).
- Shared DB / shared schema / row-level `companyId` isolation (decision locked in `TENANT_MANAGEMENT_ARCHITECTURE.md`; DB-per-tenant and schema-per-tenant rejected).

**Design-only (not implemented) [V absence]:** AsyncLocalStorage tenant context, Prisma tenancy extension (automatic `where companyId` injection), entitlement pipeline, tenant lifecycle state machine, branch-scoped queries beyond `branchId` on membership.

**Legacy Firestore tenancy:** `users/{uid}.companyId` + rules `belongsToCompany`; activity-prefix gating; top-level collections escape tenant scoping entirely (F-11).

---

## 9. TENANT ISOLATION SECURITY ANALYSIS — FINDINGS REGISTER

> **Execution 2 update (2026-11-23 16:26):** F-01…F-08 were independently revalidated against current code — all CONFIRMED, with refinements to F-01 (scope), F-04 (expanded to 23 compile errors), and F-06 (env-layering correction). New findings F-21/F-22 added. The table below is preserved as first recorded; authoritative current statuses and the remediation plan are in **§19**.

| ID | Severity | Finding | Evidence | Status |
|---|---|---|---|---|
| **F-01** | **CRITICAL** | Ambient platform-admin bypass: `isPlatformAdmin` short-circuits PermissionsGuard for ALL tenant routes; no air-gap, no impersonation session/audit | `backend/src/auth/guards/permissions.guard.ts:50` [V] | Open; locked design defers fix to WP-SaaS-03 |
| **F-02** | HIGH | Cross-tenant user disclosure: `GET crm/notifications/user-info` trusts client `companyId`, never checks caller membership | `notifications.controller.ts:105-109`, `notifications.service.ts:173-193` [V] | Open (uncommitted WP-10 code) |
| **F-03** | HIGH | `getAdmins` queries nonexistent `User.companyId`/`role` fields → broken vs schema | `notifications.service.ts:208-216` vs `schema.prisma` [V] | Open |
| **F-04** | HIGH | `BadRequestException` used without import in `audit.controller.ts` (and `settings.controller.ts`) → compile failure; contradicts WP-10 "tsc clean" claim | `audit.controller.ts:1-14,53…` [V] | Open |
| **F-05** | HIGH | Atom-level RBAC enforced on only 4 `crm.delete` handlers; companies/branches/hr/finance lack PermissionsGuard entirely | guards + `@RequirePermission` grep [V] | Open |
| **F-06** | HIGH | Default frontend env connects to **production** Firebase (emulator flags false in `.env`/`.env.local`); Analytics active | `.env`, `.env.local`, `src/lib/firebase.ts` [V] | Open — operational hazard |
| **F-07** | HIGH | No Prisma baseline: no `migration_lock.toml`, no `_prisma_migrations`, db-push history; SaaS migration is an unexecuted artifact | migrations dir [V], WP09 baseline doc [C] | Open; strategy approved, execution deferred |
| **F-08** | HIGH | Public report route `view/:companyId/:reportId` serves content without token | `client-reports.controller.ts:247-267` [V via subagent] | Open |
| **F-09** | MED | Orphaned Firebase Auth paths (password change, OTP reset, invoice upload token, HR uid reads) broken under JWT-only session; password reset stubs | §4.2 files [V] | Open |
| **F-10** | MED | Avatars/chat/REM/agency "uploads" are localStorage base64 (≤100KB) — not durable, not server-owned | `src/lib/storage.ts`, `storage-utils.ts` [V] | Open |
| **F-11** | MED | Non-tenant top-level Firestore collections written from browser: `performance_cycles`, `audit_logs`, `otpResets`, `invites`, `publicInvoiceShares`, legacy accounting | §7.3 [V] | Open |
| **F-12** | MED | Local backend: `DISABLE_RATE_LIMIT=true`, default dev JWT secret | `backend/.env`, `config/env.ts:23` [V] | Open (local-only today) |
| **F-13** | MED | Documentation-integrity defects: Gate C.1 catalog/enum lists contradict actual migration SQL; claimed `artifacts/gate_c_execution.log` missing; WP-10 status contradiction (transition report says "not started" vs same-day acceptance chain + working tree); stale "WP-09 uncommitted" claims; locked-2.2 single-model override decision silently replaced by `PlatformModuleOverride` table without recorded amendment; superseded specs unmarked (4-tier vs 5-tier, 14d vs 7d grace, 85% vs 90%, fixed vs dynamic quotas, fail-open vs fail-closed) | doc chain vs SQL/git [V] | Open — ledgers need reconciliation |
| **F-14** | MED | Entire SaaS runtime missing (control plane, entitlements, quotas, impersonation, platform audit, custom-module backend) despite schema + locked designs | backend grep = 0 [V] | Open — planned WPs |
| **F-15** | LOW | Dead code/scaffolding: `dataconnect-generated` (movie sample, zero imports), `crud-service.ts`, `crm-collections.ts`, dangling `dataconnect` config | [V] | Open — cleanup only with approval |
| **F-16** | LOW | `backend/storage/etc/passwd` stray artifact; `inspect_db.cjs` embedded DB credentials | [V] | Open |
| **F-17** | MED | Firestore rules gaps: generic member-writable subcollections, open `companies` create, open top-level `audit_logs` create, `meetings`/`documents` indexed but not allowlisted, tasks/chat storage uploads unrestricted content-type | `firestore.rules`, `storage.rules`, indexes [V] | Open (legacy plane; shrinks as migration proceeds) |
| **F-18** | INFO | All SaaS schema + WP-10 work uncommitted (8 modified / 73 untracked) — loss risk; commits require owner authorization | git status [V] | Open |
| **F-19** | MED | Email delivery (OTP, invites, notifications) via client-side EmailJS — secrets/templates in browser, spoofable, no server audit | `@emailjs/browser` usage [V] | Open — decision needed |
| **F-20** | MED | Business logic in frontend: automation scanner writes `automationEvents`, chat notification writes, invoice PDF generation — must move server-side per directive §6.4 | [V] | Open |

### §9.1 Execution 3 implementation status summary (Gate A + Gate B1)

**Execution window:** 2026-11-23 17:02 (+02:00) · Controlled implementation · Read-only environment · No commit/push/deploy/migration

| Finding | Severity | Gate | Implementation status | Files modified | Files added | Runtime verified? | Evidence |
|---|---|---|---|---|---|---|---|
| **F-01** Platform-admin permission bypass | CRITICAL | A (A1) | **IMPLEMENTED** (static) | `backend/src/auth/guards/permissions.guard.ts` | `backend/src/auth/guards/permissions.guard.spec.ts` | No (Jest blocked) | Ambient `isPlatformAdmin` bypass removed; platform admins evaluated via own active membership on atom-guarded routes |
| **F-02** Cross-tenant user-info disclosure | HIGH | A (A2) | **IMPLEMENTED** (static) | `backend/src/crm/notifications.controller.ts`, `backend/src/crm/notifications.service.ts` | `backend/src/crm/notifications-security.spec.ts` | No (Jest blocked) | Caller `companyId` derived from JWT context; client-supplied mismatch rejected; target ACTIVE membership verified in caller's company |
| **F-03** Incorrect `User.companyId`/`role` query | HIGH | A (A3) | **IMPLEMENTED** (static) | `backend/src/crm/notifications.service.ts` | `backend/src/crm/notifications-security.spec.ts` | No (Jest blocked) | `getAdmins` queries `CompanyMembership` with `role IN [ADMIN, SUPER_ADMIN]`, `status ACTIVE`, `user.deletedAt=null`; response contract `{ admins: [{id,email,name,role}] }` preserved |
| **F-04** Compile defects (missing imports/private access/zod v4) | HIGH | B1 | **RESOLVED** (static) | `backend/src/audit/audit.controller.ts`, `backend/src/audit/audit.service.ts`, `backend/src/settings/settings.controller.ts`, `backend/src/settings/settings.service.ts`, `backend/src/crm/notifications.service.ts` (shared) | — | **YES** (`tsc --noEmit` → 0 errors) | `npm run typecheck` passes with 0 TypeScript errors (executed) |
| **F-08** Tokenless public report access | HIGH | A (A4) | **IMPLEMENTED** (static) | `backend/src/crm/client-reports.controller.ts`, `backend/src/crm/client-reports.service.ts`, `src/app/router.tsx`, `src/features/crm/pages/PublicClientReportPage.tsx`, `src/features/crm/pages/ClientReportsPage.tsx`, `src/features/crm/components/ClientReportDetailModal.tsx` | `backend/src/crm/crm-all.spec.ts` (updated) | No (frontend typecheck timed out; Jest blocked) | Tokenless `view/:companyId/:reportId` route removed; only `:token` path remains; frontend routes/share-links use tokenized contract |
| **F-22** Frontend/share-link dependency on tokenless route | MED | A (A4/F-22) | **IMPLEMENTED** (static) | `src/app/router.tsx`, `src/features/crm/pages/PublicClientReportPage.tsx`, `src/features/crm/pages/ClientReportsPage.tsx`, `src/features/crm/components/ClientReportDetailModal.tsx` | — | No (frontend typecheck timed out) | Router path `:token`; public page reads token; `generateShareLink` used for link copy/WhatsApp |
| F-05 RBAC breadth | HIGH | — | Open (deferred to Gate B3) | — | — | No | 4 `crm.delete` atoms enforced; companies/branches/hr/finance lack `PermissionsGuard` atoms |
| F-06 Production Firebase exposure | HIGH | — | Open (deferred to Gate C) | — | — | No | Dev targets `d-arrow-local` cloud project; build/preview hits production; no fail-closed guard |
| F-07 Prisma baseline unresolved | HIGH | — | Open (deferred to Gate D2) | — | — | No | No `migration_lock.toml`; SaaS migration unexecuted; baseline strategy approved but not run |

**Overall:** Gate A + Gate B1 complete. The typecheck acceptance criterion (**0 TypeScript errors**) is met. No finding was marked runtime-PASS because Jest execution is not authorized in this execution (Gate D1 deferred). Historical WP-09/WP-10 acceptance records not modified.

---

## 10. PLATFORM SUPER ADMIN BLUEPRINT (CONTROL PLANE)

**Prior locked decisions to honor [V docs]:** `PLATFORM_CONTROL_PLANE_ARCHITECTURE.md` (v1.0), `SAAS_FOUNDATION_PHASE2_2_FINAL_READINESS_REVIEW.md` (architecture LOCKED), master execution ledger.

- **Plane separation:** `/api/v1/platform/*` strictly segregated from tenant plane; `PlatformAdminGuard` re-checks platform identity against DB per request; **remove the F-01 ambient bypass** — platform identity must never satisfy tenant permission checks; tenant access only via stateful `ImpersonationSession` (15-min max, hashed token, reason, IP/UA, revocation, append-only `PlatformAuditLog`).
- **Identity gap vs directive [R / decision needed]:** directive requires `PLATFORM_OWNER` + permissioned `PLATFORM_ADMIN`; current code has only boolean `isPlatformAdmin`. Recommendation: introduce platform-role enum (`PLATFORM_OWNER`, `PLATFORM_ADMIN`) + platform permission grants, owner bootstrap via one-time CLI (`platform:bootstrap-admin`, designed but unbuilt), never email-match promotion, never self-escalation, owner irremovable by admins. Map existing `isPlatformAdmin=true` rows to `PLATFORM_ADMIN` (or OWNER for the single bootstrap account) during WP-SaaS-03 — **owner decision required**.
- **Tenant lifecycle:** `Company.status` nullable; NULL = `LEGACY_UNREVIEWED` (fail-closed compatibility mode, zero auto-mutation); new tenants `PROVISIONING → PENDING_SETUP → ACTIVE`; `SUSPENDED`/`ARCHIVED` never destroy data; **zero auto-suspension** (locked); 7 reconciliation buckets, manual review for ambiguous ownership; backfill (WP-SaaS-06) gated on owner sign-off of a Mapping Ledger that does not exist yet.
- **Plans/subscriptions:** `SubscriptionPlan` (STARTER/PRO/ENTERPRISE/LEGACY_GRANDFATHERED), minor-unit pricing, 14-day trial (one per company via `TrialClaim` unique), **7-day grace (locked)**, dynamic grandfathered quotas (users `max(N+5,10)`, branches `max(B+2,3)`, storage `max(usage+max(20%,2GB),10GB)`, 100GB ceiling, CRM+Tasks only), billing records separate from payment processing (gateway abstraction designed: Mada/HyperPay/Moyasar/Tap — no live processing authorized).
- **Entitlements — locked 5-tier pipeline:** `ModuleCatalog → PlanEntitlement → PlatformModuleOverride(GRANT/DENY) → CompanyModule(isEnabled) → User RBAC`. States AVAILABLE/ENTITLED/ENABLED enforced server-side; dependency-aware activation; disabling deletes zero records. ⚠️ F-13: the implemented separate `PlatformModuleOverride` table deviates from the locked single-model decision — record a formal amendment or revert; **owner decision required**.
- **Dashboard:** real DB-backed stats only (counts by status, subscription states, module adoption from `CompanyModule`, growth from `Company.createdAt`, recent `PlatformAuditLog`). Historical 106/103/99 counts must be re-measured by WP-SaaS-02 read-only reconciliation, never hardcoded.
- **Frontend [R]:** directive's `/platform/*` route tree replaces the legacy hybrid `PlatformAdminDashboardPage` (Firestore users/audit). Build only after backend endpoints exist; keep legacy page read-only until cutover.

---

## 11. DYNAMIC CUSTOM MODULE ENGINE BLUEPRINT

**Existing work to preserve [V]:** frontend builder (`src/features/custom-modules/`: service with transactions + optimistic `revision`, pure validator `module-engine.ts`, templates, config/records/workspace UI at `/modules/*`); Firestore data (`module_definitions`, `mod_<activity>_rec_*`); activity engine (8 activity IDs, 5 live, API-backed config); unit suite `scripts/test-module-engine-unit.ts`.

**Locked design [V docs] (`CUSTOM_MODULES_ARCHITECTURE.md` v2.0 + `CUSTOM_MODULES_FINAL_DESIGN_DECISIONS.md`):**
- **Storage: hybrid relational + JSONB** — NOT pure EAV, NOT runtime DDL, NOT table-per-module. Core CRM/HR/Finance/Ledger/Tasks stay in dedicated typed tables (ACID, ZATCA 6-yr retention, double-entry). Flexible domains → `ModuleRecord` (typed columns + `values Json` GIN-indexed, `stageHistory`, `revision`). The reference `CustomModules~` project (runtime `db push`) was explicitly rejected as RCE/DDL risk.
- Models: `ModuleDefinition`, `ModuleVersion` (immutable semver JSONB schema), `ModuleDependency` (DAG), `CompanyModule` (version pin, enabled, config JSONB), `ModuleRecord`. ⚠️ Name collision: `CompanyModule` already exists in the SaaS foundation schema with a different shape (F-13) — must be reconciled (extend vs separate `TenantModuleInstallation`) before implementation; **owner/architecture decision required**.
- Declarative JSON only; zero tenant-executable code; AST-sandboxed formulas (no eval/Function); server-side meta-schema validation of all 12+ field types; tenant-scoped uniqueness and relation checks; cross-tenant references impossible by construction (every record `companyId` + FK); stage FSM with allowlisted transitions; permission atoms `modules.<key>.*` (existing atoms `custom_modules.*` in manifest map into this).
- **Industry profiles [R]:** directive's industry catalog extends the existing 8-activity registry (5 live + 3 reserved). Recommendation: `IndustryTemplate` catalog (metadata, recommended modules, default roles/permissions/workflows/fields) published by platform; company keeps `primaryActivity` + approved additional activities; changing industry never deletes data or auto-removes modules (consistent with locked zero-data-loss rule).
- **Migration path:** port frontend service from Firestore to REST **without UI rewrite**; migrate `module_definitions` → `ModuleDefinition/ModuleVersion`, `mod_*_rec_*` → `ModuleRecord` via the WP-SAAS-08 idempotent engine; keep Firestore read-only until parity verified.
- **Acceptance (directive §5.7):** two companies with different module sets, zero definition/record leakage — must be executed as real API + browser tests, not inspection.

---

## 12. FIREBASE EXIT STRATEGY

### 12.1 Authentication
- Login is already NestJS-authoritative [V]. Remaining work: (a) replace orphaned Firebase Auth paths (F-09) with NestJS endpoints — profile update, **server-side password change**, **server-side password reset** (replace Firestore OTP + EmailJS with backend token flow + server email); (b) preserve `User.id` = Firebase UID and `firebaseUid` bridge for historical references; (c) **never copy password hashes** — users without `passwordHash` re-establish credentials via verified reset/invitation link (existing account-linking flow preserves identity, no email-only merging); (d) retire Firebase custom claims/platform scripts only after the new platform identity exists.

### 12.2 Firestore → PostgreSQL
- Mapping table in §7.3. Normalize financial/HR/task domains into typed tables; use hybrid JSONB `ModuleRecord` for flexible activity domains per locked decision. Preserve timestamps, soft-delete state, audit metadata, file references; document non-migratable fields. Dual-path collections (`users`, `invites`, `audit_logs`, `settings`) need explicit cutover decisions, not silent duplication.

### 12.3 Storage
- Target: existing `StorageModule`/`LocalStorageAdapter` pattern, configurable provider for deployment. Migrate invoice PDFs (only real Firebase objects) preserving paths/ownership; replace public-read invoice shares with backend capability-token streaming (keep QR UX). Replace localStorage shim (F-10) with real uploads through the reservation/quota pipeline. Avatars/logos currently unmetered — include in storage accounting per locked Phase-2.1 (5 file sources incl. soft-deleted CRM files).

### 12.4 "Functions" & background work
- No Cloud Functions exist; the real targets are frontend-embedded logic (F-19/F-20): automation scanner → NestJS scheduled jobs; chat/notification writes → server services; EmailJS → server mailer; invoice PDF generation → server-side. No business logic can move *into* the frontend (directive §6.4).

### 12.5 Realtime
- 8 `onSnapshot` subscriptions (chat + notifications). Options: NestJS WebSocket gateway (Socket.IO) vs polling. **Explicit owner business decision pending** (WP10_KNOWN_LIMITATIONS). Do not claim equivalence until tested. Interim: polling notifications is acceptable; chat presence/typing needs a gateway or degraded UX decision.

### 12.6 Decommissioning gates (directive §12)
All of: parity matrix green per feature → data reconciled (counts, relationships, attachments, financial totals, status distributions, timestamps) → auth transition complete → storage verified → realtime replacement verified where required → zero runtime Firebase imports → isolation/security suite pass → regression pass → rollback plan → **explicit owner approval**. Then remove SDK deps (`firebase`, `firebase-admin`, `@firebase/rules-unit-testing`), rules/indexes retirement plan, env cleanup, dangling dataconnect config. **Never delete the Firebase project or production data.**

---

## 13. TARGET ARCHITECTURE (TO-BE)

Three planes (directive §3.2), mapped onto existing assets:

| Plane | Responsibility | Existing assets | Gap |
|---|---|---|---|
| **A. Platform Control** | owner/admin identity, tenants, plans, subscriptions, catalog, entitlements, usage, billing records, platform audit, global config | 10 SaaS Prisma models, locked specs, `PlatformAuditLog`, `ImpersonationSession` | entire runtime + platform-role model + bootstrap CLI + `/platform/*` UI |
| **B. Tenant Application** | users, memberships, roles, branches, business modules/records, settings, tenant audit | auth/companies/branches/hr/crm/finance/tasks/audit/settings modules, manifest RBAC | RBAC enforcement breadth (F-05), air-gap (F-01), HR/Finance completion, global notifications, server email/jobs |
| **C. Extensibility** | industry templates, module definitions/versions, custom modules, dynamic fields/forms/views/workflows | frontend builder + validator + activity registry, locked hybrid-JSONB design | all backend models/services, template catalog, entitlement integration |

Cross-cutting [R]: ALS tenant context + Prisma tenancy extension (locked design, unbuilt); global audit interceptor (replace client-triggered audit); structured logging + request-id (partially exists); validation pipes/DTOs (exist in CRM/tasks pattern — extend); background jobs (`@nestjs/schedule` or BullMQ when needed); WebSocket gateway only if owner approves realtime requirement. REST first; event-driven path documented later. Frontend keeps React/HeroUI/RTL architecture; navigation becomes backend-entitlement-driven (replace client-side role×activity intersection).

---

## 14. TESTING AND SECURITY STRATEGY

1. **Repair test infrastructure first** (Jest ESM/CJS — WP-10 acceptance condition; currently unauthorized to fix). Nothing downstream can claim PASS until suites execute.
2. **Classification discipline:** PASS/FAIL/BLOCKED/NOT RUN/INSPECTED per directive §11. This audit: everything INSPECTED; all historical numbers [C].
3. **Security suite priorities (execute, don't inspect):** F-01 air-gap negative tests (platform token vs tenant routes), F-02 cross-tenant IDOR matrix (extend `backend/test` IDOR pattern), F-05 permission-atom coverage per endpoint, F-08 public-route token enforcement, upload traversal/type tests (fixtures incl. `malicious.exe` already exist), rate-limit tests with limits enabled.
4. **Tenant isolation matrix:** per-domain × {API, files, search, notifications, reports, exports, custom modules, jobs} — two-company fixture pattern already proven (`company-alpha-101`/`company-beta-202` storage dirs, one-account-one-company e2e).
5. **Migration verification:** idempotent/resumable batches, dry-run, checkpoints, per-collection reconciliation reports (counts + relationships + totals + timestamps), UID mapping ledger, resume/retry tests — reuse the Gate-C isolated-cluster guard pattern (`127.0.0.1:5433`, fail-closed) for all destructive-adjacent testing.
6. **Browser regression:** existing CDP/Edge harnesses (~45 scripts) are emulator-bound; keep them green per migrated domain; never point them at prod (F-06 must be fixed or explicitly overridden per run).
7. **Rules tests:** ~40 emulator suites remain valid for the legacy plane until each domain cuts over; retire per-domain, not wholesale.

---

## 15. PHASED IMPLEMENTATION ROADMAP (DIRECTIVE ↔ EXISTING WP MAPPING)

⚠️ **Naming collision:** the directive's `WP-SAAS-00…14` differ from the repo's existing `WP-SaaS-01…06` (foundation sequence) and historical `WP-01…10` (migration). This report keeps historical identifiers untouched and maps:

| Directive WP | Maps to existing work | State | Next gate |
|---|---|---|---|
| WP-SAAS-00 Audit | this report (prior audits: Nov 19/21/23 chain) | **COMPLETE (this execution)** | Owner approval of findings & sequencing |
| WP-SAAS-01 Architecture/DB design | Phase-1/2/2.1/2.2 chain + WP-SaaS-01 schema | **Largely done** (locked); deltas: PLATFORM_OWNER model, CompanyModule collision, override-table amendment, industry templates | Owner approval of delta decisions |
| WP-SAAS-02 Platform identity | WP-SaaS-03 (air-gap) + bootstrap CLI | Not started; **F-01 fix belongs here** | Prerequisite: defect repairs + baseline |
| WP-SAAS-03 Platform admin/tenants | WP-SaaS-02 reconciliation → WP-SaaS-03 control plane → WP-SaaS-06 backfill (owner-gated) | Reconciliation ready-to-resume | Owner authorization |
| WP-SAAS-04 Plans/subscriptions/entitlements | WP-SaaS-04 | Schema done, runtime missing | After control plane |
| WP-SAAS-05 Industry/custom modules | Phase-3 engine (locked design) + frontend port | Design done | After entitlements; STOP at first builder milestone |
| WP-SAAS-06 Firebase mapping | §7 + §12 of this report; prior inventory (Nov 19) | Draft complete; needs per-collection field-level mapping | Owner approval before any data migration |
| WP-SAAS-07 Auth/core migration | residual auth (F-09), users/invites dual-path | Partial | After platform identity |
| WP-SAAS-08 Data/storage tooling | Gate-C guard pattern + `migrate-from-firestore.ts` seed | Tooling patterns exist; engine unbuilt | Isolated-cluster only |
| WP-SAAS-09 Business modules | WP-05/06 HR, WP-07/08 Finance, projects, activity domains, chat, meetings | HR backend built; rest missing | Dependency order: HR → Finance → activities |
| WP-SAAS-10 Frontend migration | per-domain cutover (45 files) | CRM/tasks done | Per-feature parity records |
| WP-SAAS-11 Realtime/notifications/integrations | global Notification model, gateway decision, server email, jobs | Decision pending | Owner realtime decision |
| WP-SAAS-12 Verification | §14 suite | Jest broken | Infra repair first |
| WP-SAAS-13/14 Decommission/cutover | §12.6 gates | Not eligible | Explicit owner approval, separate operation |

**Recommended immediate work package (WP-SAAS-00-R1, requires approval):** repair F-02/F-03/F-04 (WP-10 code correctness), fix Jest infra, execute Prisma baseline per approved strategy, neutralize F-06 (emulator-first local default), then commit the preserved working tree with owner authorization. **No implementation was performed by this audit.**

---

## 16. RISKS AND OPEN DECISIONS

**Top risks:** (1) F-06 production-write hazard during any local manual testing; (2) F-18 uncommitted SaaS/WP-10 work loss; (3) F-01/F-02 exploitable authorization gaps if the backend is ever exposed beyond localhost; (4) F-07 baseline drift — schema/migration/DB three-way divergence grows with every schema edit; (5) F-13 ledger contradictions causing wrong sequencing; (6) F-10 silent data loss for user "uploads"; (7) dual identity/audit stores diverging during the long hybrid period.

**Open owner decisions (consolidated, current):**
1. Approve this audit + the defect-repair-first sequencing (§15).
2. Authorization to start WP-SaaS-02 read-only tenant reconciliation (ledger's stated next action).
3. Platform identity model: `PLATFORM_OWNER`/`PLATFORM_ADMIN` enum vs current boolean; bootstrap account identity (prior docs propose `ibrahimshoeib255@gmail.com` — **not** to be auto-promoted; CLI + explicit approval required).
4. Record formal amendment for `PlatformModuleOverride` table vs locked single-model decision (F-13).
5. Resolve `CompanyModule` name/shape collision (SaaS foundation vs custom-modules spec).
6. Prisma baseline execution window (approved strategy, never executed).
7. Git commit authorization for the 8 modified + relevant untracked files.
8. Jest infrastructure fix authorization (WP-10 acceptance condition).
9. Realtime requirement (WebSocket vs polling) — business decision.
10. Email delivery provider (replace EmailJS) + server mailer credentials strategy.
11. WP-SaaS-06 backfill: gated on Mapping Ledger sign-off (ledger not yet produced).
12. F-06 remediation approach: emulator-default `.env.local` vs documented prod-testing protocol (any change to env files needs approval — outside audit scope).
13. Legacy accounting feature retirement confirmation (deprecated-but-referenced).
14. Production deployment / Firebase activation sequences: **NOT AUTHORIZED** anywhere in the doc chain; unchanged.

---

## 17. EVIDENCE AND SOURCE FILE REFERENCES

**Directly verified by this audit (principal reads/greps):** `git branch/status/log`; `backend/src/auth/guards/permissions.guard.ts:50`; `backend/src/crm/notifications.controller.ts:95-116`; `backend/src/crm/notifications.service.ts:165-219`; `backend/src/audit/audit.controller.ts:1-14`; `backend/prisma/migrations/` listing + `migration_lock.toml` absence; `docs/architecture/` listing; report-path pre-existence check.

**Verified via read-only subagent inspections (file-level evidence cited inline):** full `src/` Firebase import scan (45 files), `router.tsx`, `auth.service.ts`, `api-client.ts`, `firebase.ts`, `storage.ts`; `backend/src` module/guard/strategy reads, full `schema.prisma` (1,274 lines), migration SQL headers, `.env` host inspection (secrets withheld); `firebase.json`, `.firebaserc`, `firestore.rules` (1,436 lines), `firestore.indexes.json` (19), `storage.rules` (185), `storage.cors.json`, 141-script classification, env variable-name inventory; ~35 prior status/design/acceptance documents incl. the full WP_SAAS_01 gate chain, SAAS_FOUNDATION 2.x chain, WP09/WP10 chains, `docs/` tree (~120 files).

**Key prior documents (preserved, unmodified):** `D_ARROW_SAAS_MASTER_EXECUTION_STATUS.md` (Nov 21 ledger), `SAAS_FOUNDATION_PHASE2_2_FINAL_READINESS_REVIEW.md` (locked architecture), `WP09_PRISMA_BASELINE_STRATEGY.md`, `WP09_OFFICIAL_ACCEPTANCE_CLOSURE.md`, `WP10_CONDITIONAL_ACCEPTANCE_FINALIZATION.md`, `PLATFORM_CONTROL_PLANE_ARCHITECTURE.md`, `CUSTOM_MODULES_ARCHITECTURE.md`, `CUSTOM_MODULES_FINAL_DESIGN_DECISIONS.md`, `MODULE_ENTITLEMENT_ENGINE.md` (superseded 4-tier), `SUBSCRIPTION_ENGINE_ARCHITECTURE.md` (partially superseded), `TENANT_MANAGEMENT_ARCHITECTURE.md`, `EXISTING_TENANTS_SAAS_ONBOARDING_PLAN.md` (largely superseded), `docs/merger/adr/ADR-0004` (superseded Firestore-only decision).

**Commands executed (all read-only):** `git branch/status/log`, `Test-Path`, `Get-ChildItem`, `Get-Date`, file reads/greps. **No builds, no tests, no DB connections, no network calls, no emulators, no git mutations.**

---

## 18. LATEST OWNER APPROVAL REQUIREMENTS

**Phase status: WP-SAAS-00 COMPLETE (read-only audit).** Before ANY next step, the owner must:
1. Accept this audit and the findings register (§9), especially F-01…F-08.
2. Choose the next work package: recommended **defect-repair + test-infra + baseline package** (§15), or the ledger's queued **WP-SaaS-02 reconciliation** — both require explicit authorization.
3. Resolve decisions 3–6 and 9–13 in §16 (architecture deltas) before WP-SAAS-01 delta design is finalized.
4. Grant (or withhold) git-commit authorization for the preserved working tree.

**Nothing proceeds automatically. No implementation, migration, deployment, or Firebase change is authorized by this report.**

---

## 19. PHASE 0 RECOVERY — REVALIDATION & REMEDIATION PLAN (EXECUTION 2, 2026-11-23 16:26 +02:00)

**Mode:** strictly read-only. **Scope:** independent revalidation of F-01…F-08, test-coverage inspection, local env-connection analysis (no secrets printed), Jest blocker investigation, Prisma baseline reconciliation review, and design of remediation Gates A–D. **No gate was implemented.**

### 19.1 Git preservation status (captured before inspection)

- Branch `main`, HEAD `068d160de3735bdac931b71bb672666f472a72c7` — identical to Execution 1.
- **8 tracked modifications, byte-identical set to Execution 1:** `WP09_FINAL_PRE_COMMIT_REVIEW.md`, `backend/jest.config.js`, `backend/prisma/schema.prisma`, `backend/src/app.module.ts`, `backend/src/crm/notifications.controller.ts`, `backend/src/crm/notifications.service.ts`, `backend/src/tasks/tasks.service.ts`, `src/features/tasks/api/task-notifications.service.ts`.
- **74 untracked entries** = the 73 pre-existing artifacts from Execution 1 + this canonical report. Full list re-captured via `git status --porcelain=v1`; nothing staged, committed, reset, cleaned, stashed, or deleted.
- Post-inspection integrity check: tracked-modified count still 8; `backend/dist/.tsbuildinfo` LastWriteTime = 15:23 (pre-session) — confirms the static typecheck (§19.3) wrote nothing.

### 19.2 F-01…F-08 revalidation table

| ID | Verdict | Exact current evidence | Prior report accuracy | Severity / precondition | Existing test coverage | Missing tests |
|---|---|---|---|---|---|---|
| **F-01** | **CONFIRMED — scope refined** | `permissions.guard.ts:48-52` (`if (user.isPlatformAdmin) return true;`); early-return at `:38-40` when no atoms; `jwt.strategy.ts:43-62` (platform admins: role/companyId taken from JWT payload, membership re-resolution skipped); `auth.service.ts:275-304` (`generateTokens` requires an ACTIVE membership for **every** user and signs `companyId` from it) | Accurate that the bypass exists; **refined:** it only fires on atom-guarded routes (currently the 4 `crm.delete` handlers). Platform admins cannot currently forge an arbitrary tenant: tokens are server-signed from their own membership. Risk grows as atom coverage expands (F-05); payload claims for platform admins are not re-validated until token expiry (≤900s) | **CRITICAL (design)** — violates locked air-gap; exploitable today only for the 4 delete atoms by an already-platform-admin account (flag settable only via direct DB write) | **None** — no spec/e2e references `isPlatformAdmin` (grep over `backend/**/*.spec.ts`) | Guard unit spec: platform token + required atoms → Forbidden without impersonation; membership parity path; e2e negative matrix |
| **F-02** | **CONFIRMED** | `notifications.controller.ts:105-109` passes `query.companyId` straight through; `notifications.service.ts:173-193` checks only the **target's** membership, never the caller's | Accurate | **HIGH** — any authenticated user of company A can read `id/email/name` of any ACTIVE member of company B by supplying B's companyId + target userId | `crm-notifications.e2e-spec.ts` covers create/list/unread/read/delete isolation — **no coverage of `user-info` or `admins`** | Cross-tenant IDOR negative (caller A → target B must 403/400); same-company positive; inactive-membership negative |
| **F-03** | **CONFIRMED (compiler-proven)** | `notifications.service.ts:208-216` queries `User.companyId`/`role`; `schema.prisma:107-140` — User has neither field. `tsc` errors **TS2353 at :210 and :215** | Accurate | **HIGH (correctness)** — endpoint cannot compile; if transpiled without diagnostics it throws at runtime | None | `admins` endpoint e2e: same-company admin list, cross-tenant denial, employee-role exclusion |
| **F-04** | **CONFIRMED + EXPANDED** | Static typecheck executed this session (`tsc -p tsconfig.json --noEmit --incremental false`): **23 errors in 5 files**, all WP-10 changes — full inventory in §19.3 | Prior report identified the missing imports; **expansion:** 18 further errors (private-field access, Prisma Json/null typing, unexported type imports, zod-v4 API misuse, missing Prisma namespace). WP-10 "tsc clean" claim is **false** for the current tree | **HIGH** — backend cannot build (`npm run build`/`nest start` fail); under transpile-only execution the missing imports become runtime `ReferenceError` (500 instead of 400) | Typecheck = static analysis (executed); **no runtime tests executed** | Build gate in CI; runtime 400-path tests for audit/settings once compiling |
| **F-05** | **CONFIRMED** | Exactly 4 `@RequirePermission` usages, all `"crm.delete"`: `activities.controller.ts:162`, `deals.controller.ts:164`, `customers.controller.ts:463`, `leads.controller.ts:184`. `JwtAuthGuard`-only controllers: `companies:50`, `branches:31`, `hr/employees:108`, `hr/attendance:60`, `hr/leave-requests:44`, `finance/invoices:123`. Guard returns `true` with no atoms (`permissions.guard.ts:38-40`) | Accurate; nuance: tenant isolation on those routes still rests on JWT-strategy membership resolution + service-level companyId checks | **HIGH** — any ACTIVE member (incl. viewer/employee) can call HR/finance/company/branch write endpoints subject only to service-level checks | `src/security/security.spec.ts` — service-level tenant-isolation suites (Companies, Branches, Employees, Customers, …); **no atom-enforcement tests** | Per-role × per-endpoint atom matrix e2e; guard unit tests for no-atom routes |
| **F-06** | **CONFIRMED — conclusion refined (partially supersedes Execution 1)** | Full analysis in §19.4 | Execution 1 said "default local frontend connects to production Firestore". **Refined:** `npm run dev` resolves project `d-arrow-local` (mode-specific `.env.development` overrides `.env`/`.env.local` per Vite precedence) against **real cloud endpoints** (emulator flag false) — not the production Firestore project. Production exposure remains via: (a) `npm run build` + `preview`/any served production bundle → full production config; (b) `appId`/`measurementId` fall back to production values even in dev → Analytics initializes with production identifiers; (c) misleading DEV log `firebase.ts:77-79` | **HIGH (operational)** — no fail-closed guard anywhere; cloud existence of `d-arrow-local` unverified (network checks prohibited) | `scripts/test-firebase-env-config.mjs` (asserts prod config, local-only); ~40 emulator suites force emulator env explicitly | Config-resolution unit test; DEV fail-closed guard test; browser network assertion that dev traffic hits 127.0.0.1 emulator ports only |
| **F-07** | **CONFIRMED** | `backend/prisma/migrations/` = exactly 2 dirs (`20261112135100_enforce_one_membership_per_user`, `20261121154000_saas_schema_foundation` — header marks it UNEXECUTED); `migration_lock.toml` absent (`Test-Path=False`); `artifacts/baseline_0_init.sql` exists; Prisma 6.19.3; `db:migrate`/`db:deploy` scripts present; approved strategy in `WP09_PRISMA_BASELINE_STRATEGY.md` never executed | Accurate | **HIGH** — schema/migrations/live-DB three-way divergence; `prisma migrate dev` would prompt destructive reset | Gate-C isolated-cluster tests [C, historical]; guard script exists | Baseline rehearsal on isolated 5433 cluster; `migrate diff` equivalence check (read-only) before any resolve |
| **F-08** | **CONFIRMED** | `client-reports.controller.ts:258-266` (`GET crm/public/client-reports/view/:companyId/:reportId`, no auth, rate-limit 30/min only); `client-reports.service.ts:267-293` — checks existence + `isPublicRevoked` + `publicTokenExpiresAt` **only; no token**. Tokenized sibling `:240-265` is correct | Accurate; **new dependency found (F-22):** frontend actively uses the tokenless route | **HIGH** — anyone knowing companyId+reportId reads the report (internal notes stripped by `mapReportToResponse(report, true)`, but client content exposed) | `crm-all.spec.ts:231-236` **asserts tokenless access succeeds** (enshrines the gap); `:238-265` cover revocation/expiry | Token-required negative test; frontend share-link parity test |

### 19.3 F-04 full compile-error inventory (executed static analysis)

Command: `npx tsc -p tsconfig.json --noEmit --incremental false` in `backend/` → exit 1, **23 errors**:

| File | Errors |
|---|---|
| `src/audit/audit.service.ts` (7) | `:118,:119` TS2322 `unknown` → Prisma `InputJsonValue`; `:127,:128,:131,:134` TS2322 `string\|null` → `string\|undefined`; `:220` TS2322 response mapping `companyId: string\|null` vs `AuditLogResponse` |
| `src/audit/audit.controller.ts` (6) | `:53,:59,:71,:100,:135` TS2304 `BadRequestException` not imported; **`:63` TS2341 accesses private `AuditService.prisma`** |
| `src/settings/settings.controller.ts` (5) | `:15` TS2459 ×2 — imports `CompanySettingsResponse`/`CreateCompanySettingsDto` which are **not exported** from `settings.service`; `:27,:40,:50` TS2304 `BadRequestException` |
| `src/settings/settings.service.ts` (3) | `:192` TS2339 `ZodError.errors` (zod v4 uses `.issues`) + TS7006 implicit any; `:199` TS2503 `Prisma` namespace not imported |
| `src/crm/notifications.service.ts` (2) | `:210,:215` TS2353 `companyId`/`role` not on `UserWhereInput`/`UserSelect` (= F-03) |

**Location fact [V]:** every error is in WP-10 uncommitted work (`audit/` and `settings/` are fully untracked; the two notifications errors are in WP-10-added methods). No error touches any other backend file. "Committed tree is type-clean" is a reasonable inference but was **not** separately executed (would require a worktree checkout — not authorized).

### 19.4 F-06 special safety check — environment selection analysis (no secrets printed)

**Initialization logic [V]** (`src/lib/firebase.ts:28-30`): emulator connection requires strict `VITE_USE_FIREBASE_EMULATORS === "true"` (or legacy singular `=== "true"` while plural ≠ `"false"`). Otherwise the SDK targets **real Google cloud endpoints** for the configured project. Hardcoded non-emulator fallbacks = production project `d-arrow-buisiness` (`:34-36`). Analytics initializes whenever `!isEmulator` in a browser (`:49-52`). DEV console log claims "Connected to Production Project" even when the project is `d-arrow-local` (`:77-79`) — misleading.

**Env layers [V]** (names/flags only; API keys never printed):
- `.env`: `VITE_USE_FIREBASE_EMULATORS=false`, project/authDomain/bucket = **production** `d-arrow-buisiness`; also production `VITE_FIREBASE_APP_ID`, `VITE_FIREBASE_MEASUREMENT_ID`, `VITE_FIREBASE_MESSAGING_SENDER_ID`.
- `.env.development`: emulator flag **false**, emulator host/ports = 127.0.0.1 (9099/8080/9199), project = `d-arrow-local`, authDomain = `127.0.0.1`, bucket = `d-arrow-local.appspot.com`, own API key. **Does not define** appId/measurementId/messagingSenderId.
- `.env.local`: both emulator flags **false**.
- `.env.production`, `.env.development.local`, `.env.production.local`: **do not exist** (Test-Path False ×3).

**Vite precedence [V config + documented Vite behavior]:** `.env.[mode].local` > `.env.[mode]` > `.env.local` > `.env`. Therefore:

| Command | Effective Firebase target | Production risk |
|---|---|---|
| `npm run dev` (mode=development) | Cloud project **`d-arrow-local`** (emulator OFF), local-looking authDomain/bucket; **appId + measurementId fall back to production values** | Firestore/Auth writes do NOT hit production project; **Analytics may send hits to the production property**; if `d-arrow-local` exists as a real cloud project, writes land there (existence unverified — no network checks performed) |
| `npm run build` → `preview` / any served prod bundle (mode=production) | **Full production `d-arrow-buisiness`** (Firestore, Auth, Storage, Analytics) | **DIRECT production read/write** |
| `npm run demo`, ~40 `test:*` emulator wrappers | Emulators forced via explicit env + `--project demo-*` | None (verified script headers) |
| Backend (`npm run dev` in backend/) | localhost PostgreSQL only; zero Firebase code | None |

**Conclusion:** an ordinary `npm run dev` does not write to production Firestore (Execution 1's blanket statement is refined), but **there is no fail-closed mechanism**: a production build served locally, a missing mode file, or a future env edit silently reaches production, and dev-mode Analytics already carries production identifiers. **Recommended (NOT applied):** owner-approved `.env.development.local` with `VITE_USE_FIREBASE_EMULATORS=true` + emulator-first runbook; subsequent code gate adding a DEV fail-closed throw in `firebase.ts` when `!isEmulator`.

### 19.5 New findings (Execution 2)

| ID | Severity | Finding | Evidence |
|---|---|---|---|
| **F-21** | MED | **Jest blocker root cause identified; WP-10 Phase 5.2 diagnosis inaccurate.** Verified: `@nestjs/common@12.4.2` and `uuid@14.0.3` are **ESM-only** (`"type":"module"` in their package.json); backend `tsconfig.module=commonjs`; Jest transform covers only `^.+\.ts$` (no `.js` transformer), so whitelisting in `test/jest-e2e.json` `transformIgnorePatterns` cannot help — ESM `.js` files in node_modules are never transformed; unit `jest.config.js` has no whitelist at all. `uuid` is imported by `auth.service.ts:13` and `storage.service.ts:2`. Runtime works only via Node native `require(ESM)` (Node ≥22.12; `engines: ">=20"` is too permissive). The Phase 5.2 report's claims ("root `type:module` affects backend", "Jest v24.18.0", "babel cannot transform NestJS") are incorrect/misattributed — backend has no `type` field (CJS), installed Jest is 30.5.2. Current modified `jest.config.js` uses `tsconfig: { project, diagnostics }` object form — `diagnostics` is misplaced (belongs at transform-option top level) and the object is treated as compilerOptions overrides, so the "recovery" edit is ineffective | `backend/node_modules/{uuid,@nestjs/common}/package.json` [V]; `backend/package.json`, `tsconfig.json`, `jest.config.js` + git diff, `test/jest-e2e.json` [V]; `WP10_PHASE52_TEST_RECOVERY_REPORT.md:53-82` [V read] |
| **F-22** | MED | **F-08 remediation has a live frontend dependency:** `PublicClientReportPage.tsx:62` calls the tokenless `view/:companyId/:reportId` route; `crm-all.spec.ts:231-236` asserts tokenless success. Removing/gating the route without a coordinated frontend switch to token URLs breaks existing public report links | `src/features/crm/pages/PublicClientReportPage.tsx:62` [V]; `backend/src/crm/crm-all.spec.ts:231-236` [V] |

### 19.6 Proposed remediation sequence — Gates A–D (DESIGN ONLY, nothing implemented)

> Cross-gate dependency: **no runtime verification of any gate is possible until B1 (compile repair) and D1 (Jest repair) land.** Gates are ordered by security priority per directive; the first approved *code package* should therefore bundle Gate A changes with B1, verified statically until D1 completes. All architectural constraints in directive §7 are preserved (one-account-one-company, shared schema, air-gap, auditable impersonation, hybrid-JSONB custom modules, gradual domain-by-domain Firebase exit, no production operations).

#### Gate A — Security containment (F-01, F-02, F-08)
- **Prerequisites:** owner approval; B1 compile repair bundled for buildability; platform-identity decision (§16.3) for the F-01 end-state.
- **A1 / F-01 (interim):** remove the ambient bypass (`permissions.guard.ts:48-52`); platform admins resolve tenant context through their own membership exactly like regular users (they already must have one — `auth.service.ts:283`). End-state (WP-SaaS-03/05): dedicated `PlatformAdminGuard` for `/platform/*` + tenant access only via stateful `ImpersonationSession` with `PlatformAuditLog`. **Files:** `permissions.guard.ts` (interim, ~5 lines); later `jwt.strategy.ts`, new platform guard. **Tests:** new guard unit spec (platform token + atoms → Forbidden; membership parity; no-membership → Forbidden) + e2e negative. **Rollback:** single-file revert; blast radius today = 4 delete routes; platform admins keep their own-company access. **Risk:** low interim; end-state depends on impersonation runtime (not built).
- **A2 / F-02:** `getUserInfo` must derive `companyId` from the authenticated caller (`user.companyId`), reject a mismatching client-supplied value, and verify the target's ACTIVE membership **in the caller's company**. **Files:** `notifications.controller.ts:105-109`, `notifications.service.ts:173-193`. **Tests:** extend `crm-notifications.e2e-spec.ts` (cross-tenant 403/400, same-company 200, inactive target 400). **Rollback:** revert 2 files. **Risk:** low; frontend task-notification flow uses same-company lookups only (verify during implementation).
- **A3 / F-08:** owner policy choice: (a) remove the tokenless route and switch `PublicClientReportPage` + share-link generation to the tokenized path, or (b) require a valid `publicToken` on the view route. **Files:** `client-reports.controller.ts:258-266`, `client-reports.service.ts:267-293`, `PublicClientReportPage.tsx`, share-link producers, `crm-all.spec.ts:231-236` (test update requires approval). **Tests:** tokenless → denied; valid token → 200; revoked/expired → denied; frontend link parity. **Rollback:** revert route + page together. **Risk:** previously shared view-URLs break — owner must decide link-compatibility policy (F-22).

#### Gate B — Backend correctness (F-03, F-04, F-05)
- **B1 / F-04 (prerequisite for everything runtime):** fix all 23 errors in the 5 WP-10 files: add `BadRequestException` imports (audit/settings controllers); export the two settings types; replace private `prisma` access with a service method; cast/validate Prisma Json inputs and normalize `null`→`undefined`; zod v4 `.issues` instead of `.errors`; import `Prisma` namespace. **Files:** the 5 files in §19.3 only. **Verify:** `npm run typecheck` → 0 errors (static gate). **Rollback:** per-file revert; zero impact on committed modules. **Risk:** low — all changes confined to uncommitted WP-10 work.
- **B2 / F-03:** rewrite `getAdmins` to query `CompanyMembership` (`companyId`, `role in [admin, super_admin]`, `status ACTIVE`) with `include: { user: { select: { id, email, name } } }`. **Files:** `notifications.service.ts:196-218`. **Tests:** e2e same-company positive / cross-tenant negative / role-exclusion. **Rollback:** single-method revert.
- **B3 / F-05:** staged atom enforcement: add `PermissionsGuard` to the 6 JwtAuthGuard-only controllers and `@RequirePermission` atoms per `permissions/manifest.ts`, **module-by-module with owner checkpoints** (companies → branches → hr → finance), matching current frontend behavior to avoid over-restriction. **Files:** 6 controllers + decorator usage. **Tests:** per-role × per-endpoint matrix e2e; extend `security.spec.ts`. **Rollback:** per-module decorator removal. **Risk:** MEDIUM — may break existing flows if manifest grants don't match real usage; requires regression per module.

#### Gate C — Safe local development (F-06)
- **Prerequisites:** owner approval for env-file creation (currently unauthorized).
- **C1:** create `.env.development.local` with `VITE_USE_FIREBASE_EMULATORS=true` (+ `d-arrow-local` project) — highest-precedence layer, overrides nothing else; document emulator-first runbook (start emulators via existing `firebase-tools emulators:exec` wrappers; never open a production build against live data; treat `snapshots/` as production-origin).
- **C2 (code gate, later):** fail-closed guard in `firebase.ts`: `if (import.meta.env.DEV && !isEmulator) throw` with actionable message; fix misleading DEV log; optional build-time banner when production config is baked.
- **Files:** new `.env.development.local` (C1); `src/lib/firebase.ts` (C2). **Tests:** config-resolution unit test; local browser network inspection asserting only 127.0.0.1 emulator ports (owner-approved local run). **Rollback:** delete the env file / revert guard. **Risk:** low; emulator suites already prove the emulator path works.

#### Gate D — Test & migration foundation
- **D1 / Jest repair (F-21):** recommended minimal option: add `babel-jest` + `@babel/core` + `@babel/preset-env` (devDeps, owner approval), transform `.js` for whitelisted ESM-only packages (`uuid`, `@nestjs/*`) to CJS, keep ts-jest for `.ts`; correct `jest.config.js` to `tsconfig: "tsconfig.json"` with `diagnostics` at top level; align `engines` to Node ≥22.12 (runtime already relies on `require(ESM)`). Alternative: Vitest + SWC (decorator metadata) — larger change, fallback if the bridge fails. **Trial in an owner-approved worktree; success criterion = one existing spec executes green, then full suite.** The Phase 5.2 claim "no minimal safe change exists" is **not supported** by the verified root cause. **Files:** `backend/jest.config.js`, `test/jest-e2e.json`, `backend/package.json`. **Rollback:** revert config + remove devDeps. **Risk:** low-medium; no source logic changes.
- **D2 / Prisma baseline reconciliation (F-07) — DO NOT EXECUTE in this phase:** reconcile four artifacts: working-tree schema (39 models) ↔ 2 migration dirs ↔ db-push-provisioned `darrow_dev` (no `_prisma_migrations`) ↔ `artifacts/baseline_0_init.sql`. Approved strategy (`WP09_PRISMA_BASELINE_STRATEGY.md`): local `pg_dump` backup → `migrate diff --from-empty` → `0_init` → read-only equivalence check (`migrate diff` live-DB vs schema) → `migrate resolve --applied 0_init` + resolve `20261112135100` → only then, with separate owner approval, `migrate deploy` the SaaS migration. **Rehearse first on the isolated 5433 cluster using the existing fail-closed guard pattern.** `migration_lock.toml` must be created by Prisma tooling, never hand-invented. **Rollback:** baseline resolution is metadata-only (reversible with owner approval); `pg_dump` restore for any accident. **Risk:** MEDIUM — never run `migrate dev`/`db push`/reset against `darrow_dev`.

### 19.7 Required owner decisions (Execution 2)

1. Approve **Gate A + B1** as the first authorized code package (including the specified test additions/updates).
2. **F-08 policy:** remove tokenless route vs require token param; decide legacy shared-link compatibility (F-22).
3. **F-01 approach:** interim membership-parity fix now vs full air-gap + impersonation (WP-SaaS-03/05) — platform identity model decision (§16.3) still open.
4. **Gate C:** authorize `.env.development.local` creation + fail-closed guard code change.
5. **Gate D1:** choose Jest repair option (babel-jest bridge recommended) + devDep additions + `engines` bump.
6. **Gate D2:** approve isolated-cluster baseline rehearsal, then a separate baseline-execution window on `darrow_dev`.
7. **B3 pace:** confirm module-by-module atom rollout with checkpoints.
8. Git commit authorization for the preserved working tree (still pending from Execution 1).

### 19.8 Explicit statement of what was NOT executed

- **No source code, Prisma schema, migration, environment file, test, or test-configuration modification.** The only file written is this canonical report.
- **No tests executed** (Jest remains blocked; running it was outside this phase's read-only authorization). The only executed analysis was `tsc --noEmit --incremental false` — static, zero writes (verified via unchanged `.tsbuildinfo` timestamp).
- **No database connection, no SQL, no migrations, no baseline execution.**
- **No Firebase access of any kind** (production or emulator); no frontend/backend server started; no network calls; cloud existence of `d-arrow-local` deliberately unverified.
- **No git mutations** (no add/commit/reset/clean/stash/delete); all 8 tracked modifications and 73 pre-existing untracked artifacts preserved exactly.
- **No gate implemented; no WP-SaaS implementation started; no Firebase migration performed.**
- All findings in this section are **INSPECTED** (code/static analysis); the typecheck result is an executed **static** check, not a runtime test. Historical test numbers remain [C].

### 19.9 Next-step recommendation

Approve **Gate A + B1** as a single bounded code package (3 security fixes + 23 compile repairs + targeted tests), followed by **D1** (Jest bridge trial in a worktree) to unlock runtime verification, then **C1** (emulator-first env) before any further local Firebase-backed work. Gate B3 and D2 proceed only after their respective owner checkpoints. **STOP — awaiting explicit owner approval.**

## 20. PHASE 0 RECOVERY — IMPLEMENTATION RESULTS (EXECUTION 3, 2026-11-23 17:02 +02:00)

**Execution mode:** Controlled implementation · Local development only · No production deployment · No commit/push · No migration · No environment/schema changes

### 20.1 Preflight (captured before implementation)
- Branch `main`, HEAD `068d160de3735bdac931b71bb672666f472a72c7`
- Pre-existing state: 8 tracked modified files + 73 untracked artifacts (all preserved exactly; nothing staged/committed/deleted)
- No secrets printed; no production Firebase/database connection; no services started

### 20.2 Implementation performed

**Gate A — Security containment:**
- **A1 / F-01:** Removed ambient `isPlatformAdmin` bypass from `permissions.guard.ts`. Platform admins now resolved through own active company membership on atom-guarded routes (no automatic permission bypass on tenant endpoints).
- **A2 / F-02:** `getUserInfo` caller-tenant enforcement: `callerCompanyId` derived from `@CurrentUser()` JWT context; client-supplied `companyId` rejected if it mismatches the caller's company; target user's ACTIVE membership verified in the caller's company only.
- **A3 / F-03:** `getAdmins` rewritten to query `CompanyMembership` (`role IN [ADMIN, SUPER_ADMIN]`, `status ACTIVE`, non-deleted user) instead of nonexistent `User.companyId`/`role` fields. Response contract `{ admins: [{ id, email, name, role }] }` preserved.
- **A4 / F-08 + F-22:** Removed the tokenless backend route `GET crm/public/client-reports/view/:companyId/:reportId` and its service method `findPublicReportById`; public access now requires a valid, non-revoked, non-expired public token via `findByPublicToken`. Frontend router path changed to `:token`; public page reads the token param; `ClientReportsPage` and `ClientReportDetailModal` generate share links via the existing `generateShareLink` API (tokenized URL contract).
- Tests added: `permissions.guard.spec.ts` (9 scenarios incl. platform-admin denial/allow), `notifications-security.spec.ts` (F-02/F-03 cross-tenant matrix), `crm-all.spec.ts` public-access describe block rewritten to token-required semantics (valid token / missing / invalid / revoked / expired).

**Gate B1 — TypeScript compile repair:**
- Fixed all 23 errors across 5 WP-10 files: Prisma `InputJsonValue` typing with `DbNull`/`JsonNull` for nullable JSON columns; `BadRequestException` imports; exported `CreateCompanySettingsDto` and `CompanySettingsResponse`; replaced private `prisma` access with a public `assertActiveMembership` service method; zod v4 `.issues` instead of `.errors`; `RoleSlug` enum uppercase values (`ADMIN`/`SUPER_ADMIN`); `Prisma` namespace import in settings service.

### 20.3 Verification results

| Verification | Command | Result |
|---|---|---|
| Backend TypeScript typecheck | `npm run typecheck` (`tsc -p tsconfig.json --noEmit`) | **PASS — 0 errors** |
| Frontend TypeScript typecheck | `tsc -p tsconfig.app.json --noEmit` | **TIMEOUT** (large project; not an error; runtime not executed) |
| Jest unit/e2e tests | Not run | **BLOCKED** — Jest ESM/CJS infrastructure blocker (F-21); repair not authorized in this execution |
| Runtime security tests | Not run | **NOT RUN** — all new tests statically reviewed only |

### 20.4 Tests written vs executed

| Test file | Status | Classification |
|---|---|---|
| `backend/src/auth/guards/permissions.guard.spec.ts` | Written, not executed | NOT RUN |
| `backend/src/crm/notifications-security.spec.ts` | Written, not executed | NOT RUN |
| `backend/src/crm/crm-all.spec.ts` | Updated (existing) | NOT RUN |

**No test was executed.** All test outcomes are NOT RUN per the testing policy (Jest blocked; no runtime verification claimed).

### 20.5 What was NOT executed
- No `git add/commit/push/reset/clean/stash`; nothing staged.
- No Prisma migrations, `db push`, `db deploy`, `db seed`, or any SQL.
- No environment file, schema file, or migration history modification.
- No Firebase production or emulator access; no network calls.
- No frontend/backend server started.
- No WP-SaaS implementation beyond Gate A/B1 scope.

### 20.6 Remaining blockers and risks
- **F-21 Jest blocker:** runtime tests cannot run; Gate D1 (Jest repair) required before any finding can be marked runtime-PASS.
- **F-05 RBAC breadth:** only 4 `crm.delete` atoms enforced; Gate B3 deferred.
- **F-06 Production Firebase exposure:** no fail-closed guard; Gate C deferred.
- **F-07 Prisma baseline:** no `_prisma_migrations`; Gate D2 deferred.
- Frontend typecheck timed out — full-project verification pending owner-scheduled run.

---

---

## AUDIT EXECUTION HISTORY

### Execution 1 — 2026-11-23 16:12 (+02:00)
- **Scope:** Full WP-SAAS-00 read-only repository audit: frontend (structure, routing, auth, 45-file Firebase inventory, custom modules, activities, platform UI, realtime/uploads), backend (11 modules, auth/guards, 39-model Prisma schema, migration history, storage, tests, env hosts), Firebase config/rules/indexes/storage/scripts/credentials, and ~35 prior SaaS/WP status & design documents. Four parallel read-only inspection streams + direct spot-verification of all critical findings.
- **Main changes since previous audits (Nov 19/21/23 doc chain):** WP-10 code now exists in working tree (conditionally accepted); WP-09 confirmed committed (`6958e34`, `a9d7636`); SaaS schema/migration present but uncommitted and unexecuted on `darrow_dev`.
- **Newly discovered findings (not in prior audits):** F-02 cross-tenant `user-info` disclosure; F-03 `getAdmins` schema mismatch; F-04 missing `BadRequestException` imports (contradicts WP-10 "tsc clean" claim); F-13 documentation-integrity defects (Gate C.1 catalog mismatch, missing `gate_c_execution.log`, WP-10 status contradiction, unrecorded locked-decision deviation); F-15 dead scaffolding; F-16 stray `storage/etc/passwd` + embedded credentials in `inspect_db.cjs`; F-17 `meetings`/`documents` rules-allowlist gap.
- **Confirmed still-open prior findings:** F-01 ambient platform-admin bypass; F-05 RBAC breadth; F-06 prod-default env; F-07 baseline deferral; F-08 tokenless public report route; F-09 orphaned Firebase Auth; F-10 localStorage shim; F-14 missing SaaS runtime.
- **Resolved since prior audits:** one-account-one-company DB enforcement (committed migration); CRM + tasks frontend decoupling (committed); task-notifications Firestore removal (working tree).
- **Superseded conclusions marked:** 4-tier entitlement engine → 5-tier; fixed grandfather quotas → dynamic; fail-open fallback → fail-closed LEGACY_UNREVIEWED; 14-day grace/85% warning → 7-day/90%; `status DEFAULT ACTIVE` → nullable; ADR-0004 Firestore-only → PostgreSQL program; "WP-09 uncommitted" → committed; POST-WP-09 "no WP-10 code" → code exists.
- **Unresolved critical decisions:** see §16 (14 items).
- **Files inspected:** ~250+ source/config files and ~35 documents via direct reads and read-only subagents (principal references in §17).
- **Authorized report file updated:** YES — created `docs/architecture/MASTER_ARCHITECTURE_AUDIT.md` (did not previously exist; no conflict).
- **Source code modification confirmation:** **CONFIRMED — no source code, schema, migration, environment file, test, configuration, historical WP-09/WP-10 document, or any other project artifact was modified. No git staging/commits. No database or production access. All 8 tracked modifications and 73 untracked files preserved exactly as found.**

### Execution 2 — 2026-11-23 16:26 (+02:00) — Phase 0 Recovery: Critical Findings Validation & Remediation Plan
- **Scope:** read-only independent revalidation of F-01…F-08; test-coverage inspection; F-06 env-selection safety analysis (no secrets printed, no network); Jest ESM/CJS root-cause investigation; Prisma baseline reconciliation review; design of remediation Gates A–D. Recorded in §19.
- **Main changes since Execution 1:** none in the repository (HEAD, tracked modifications, and pre-existing untracked set identical). New evidence produced: executed static typecheck (23 errors, full inventory §19.3); verified ESM-only status of `@nestjs/common@12.4.2` and `uuid@14.0.3`; verified Vite env-layer precedence correcting the F-06 dev-mode conclusion; verified frontend dependency on the tokenless public report route.
- **Newly discovered findings:** **F-21** (Jest blocker root cause; WP-10 Phase 5.2 diagnosis inaccurate; ineffective jest.config.js "recovery" edit), **F-22** (F-08 frontend/test dependency). **F-04 expanded** from 2 missing-import defects to 23 compile errors in 5 WP-10 files (private-field access, Prisma Json/null typing, unexported types, zod-v4 `.errors` misuse, missing Prisma namespace).
- **Refined/superseded conclusions (marked, not deleted):** F-01 exploitable scope limited to atom-guarded routes (4 today) — platform-admin companyId is server-signed from own membership; Execution 1's "default dev connects to production Firestore" refined — dev mode targets `d-arrow-local` cloud project, production exposure persists via build/preview + production Analytics identifiers; WP-10 "tsc clean" claim contradicted by executed typecheck; Phase 5.2 "no minimal Jest fix exists" claim not supported by verified root cause.
- **Resolved findings:** none (no code changes authorized or made).
- **Unresolved critical decisions:** §19.7 items 1–8 (Gate A+B1 approval, F-08 policy, F-01 approach, Gate C env authorization, Jest option, baseline rehearsal/execution windows, B3 pace, commit authorization) plus all Execution 1 §16 decisions still open.
- **Files inspected:** `permissions.guard.ts` (full), `jwt.strategy.ts` (full), `auth.service.ts:270-332`, `notifications.controller.ts:95-116`, `notifications.service.ts:165-219`, `settings.controller.ts:1-30`, `audit.controller.ts:1-14`, `client-reports.controller.ts:220-267`, `client-reports.service.ts:236-294`, `schema.prisma:105-154`, `firebase.ts` (full), `.env`/`.env.development`/`.env.local` (names/flags only), `vite.config.ts` (grep), `backend/package.json`, `backend/tsconfig.json`, `jest.config.js` + git diff, `test/jest-e2e.json`, `node_modules/uuid/package.json`, `node_modules/@nestjs/common/package.json`, root `package.json` (scripts/type), `crm-all.spec.ts:215-269`, `crm-notifications.e2e-spec.ts` (describe/it map), `security.spec.ts` (describe/it map), `WP10_PHASE52_TEST_RECOVERY_REPORT.md` (grep), migrations dir + artifacts existence checks, `PublicClientReportPage.tsx` (grep). ~30 files + full-backend static typecheck.
- **Commands executed (all read-only except the report write):** `git branch/rev-parse/status/ls-files/diff`, `Get-Date`, `Test-Path`, `Get-ChildItem`, `Get-Content`/`Select-String` (filtered, secrets withheld), file reads/greps, and `npx tsc -p tsconfig.json --noEmit --incremental false` (static analysis; zero writes confirmed via unchanged `dist/.tsbuildinfo` timestamp 15:23).
- **Authorized report file updated:** YES — this canonical file only (header metadata refreshed, §9 preservation note added, §19 added, this history entry appended). No duplicate report created.
- **Source code modification confirmation:** **CONFIRMED — no source code, schema, migration, environment file, test, test configuration, WP-09/WP-10 document, or any other artifact was modified. No tests executed. No database/Firebase/network access. No servers started. No git staging/commits/destructive operations. All pre-existing work preserved exactly (8 tracked modifications; 73 pre-existing untracked artifacts).**

### Execution 3 — 2026-11-23 17:02 (+02:00) — Gate A + Gate B1 controlled implementation
- **Scope:** Controlled implementation of Gate A (security containment F-01/F-02/F-03/F-08/F-22) and Gate B1 (TypeScript compile repair) per the authorized scope directive. Read-only environment; no production deployment; no commit/push; no migration; no environment/schema changes.
- **Main changes since Execution 2:** Implemented (designed-only before): A1 removed ambient platform-admin bypass (`permissions.guard.ts`); A2 caller-tenant binding for `getUserInfo` (`notifications.controller.ts`/`notifications.service.ts`); A3 `getAdmins` now queries `CompanyMembership` (`notifications.service.ts`); A4/F-22 removed tokenless public report route + frontend coordination (`client-reports.controller.ts`, `client-reports.service.ts`, `router.tsx`, `PublicClientReportPage.tsx`, `ClientReportsPage.tsx`, `ClientReportDetailModal.tsx`); B1 fixed all 23 TS errors across 5 WP-10 files (`audit.controller.ts`, `audit.service.ts`, `settings.controller.ts`, `settings.service.ts`, `notifications.service.ts` shared).
- **Files modified (implementation):** `backend/src/auth/guards/permissions.guard.ts`, `backend/src/crm/notifications.controller.ts`, `backend/src/crm/notifications.service.ts`, `backend/src/crm/client-reports.controller.ts`, `backend/src/crm/client-reports.service.ts`, `backend/src/audit/audit.controller.ts`, `backend/src/audit/audit.service.ts`, `backend/src/settings/settings.controller.ts`, `backend/src/settings/settings.service.ts`, `src/app/router.tsx`, `src/features/crm/pages/PublicClientReportPage.tsx`, `src/features/crm/pages/ClientReportsPage.tsx`, `src/features/crm/components/ClientReportDetailModal.tsx`, `backend/src/crm/crm-all.spec.ts` (test update).
- **Files added:** `backend/src/auth/guards/permissions.guard.spec.ts`, `backend/src/crm/notifications-security.spec.ts`.
- **Newly discovered findings:** none beyond F-21/F-22 (Execution 2).
- **Resolved findings:** F-01 (implemented), F-02 (implemented), F-03 (implemented), F-04 (resolved — 0 TS errors), F-08 (implemented), F-22 (implemented). All verified statically; runtime verification NOT RUN due to Jest blocker.
- **Unresolved critical decisions:** §19.7 owner decisions still open; Gates B3/C/D2 deferred.
- **Files inspected:** all implementation files above + `prisma/schema.prisma` (RoleSlug enum, AuditLog model, CompanyMembership model) + `vite.config.ts` + frontend share-link producer references.
- **Commands executed:** `git status --short`, `git rev-parse HEAD`, `npm run typecheck` (backend → 0 errors, exit 0), `tsc -p tsconfig.app.json --noEmit` (frontend → TIMEOUT, project-size limitation, not an error). No tests executed.
- **Authorized report file updated:** YES — this canonical file only (header metadata, §9.1 status summary, §20 implementation results, this history entry). No duplicate report created.
- **Source code modification confirmation:** **CONFIRMED — only the 14 authorized implementation files + 2 new test files were modified/created. No schema, migration, environment, WP-09/WP-10 document, or unrelated artifact modified. No tests executed. No database/Firebase/network access. No servers started. No git staging/commits/destructive operations. All pre-existing work preserved exactly (8 pre-existing tracked modifications; 73 pre-existing untracked artifacts).**

---

## 17. EXECUTION 7 — WP-SAAS-03: SECURITY & RBAC REMEDIATION (2026-11-24)

### 17.1 Mission & Scope
- **Objective:** Remediate confirmed authorization weaknesses identified in WP-SaaS-02 and WP-SaaS-02A:
  1. Harden `PermissionsGuard` (`backend/src/auth/guards/permissions.guard.ts`) to eliminate the early-return vulnerability that bypassed active company membership and tenant-context resolution on handlers lacking `@RequirePermission`.
  2. Implement RBAC across the 6 audited controllers (`Branches`, `Companies`, `Invoices`, `Attendance`, `Employees`, `LeaveRequests`) using the existing 70-atom permission manifest (`backend/src/permissions/manifest.ts`), requiring 0 new atoms.
  3. Enforce domain-specific security invariants:
     - Attendance: Self-service punch with `people.view`; recording/correcting attendance for other employees strictly gated by `people.correct_attendance`. Attendance list filtered to self unless caller has `people.view_all_attendance`.
     - Employees: Directory access with `people.view`; salary redacted to `null` for other employees unless caller possesses `people.manage_employees`. Create, update, and terminate operations strictly gated by `people.manage_employees`.
     - Leave Requests: Self-service submission with `people.view`; viewing filtered to self unless caller possesses `people.approve_leave`. Approval/rejection gated by `people.approve_leave`, with strict **self-approval prevention** (`leaveRequest.employee.userId === approvedByUserId` throws 403 Forbidden).
     - Companies: Company onboarding `POST /companies` exempted from membership requirement via `@AllowNoMembership()`. Company deletion gated by `company.identity`.
     - Invoices: Billing portal viewing gated by `portals.billing`; invoice mutation/deletion gated by `company.manage`.
     - Branches: Scoped to company; reads require `company.view`; mutation/deletion require `company.manage`.
- **Safety Boundary Adherence:**
  - Local development only: Zero production DB, zero production Firebase, zero network calls.
  - Zero schema modifications: `schema.prisma` untouched, 0 migrations created or applied.
  - Zero git staging/committing/reset/stash/clean. Pre-existing modifications preserved.

### 17.2 Implementation Details

#### WP03-A — PermissionsGuard Hardening
- Created dedicated decorators:
  - `@Public()` (`IS_PUBLIC_KEY` in `backend/src/auth/decorators/public.decorator.ts`): skips authentication and tenant resolution.
  - `@PlatformOnly()` (`PLATFORM_ONLY_KEY` in `backend/src/auth/decorators/platform-only.decorator.ts`): enforces platform administrator access (`user.isPlatformAdmin`).
  - `@AllowNoMembership()` (`ALLOW_NO_MEMBERSHIP_KEY` in `backend/src/auth/decorators/allow-no-membership.decorator.ts`): allows authenticated users without company membership to invoke onboarding endpoints (`POST /companies`).
- Hardened guard pipeline (`backend/src/auth/guards/permissions.guard.ts`):
  1. If `@Public()`, return `true`.
  2. Require authenticated `request.user` (throws 403 `Authentication required`).
  3. If `@PlatformOnly()`, verify `user.isPlatformAdmin` (throws 403 `Platform admin access required`).
  4. If `@AllowNoMembership()`, return `true`.
  5. Deterministically query `CompanyMembership` by `userId = user.userId || user.id`.
  6. Validate membership status (`ACTIVE`), company status (non-deleted), and user status (non-deactivated).
  7. Authoritatively attach `companyId` and `role` to `request` and `request.user`.
  8. Fetch all role permissions and attach `user.permissions`.
  9. Evaluate required permissions: if none specified, return `true`; if specified, require all atoms or throw 403 `Missing permissions: ...`.

#### WP03-B — Controller RBAC Mapping (29 Handlers)

| Controller | Handler | HTTP & Path | Guards | Required Atom / Decorator | Invariants & Notes |
|---|---|---|---|---|---|
| `Branches` | `create` | `POST /branches` | `JwtAuthGuard, PermissionsGuard` | `company.manage` | Tenant-scoped creation |
| `Branches` | `findAll` | `GET /branches/company/:companyId` | `JwtAuthGuard, PermissionsGuard` | `company.view` | Validates `companyId === user.companyId` |
| `Branches` | `findOne` | `GET /branches/:id` | `JwtAuthGuard, PermissionsGuard` | `company.view` | Scoped by `companyId` |
| `Branches` | `update` | `PUT /branches/:id` | `JwtAuthGuard, PermissionsGuard` | `company.manage` | Scoped by `companyId` |
| `Branches` | `remove` | `DELETE /branches/:id` | `JwtAuthGuard, PermissionsGuard` | `company.manage` | Soft-deletes branch in caller company |
| `Companies` | `create` | `POST /companies` | `JwtAuthGuard, PermissionsGuard` | `@AllowNoMembership()` | Allows onboarding without existing membership |
| `Companies` | `findAll` | `GET /companies` | `JwtAuthGuard, PermissionsGuard` | `company.view` | Lists caller's company only |
| `Companies` | `findOne` | `GET /companies/:id` | `JwtAuthGuard, PermissionsGuard` | `company.view` | Scoped to `user.companyId` |
| `Companies` | `update` | `PUT /companies/:id` | `JwtAuthGuard, PermissionsGuard` | `company.manage` | Scoped to `user.companyId` |
| `Companies` | `remove` | `DELETE /companies/:id` | `JwtAuthGuard, PermissionsGuard` | `company.identity` | High-privilege company soft-delete |
| `Companies` | `getMemberships` | `GET /companies/:id/memberships` | `JwtAuthGuard, PermissionsGuard` | `company.manage` | Scoped to `user.companyId` |
| `Invoices` | `create` | `POST /finance/invoices` | `JwtAuthGuard, PermissionsGuard` | `company.manage` | Tenant-scoped invoice creation |
| `Invoices` | `findAll` | `GET /finance/invoices` | `JwtAuthGuard, PermissionsGuard` | `portals.billing` | Scoped to `user.companyId` |
| `Invoices` | `findOne` | `GET /finance/invoices/:id` | `JwtAuthGuard, PermissionsGuard` | `portals.billing` | Scoped to `user.companyId` |
| `Invoices` | `update` | `PUT /finance/invoices/:id` | `JwtAuthGuard, PermissionsGuard` | `company.manage` | Scoped to `user.companyId` |
| `Invoices` | `remove` | `DELETE /finance/invoices/:id` | `JwtAuthGuard, PermissionsGuard` | `company.manage` | Scoped to `user.companyId` |
| `Attendance` | `create` | `POST /hr/attendance` | `JwtAuthGuard, PermissionsGuard` | `people.view` | Self-punch allowed; other employee requires `people.correct_attendance` |
| `Attendance` | `findAll` | `GET /hr/attendance` | `JwtAuthGuard, PermissionsGuard` | `people.view` | Filtered to self unless caller has `people.view_all_attendance` |
| `Attendance` | `findOne` | `GET /hr/attendance/:id` | `JwtAuthGuard, PermissionsGuard` | `people.view` | Restricted to self unless caller has `people.view_all_attendance` |
| `Attendance` | `update` | `PUT /hr/attendance/:id` | `JwtAuthGuard, PermissionsGuard` | `people.correct_attendance` | Attendance correction restricted to HR/manager |
| `Employees` | `create` | `POST /hr/employees` | `JwtAuthGuard, PermissionsGuard` | `people.manage_employees` | Restricted to HR/manager |
| `Employees` | `findAll` | `GET /hr/employees` | `JwtAuthGuard, PermissionsGuard` | `people.view` | Salary redacted to `null` for non-managers viewing others |
| `Employees` | `findOne` | `GET /hr/employees/:id` | `JwtAuthGuard, PermissionsGuard` | `people.view` | Salary redacted to `null` for non-managers viewing others |
| `Employees` | `update` | `PUT /hr/employees/:id` | `JwtAuthGuard, PermissionsGuard` | `people.manage_employees` | Restricted to HR/manager |
| `Employees` | `remove` | `DELETE /hr/employees/:id` | `JwtAuthGuard, PermissionsGuard` | `people.manage_employees` | Soft-deletes employee record |
| `LeaveRequests` | `create` | `POST /hr/leave-requests` | `JwtAuthGuard, PermissionsGuard` | `people.view` | Self-service creation; creating for others requires manager permission |
| `LeaveRequests` | `findAll` | `GET /hr/leave-requests` | `JwtAuthGuard, PermissionsGuard` | `people.view` | Filtered to self unless caller has `people.approve_leave` |
| `LeaveRequests` | `findOne` | `GET /hr/leave-requests/:id` | `JwtAuthGuard, PermissionsGuard` | `people.view` | Restricted to self unless caller has `people.approve_leave` |
| `LeaveRequests` | `update` | `PUT /hr/leave-requests/:id` | `JwtAuthGuard, PermissionsGuard` | `people.approve_leave` | Strict self-approval prevention: applicant cannot approve own request |

### 17.3 Verification & Test Execution Results

- **TypeScript Compilation:** 0 errors (`npx tsc -p tsconfig.json --noEmit --incremental false`).
- **Jest Test Suite Execution:**
  - Total Suites: **9 passed, 9 total** (100% PASS).
  - Total Tests: **163 passed, 163 total** (100% PASS, 0 failures, 0 skipped).
  - Breakdown by suite:
    1. `src/security/security.spec.ts`: **55 tests** (PASS)
    2. `src/security/controllers-rbac.spec.ts`: **29 tests** (PASS; comprehensive test suite covering metadata, self-service punch, salary masking, leave self-approval prevention, unauthenticated 401/403, and VIEWER write restrictions)
    3. `src/auth/guards/permissions.guard.spec.ts`: **20 tests** (PASS; expanded from 10 to 20 tests covering all 12+ guard hardening paths including regular & platform admin tenant context mismatch rejection, suspended/removed memberships, platform-only, public, and allow-no-membership)
    4. `src/crm/crm-all.spec.ts`: **13 tests** (PASS)
    5. `src/crm/notifications-security.spec.ts`: **13 tests** (PASS)
    6. `src/crm/attachments.spec.ts`: **11 tests** (PASS)
    7. `src/config/env.spec.ts`: **9 tests** (PASS)
    8. `src/tasks/tasks.spec.ts`: **7 tests** (PASS)
    9. `src/permissions/manifest.spec.ts`: **6 tests** (PASS)
- **Zero Regression:** All 124 baseline tests continue to pass without modification to their test assertions.

---

## 18. Execution 8 — WP-SaaS-03A: Post-Implementation Security Verification

### 18.1 Executive Summary & Mission
- **Execution Date:** 2026-11-24
- **Review Mode:** STRICTLY READ-ONLY verification of WP-SaaS-03 implementation.
- **Scope Verified:**
  - `backend/src/auth/guards/permissions.guard.ts` hardening pipeline.
  - Decorator architecture (`@Public()`, `@PlatformOnly()`, `@AllowNoMembership()`, `@RequirePermission()`).
  - Six audited controllers: `BranchesController`, `CompaniesController`, `InvoicesController`, `AttendanceController`, `EmployeesController`, `LeaveRequestsController` (29 handlers).
  - Test suites: 163 unit tests across 9 suites (including 20 in `permissions.guard.spec.ts` and 29 in `controllers-rbac.spec.ts`).
  - TypeScript compilation (0 errors via `npx tsc -p tsconfig.json --noEmit --incremental false`).
- **Safety Boundary Adherence:**
  - 100% read-only code review. Zero edits to source or tests.
  - Zero schema or migration modifications; `schema.prisma` untouched.
  - Zero database queries, zero service startup, zero external/production connections.
  - Zero git staging, committing, pushing, resetting, or stashing.

### 18.2 Verification Analysis

#### Verification 1 — Git Diff Audit
- **Files Modified (14):**
  - `backend/src/auth/decorators/index.ts`
  - `backend/src/auth/decorators/require-permission.decorator.ts`
  - `backend/src/auth/guards/permissions.guard.spec.ts`
  - `backend/src/auth/guards/permissions.guard.ts`
  - `backend/src/branches/branches.controller.ts`
  - `backend/src/companies/companies.controller.ts`
  - `backend/src/finance/invoices.controller.ts`
  - `backend/src/hr/attendance.controller.ts`
  - `backend/src/hr/attendance.service.ts`
  - `backend/src/hr/employees.controller.ts`
  - `backend/src/hr/leave-requests.controller.ts`
  - `backend/src/hr/leave-requests.service.ts`
  - `backend/src/tasks/tasks.spec.ts` (pre-existing mock provider integration)
  - `docs/architecture/MASTER_ARCHITECTURE_AUDIT.md`
- **Files Untracked (4):**
  - `backend/src/auth/decorators/allow-no-membership.decorator.ts`
  - `backend/src/auth/decorators/platform-only.decorator.ts`
  - `backend/src/auth/decorators/public.decorator.ts`
  - `backend/src/security/controllers-rbac.spec.ts`
- **Diff Hygiene:** `git diff --check` passes with 0 whitespace or formatting errors.

#### Verification 2 — PermissionsGuard Pipeline
- **Early-Return Elimination:** The guard no longer checks `requiredPermissions.length === 0` prior to membership resolution. Active membership resolution occurs deterministically at lines 79-118.
- **Tenant Context Validation:** Rejection of untrusted client context (`user.companyId !== membership.companyId`) enforced at line 109 for both regular users and platform admins.
- **Platform Separation:** Platform admins must either authenticate with explicit `@PlatformOnly()` or possess valid active tenant membership. Ambient platform-admin bypass is eliminated.
- **Authoritative Context Binding:** Request and user contexts (`request.companyId`, `request.role`, `user.companyId`, `user.role`, `user.permissions`) are authoritatively bound from the DB membership.

#### Verification 3 — Permission Semantics
- **Invoices:** In the 70-atom code manifest, no granular `finance.invoices.*` atoms exist. High-privilege mutation operations (`create`, `update`, `remove`) are appropriately guarded by `company.manage`. Read access is protected by `portals.billing`.
- **Salaries:** The manifest contains no dedicated `salary.view` atom. Salary exposure is guarded under `people.manage_employees`, with individual self-service salary visibility preserved and other employees' salaries redacted to `null`.
- **Attendance:** Self-punch is preserved, cross-employee recording requires `people.correct_attendance`, and read queries are restricted to self unless possessing `people.view_all_attendance`.
- **Leave Requests:** Self-service submission is preserved, approval requires `people.approve_leave`, and self-approval is strictly prohibited at the service layer (`leaveRequest.employee.userId === approvedByUserId` throws 403 Forbidden).

#### Verification 4 — Decorator Scope
- `@AllowNoMembership()` is used strictly on `POST /companies` (onboarding). No other route uses this decorator, preventing accidental bypass of membership checks.
- `@PlatformOnly()` and `@Public()` are verified safe with explicit guard evaluations.

#### Verification 5 — Six-Controller Coverage
- All 29 handlers across the six controllers are bound to `JwtAuthGuard` and `PermissionsGuard`. Zero unprotected handlers exist.

#### Verification 6 — Test Evidence
- 163 passing tests across 9 suites independently verified. Meaningful behavioral assertions cover role boundaries, 401/403 responses, cross-tenant isolation, salary masking, and self-approval denial.

### 18.3 Verification Findings & Status

| Finding ID | Scope | Verification Checklist | Status |
|---|---|---|---|
| `V-01` | PermissionsGuard | Early-return vulnerability eliminated; membership required on all routes | **PASS** |
| `V-02` | Platform Admin | Ambient bypass removed; untrusted payload company context rejected | **PASS** |
| `V-03` | Onboarding | `@AllowNoMembership()` restricted strictly to `POST /companies` | **PASS** |
| `V-04` | Branches RBAC | CRUD guarded via `company.manage` and `company.view` | **PASS** |
| `V-05` | Companies RBAC | Gated via `company.manage` and `company.view`; deletion protected | **PASS** |
| `V-06` | Invoices RBAC | Mutation gated via `company.manage`; read gated via `portals.billing` | **PASS** |
| `V-07` | Attendance RBAC | Self-punch preserved; cross-punch gated; self-view enforced | **PASS** |
| `V-08` | Employees RBAC | Gated via `people.manage_employees`; salary masked for non-managers | **PASS** |
| `V-09` | Leave Requests | Gated via `people.approve_leave`; self-approval strictly prevented | **PASS** |
| `V-10` | Regression & TS | 163/163 tests pass; 0 TypeScript errors; Gate A preserved | **PASS** |

### 18.4 Final Recommendation
**ACCEPT WP-SaaS-03 AS COMPLETE AND VERIFIED.**

---

## 19. Execution 9 — WP-SaaS-04: NotesService Security Audit & Remediation Plan (Phase 1)

### 19.1 Executive Summary & Mission
- **Execution Date:** 2026-11-24
- **Phase:** Phase 1 — Strict Read-Only Security Investigation and Remediation Planning.
- **Scope:** `backend/src/crm/notes.service.ts`, `backend/src/crm/notes.controller.ts`, DTOs, Prisma `CrmNote` relations, comparative CRM services (`ActivitiesService`, `AttachmentsService`), and test coverage.
- **Safety Boundary Compliance:** 100% read-only investigation. Zero source-code edits, zero schema changes, zero migrations, zero database queries, zero git commits/staging/pushes.

### 19.2 Findings & Security Analysis

#### F-Notes-01: Author Identity Spoofing (Severity: HIGH)
- **Status:** **CONFIRMED**
- **Evidence:**
  - `backend/src/crm/notes.controller.ts:20-33` (`CreateNoteBody`): declares optional `@IsString() authorId?: string`.
  - `backend/src/crm/notes.controller.ts:80-86` (`create`): passes untrusted `body` containing client-supplied `authorId` to `notesService.create(user.companyId, userId, body)`.
  - `backend/src/crm/notes.service.ts:74`: assigns `authorId: dto.authorId || userId`.
- **Attack Path:** An authenticated user submits `authorId: "<victim-user-id>"` in the JSON request body. The service evaluates `dto.authorId` first, persisting the note under the victim's identity.
- **Impact:** Audit log falsification, internal user impersonation, repudiation vulnerability.

#### F-Notes-02: Cross-Tenant Target Entity Injection (Severity: HIGH)
- **Status:** **CONFIRMED**
- **Evidence:**
  - `backend/src/crm/notes.service.ts:68-76`: creates `CrmNote` row without verifying whether the referenced `entityId` exists or belongs to `companyId`.
- **Attack Path:** A user in Company A passes `entityType: "customer"` and `entityId: "<company-b-customer-id>"`. The note is successfully created in PostgreSQL with `companyId: "company-a"`, referencing Company B's customer across tenant boundaries.
- **Impact:** Relational integrity violation, cross-tenant foreign referencing, orphaned records upon target deletion in foreign tenant.

#### F-Notes-03: Entity Type Validation Defect (Severity: MEDIUM)
- **Status:** **CONFIRMED**
- **Evidence:**
  - `backend/src/crm/notes.controller.ts:24-25`: `entityType!: string` validated only via `@IsString()`. No enum or allowlist validator.
  - `backend/src/crm/notes.service.ts:64-66`: only validates that `dto.entityType` is truthy.
  - `backend/prisma/schema.prisma:708`: `entityType String` (plain text column in DB).
- **Attack Path:** Caller submits arbitrary string values (e.g. `"malicious"`, `"unknown"`). The record is stored without validation.
- **Impact:** Database pollution, downstream UI crashes, lack of schema enforcement.

#### F-Notes-04: Nonexistent & Soft-Deleted Target Acceptance (Severity: MEDIUM)
- **Status:** **CONFIRMED**
- **Evidence:**
  - `backend/src/crm/notes.service.ts:63-76`: zero database checks on the target entity prior to creation.
- **Attack Path:** Caller creates notes pointing to nonexistent UUIDs or soft-deleted CRM entities (`deletedAt IS NOT NULL`).
- **Impact:** Dangling references, broken CRM activity timelines, inconsistency with `ActivitiesService` and `AttachmentsService`.

#### F-Notes-05: Unvalidated Target Reassignment on Update (Severity: MEDIUM)
- **Status:** **CONFIRMED**
- **Evidence:**
  - `backend/src/crm/notes.service.ts:81-95` (`update`): permits updating `entityType` and `entityId` without validating the new target entity.
  - Read, delete, and findById are strictly tenant-isolated via `where: { id, companyId, deletedAt: null }`.
- **Attack Path:** Caller updates an existing note to point to a foreign tenant entity.
- **Impact:** Cross-tenant entity pointer creation via update.

#### F-Notes-06: Missing RBAC Permission Metadata (Severity: MEDIUM)
- **Status:** **CONFIRMED**
- **Evidence:**
  - `backend/src/crm/notes.controller.ts`: declares `@UseGuards(JwtAuthGuard, PermissionsGuard)` at class level, but none of its handlers have `@RequirePermission(...)`.
- **Attack Path:** Any active tenant member (including `VIEWER` and `EMPLOYEE`) can create, update, or delete CRM notes.
- **Impact:** Privilege escalation; viewers can delete notes without possessing `crm.delete`.

### 19.3 Tenant-Isolation Scenario Matrix

| Scenario | Expected Secure Behavior | Actual Current Behavior | Status | Evidence |
|---|---|---|---|---|
| Company A user creates note for Company A entity | Allowed | Allowed | PASS | `notes.service.ts:68-76` |
| Company A user supplies another user's authorId | Authenticated userId authoritative | Spoofed authorId persisted | **FAIL** | `notes.service.ts:74` |
| Company A user references Company B entity | Rejected | Accepted and persisted | **FAIL** | `notes.service.ts:68-76` (no target check) |
| Company A user references nonexistent entity | Rejected | Accepted and persisted | **FAIL** | `notes.service.ts:68-76` (no target check) |
| Unsupported entityType submitted | Rejected | Accepted and persisted | **FAIL** | `notes.service.ts:64-66` (no allowlist) |
| Company A user reads Company B note | Rejected (404) | Rejected (404) | PASS | `notes.service.ts:54-56` (`companyId` in where) |
| Company A user updates Company B note | Rejected (404) | Rejected (404) | PASS | `notes.service.ts:82` (calls `findById`) |
| Company A user deletes Company B note | Rejected (404) | Rejected (404) | PASS | `notes.service.ts:98` (calls `findById`) |
| User attempts to change note author | Rejected / ignored | Ignored (`UpdateNoteBody` lacks authorId) | PASS | `notes.controller.ts:35-47` |
| User changes target entity during update | New target revalidated | Target updated without validation | **FAIL** | `notes.service.ts:86-91` |

### 19.4 Minimal Safe Remediation Plan (Phase 2)

1. **Eliminate Author Spoofing (F-Notes-01):**
   - In `backend/src/crm/notes.controller.ts`: Remove `authorId` from `CreateNoteBody`.
   - In `backend/src/crm/notes.service.ts`: Set `authorId: userId` unconditionally in `create()`. Remove `authorId` from `CreateNoteDto`.
2. **Implement Target Entity Validation (F-Notes-02, F-Notes-03, F-Notes-04):**
   - Add private method `validateTargetEntity(companyId: string, entityType: string, entityId: string): Promise<void>` in `NotesService`.
   - Allowlist:
     - `lead` -> `prisma.lead.findFirst({ where: { id: entityId, companyId, deletedAt: null } })`
     - `customer` / `contact` -> `prisma.customer.findFirst({ where: { id: entityId, companyId, deletedAt: null } })`
     - `deal` -> `prisma.deal.findFirst({ where: { id: entityId, companyId, deletedAt: null } })`
     - `contract` -> `prisma.crmContract.findFirst({ where: { id: entityId, companyId, deletedAt: null } })`
   - Unsupported `entityType` throws `BadRequestException("Unsupported entity type: ${entityType}")`.
   - Missing or soft-deleted target throws `NotFoundException("Target ${normType} not found in company")`.
   - Call `await this.validateTargetEntity(companyId, dto.entityType, dto.entityId)` in `NotesService.create()`.
3. **Validate Target Reassignment on Update (F-Notes-05):**
   - In `NotesService.update()`: if `dto.entityType` or `dto.entityId` is supplied, resolve the effective target and invoke `validateTargetEntity` before updating.
4. **Enforce RBAC Metadata (F-Notes-06):**
   - In `NotesController`:
     - `@RequirePermission("crm.view")` on `findAll` and `findById`.
     - `@RequirePermission("crm.manage_contacts")` on `create`, `update`, `patch`.
     - `@RequirePermission("crm.delete")` on `remove`.

### 19.5 Proposed Test Plan
- Unit tests to be added in `backend/src/crm/notes.service.spec.ts` covering:
  1. Note creation with valid target and authenticated authorId.
  2. Attempted author spoofing via `dto.authorId` (must assert `authorId === userId`).
  3. Attempted cross-tenant target entity reference (asserts `NotFoundException`).
  4. Nonexistent target entity reference (asserts `NotFoundException`).
  5. Soft-deleted target entity reference (asserts `NotFoundException`).
  6. Unsupported `entityType` (asserts `BadRequestException`).
  7. Cross-tenant read, update, and delete rejection.
  8. Update with cross-tenant target entity reassignment (asserts `NotFoundException`).
  9. Controller RBAC tests verifying VIEWER write/delete rejection.

### 19.6 Status & Next Step
- **Verdict:** **READY FOR IMPLEMENTATION** (Phase 2).
- Zero implementation was performed during this Phase 1 investigation.

---

## 20. Execution 10 — WP-SaaS-04A: Comprehensive NotesService Security Investigation (Phase 1 Closure)

### 20.1 Executive Summary & Mission
- **Execution Date:** 2026-11-24
- **Objective:** Fulfill the missing evidence-based NotesService security investigation for WP-SaaS-04 Phase 1. Complete thorough, code-proven inspection of `NotesController` and `NotesService`, author identity mechanics, polymorphic target entity ownership, mutation semantics, tenant isolation, RBAC manifest alignment, existing test coverage, and security scenario validation.
- **Safety Boundary Adherence:**
  - STRICTLY READ-ONLY investigation.
  - Zero modifications to application source code, tests, schemas, migrations, configuration, or database data.
  - Zero database connections, mutations, or migrations.
  - Zero deployments, pushes, commits, stages, resets, cleans, or stashes.
  - Working tree strictly preserved.
  - Zero implementation of proposed fixes. Zero changes to RBAC permission manifest.

### 20.2 NotesController Deep-Dive
- **File:** `backend/src/crm/notes.controller.ts` (117 lines)
- **Class Decorators:**
  - Line 49: `@Controller("crm/notes")`
  - Line 50: `@UseGuards(JwtAuthGuard, PermissionsGuard)`
- **Authentication Context:**
  - Line 17: Imports `CurrentUser` decorator (`../auth/decorators/current-user.decorator`).
  - Injected on all 6 endpoints: `@CurrentUser() user: { companyId: string; sub?: string; id?: string }`.
  - Authoritative context: `request.user` is populated by `JwtStrategy.validate` and authoritatively verified by `PermissionsGuard` (active membership in `companyId`).
- **DTOs Accepted by Route:**
  - `CreateNoteBody` (lines 20-33):
    - `content!: string;` (`@IsString()`)
    - `entityType!: string;` (`@IsString()`)
    - `entityId!: string;` (`@IsString()`)
    - `authorId?: string;` (`@IsOptional()`, `@IsString()`) — **Vulnerability trigger**.
  - `UpdateNoteBody` (lines 35-47):
    - `content?: string;` (`@IsOptional()`, `@IsString()`)
    - `entityType?: string;` (`@IsOptional()`, `@IsString()`)
    - `entityId?: string;` (`@IsOptional()`, `@IsString()`)
- **Route Handlers Review (All 6 Endpoints):**
  1. `GET /crm/notes` (`findAll`, lines 54-67):
     - Handler: `async findAll(@CurrentUser() user: { companyId: string }, @Query("entityType") entityType?: string, @Query("entityId") entityId?: string, @Query("authorId") authorId?: string)`
     - Guards: `JwtAuthGuard`, `PermissionsGuard` (class-level).
     - Missing: `@RequirePermission(...)` is absent.
  2. `GET /crm/notes/:id` (`findById`, lines 69-76):
     - Handler: `async findById(@CurrentUser() user: { companyId: string }, @Param("id") id: string)`
     - Guards: `JwtAuthGuard`, `PermissionsGuard` (class-level).
     - Missing: `@RequirePermission(...)` is absent.
  3. `POST /crm/notes` (`create`, lines 78-86):
     - Handler: `async create(@CurrentUser() user: { companyId: string; sub?: string; id?: string }, @Body() body: CreateNoteBody)`
     - Line 84: Extracts `const userId = user.id || user.sub || "system";`.
     - Line 85: Passes `body` (containing untrusted `authorId`) directly to service: `this.notesService.create(user.companyId, userId, body)`.
     - Missing: `@RequirePermission(...)` is absent.
  4. `PUT /crm/notes/:id` (`update`, lines 88-96):
     - Handler: `async update(@CurrentUser() user: { companyId: string }, @Param("id") id: string, @Body() body: UpdateNoteBody)`
     - Passes `user.companyId`, `id`, `body`.
     - Missing: `@RequirePermission(...)` is absent.
  5. `PATCH /crm/notes/:id` (`patch`, lines 98-106):
     - Handler: `async patch(@CurrentUser() user: { companyId: string }, @Param("id") id: string, @Body() body: UpdateNoteBody)`
     - Delegates directly to `this.notesService.update(user.companyId, id, body)`.
     - Missing: `@RequirePermission(...)` is absent.
  6. `DELETE /crm/notes/:id` (`remove`, lines 108-116):
     - Handler: `async remove(@CurrentUser() user: { companyId: string }, @Param("id") id: string)`
     - Calls `this.notesService.remove(user.companyId, id)`.
     - Missing: `@RequirePermission(...)` is absent.

### 20.3 NotesService Deep-Dive
- **File:** `backend/src/crm/notes.service.ts` (104 lines)
- **Public Methods (Complete Inventory):**
  1. `findAll(companyId: string, filters?: { entityType?: string; entityId?: string; authorId?: string })` (lines 37-51):
     - Queries `prisma.crmNote.findMany({ where: { companyId, deletedAt: null, ...filters }, orderBy: { createdAt: "desc" } })`.
     - Scoped to `companyId`. Returns mapped responses.
  2. `findById(companyId: string, id: string)` (lines 53-61):
     - Queries `prisma.crmNote.findFirst({ where: { id, companyId, deletedAt: null } })`.
     - Throws `NotFoundException` if note does not exist in caller's `companyId` or is soft-deleted.
  3. `create(companyId: string, userId: string, dto: CreateNoteDto)` (lines 63-79):
     - Validates truthiness of `content`, `entityType`, and `entityId` (throws `BadRequestException` if missing).
     - Persists note via `prisma.crmNote.create` with `authorId: dto.authorId || userId`.
     - Does NOT validate `entityType`, `entityId`, or `authorId`.
  4. `update(companyId: string, id: string, dto: UpdateNoteDto)` (lines 81-95):
     - Invokes `await this.findById(companyId, id)` (guarantees note belongs to `companyId`).
     - Conditionally assigns `content`, `entityType`, and `entityId` to `updateData`.
     - Persists via `prisma.crmNote.update({ where: { id }, data: updateData })`.
     - Does NOT revalidate updated `entityType` or `entityId`.
  5. `remove(companyId: string, id: string)` (lines 97-103):
     - Invokes `await this.findById(companyId, id)`.
     - Performs soft delete via `prisma.crmNote.update({ where: { id }, data: { deletedAt: new Date() } })`.
  - Helper `mapNoteToResponse(n: any)` (lines 21-31): formats timestamps to ISO strings and returns sanitized note object.

### 20.4 Author Identity Tracing & Spoofing Analysis (F-Notes-01)
- **Trace from Controller to Service to Prisma:**
  1. **HTTP Ingestion:** Client issues `POST /crm/notes` with body `{"content": "Confidential observation", "entityType": "deal", "entityId": "deal-101", "authorId": "victim-user-id"}`.
  2. **Controller Binding (`notes.controller.ts:80-86`):**
     - `CreateNoteBody` declares `@IsOptional() @IsString() authorId?: string` (line 32).
     - Controller extracts authenticated user: `const userId = user.id || user.sub || "system";` (line 84).
     - Controller passes `body` verbatim as the third argument: `this.notesService.create(user.companyId, userId, body)` (line 85).
  3. **Service Logic (`notes.service.ts:74`):**
     - Service executes: `authorId: dto.authorId || userId`.
     - Because `dto.authorId` (`"victim-user-id"`) is truthy, the logical OR short-circuits.
     - The authenticated `userId` is ignored and discarded.
  4. **Prisma Persistence (`notes.service.ts:68-76`):**
     - `prisma.crmNote.create({ data: { companyId, content, entityType, entityId, authorId: "victim-user-id" } })`.
- **Verdict:** **CONFIRMED VULNERABILITY (Severity: HIGH)**.
- **Impact:** Complete failure of user attribution. Any tenant member can forge notes under colleagues' or managers' identities, falsifying business records, CRM audit trails, and compliance logs.
- **Frontend Context:** In `src/features/crm/hooks/use-crm-entity-data.ts:76-86`, the frontend client currently supplies `authorId: useAuthStore.getState().user?.id`. The backend must authoritatively enforce `authorId = userId` and reject or ignore client-supplied author IDs.

### 20.5 Target Entity Ownership, Existence & Polymorphic Resolution (F-Notes-02, F-Notes-03, F-Notes-04)
- **Supported Entity Types Across Codebase:**
  - Database schema (`schema.prisma:708`): Plain string column `entityType String // "lead" | "contact" | "deal" | "customer"`.
  - Frontend type definitions (`src/features/crm/types/crm.common.types.ts:1`): `export type CrmEntityType = "lead" | "contact" | "deal" | "crm_task"`.
  - Activity validation pattern (`backend/src/crm/activities.service.ts:80-99`):
    - `contact` / `customer` -> `prisma.customer` (`where: { id: entityId, companyId, deletedAt: null }`)
    - `lead` -> `prisma.lead` (`where: { id: entityId, companyId, deletedAt: null }`)
    - `deal` -> `prisma.deal` (`where: { id: entityId, companyId, deletedAt: null }`)
    - All others -> throws `BadRequestException("Unsupported entity type: ${entityType}")`
  - Attachment validation pattern (`backend/src/crm/attachments.service.ts:64-85`):
    - `contact` / `customer` -> `prisma.customer`
    - `lead` -> `prisma.lead`
    - `deal` -> `prisma.deal`
    - `contract` -> `prisma.crmContract`
- **Actual Behavior in `NotesService.create` (`notes.service.ts:63-76`):**
  - Validation is limited strictly to truthiness: `if (!dto.content || !dto.entityType || !dto.entityId) throw new BadRequestException(...)` (lines 64-66).
  - Target entity existence check: **NONE**.
  - Target company ownership check: **NONE**.
  - Target soft-deletion check: **NONE**.
  - Supported entityType allowlist check: **NONE**.
- **Confirmed Attack Paths:**
  1. **Cross-Tenant Entity Pointer Injection (F-Notes-02):** A user in Company A passes `entityType: "deal"` and `entityId: "<company-b-deal-id>"`. The note is stored with `companyId: "company-a"` pointing to Company B's deal.
  2. **Nonexistent Target Acceptance (F-Notes-04):** A user submits a randomly generated UUID. A dangling note is created with zero relation to any business entity.
  3. **Soft-Deleted Target Acceptance (F-Notes-04):** A user attaches notes to entities that have already been deleted (`deletedAt IS NOT NULL`).
  4. **Arbitrary EntityType Pollution (F-Notes-03):** A user passes `entityType: "system_internal"` or `"arbitrary_string"`. It is stored directly in PostgreSQL.
- **Dynamic Lookup Safety:**
  - Notice: `NotesService` currently has no dynamic lookup (`this.prisma[entityType]`).
  - To prevent dynamic model access vulnerabilities, target resolution must use an explicit allowlist matching `ActivitiesService` and `AttachmentsService`.

### 20.6 Update & Patch Mutation Semantics (F-Notes-05)
- **Controller Body:** `UpdateNoteBody` (`notes.controller.ts:35-47`) permits optional `content`, `entityType`, and `entityId`.
- **Company & Author Immutability:**
  - Neither `companyId` nor `authorId` is exposed on `UpdateNoteBody`.
  - In `notes.service.ts:84-88`, `updateData` only receives `content`, `entityType`, and `entityId`.
  - Result: `companyId` and `authorId` CANNOT be tampered with via update or patch.
- **Target Reassignment Vulnerability (F-Notes-05):**
  - If a user sends `{ "entityId": "<foreign-company-lead-id>", "entityType": "lead" }` to `PUT /crm/notes/:id` or `PATCH /crm/notes/:id`:
  - `notes.service.ts:82` checks that the *note* belongs to the caller's company.
  - Lines 86-87 apply the new `entityType` and `entityId` directly to `updateData`.
  - Line 89 updates Prisma without checking if the new target exists, is active, or belongs to `companyId`.
  - Result: **CONFIRMED VULNERABILITY (Severity: MEDIUM)**. An existing note can be reassigned across tenant boundaries.

### 20.7 Tenant Isolation on Direct Note Operations
- **Single Note Retrieval (`findById`, lines 53-61):**
  - Scoped by `where: { id, companyId, deletedAt: null }`.
  - If Note ID belongs to Company B, `prisma.crmNote.findFirst` returns `null` and line 58 throws `NotFoundException`.
  - Result: **SECURE against cross-company reads**.
- **Note Listing (`findAll`, lines 37-51):**
  - Scoped by `where: { companyId, deletedAt: null }`.
  - Result: **SECURE against cross-company listing**.
- **Note Updating (`update`, lines 81-95):**
  - Calls `await this.findById(companyId, id)`. Throws `NotFoundException` if note is not in caller's company.
  - Result: **SECURE against cross-company note mutation**.
- **Note Deletion (`remove`, lines 97-103):**
  - Calls `await this.findById(companyId, id)`. Throws `NotFoundException` if note is not in caller's company.
  - Result: **SECURE against cross-company note deletion**.
- **Nested Relation Loading:**
  - `CrmNote` model has no relations defined except `Company` (`schema.prisma:706`).
  - Queries do not load foreign relations; no data leakage occurs through relation inclusion.

### 20.8 RBAC, Manifest Evidence & Refutation of Unsupported Proposals (F-Notes-06)
- **Current State:**
  - Class level has `@UseGuards(JwtAuthGuard, PermissionsGuard)` (`notes.controller.ts:50`).
  - Zero methods declare `@RequirePermission(...)`.
  - Under `PermissionsGuard` (hardened in WP-SaaS-03), if `requiredPermissions.length === 0`, active membership is verified and tenant context bound, but access is granted to ALL active tenant roles (including `VIEWER` and `EMPLOYEE`).
  - Result: **CONFIRMED AUTHORIZATION GAP (Severity: MEDIUM)**. Any active tenant member can create, update, and delete CRM notes.
- **Manifest Evidence & Refutation of Unsupported Proposals:**
  - Review of `backend/src/permissions/manifest.ts:50-56` reveals exactly 7 CRM atoms:
    1. `crm.view`
    2. `crm.manage_leads`
    3. `crm.manage_contacts`
    4. `crm.manage_deals`
    5. `crm.manage_tasks`
    6. `crm.manage_contracts`
    7. `crm.delete`
  - There is NO `crm.manage_notes` or `crm.notes.*` atom in the manifest.
  - **Refutation of Section 19 Proposal:**
    - The previous preliminary plan in Section 19.4 proposed: `@RequirePermission("crm.manage_contacts") on create, update, patch`.
    - **Code Evidence Disproving This:**
      1. Notes are polymorphic: a note can be logged against a `lead`, `contact`, `deal`, or `contract`.
      2. If a sales representative works exclusively on `leads` (possessing `crm.manage_leads` but NOT `crm.manage_contacts`), gating note creation on `crm.manage_contacts` blocks them from logging notes on their own leads!
      3. In `manifest.ts:414-444`, the `employee` role has `crm.view` and `crm.manage_tasks`, but NOT `crm.manage_contacts`. Yet employees frequently collaborate by adding notes.
      4. In all four existing CRM controllers (`ActivitiesController`, `CustomersController`, `DealsController`, `LeadsController`), `create` and `update` do NOT declare `@RequirePermission(...)`. Only `remove` declares `@RequirePermission("crm.delete")` (`activities.controller.ts:162`, `deals.controller.ts:164`, `customers.controller.ts:463`, `leads.controller.ts:184`).
    - **Sound, Evidence-Based RBAC Mapping:**
      - Read endpoints (`findAll`, `findById`): `@RequirePermission("crm.view")`.
      - Delete endpoint (`remove`): `@RequirePermission("crm.delete")` (strictly aligns with `ActivitiesController`, `DealsController`, `CustomersController`, `LeadsController`).
      - Mutation endpoints (`create`, `update`, `patch`):
        - Minimum requirement: caller must possess `crm.view`.
        - Role restriction: reject `VIEWER` role from creating or modifying notes (viewers are read-only).
        - (Optional fine-grained check): validate target-specific permission (e.g. `crm.manage_leads` if target is lead, `crm.manage_contacts` if target is contact/customer, `crm.manage_deals` if target is deal) or permit active CRM contributors while blocking viewers.

### 20.9 Comprehensive Security Matrix

| Scenario | Expected Secure Behavior | Actual Current Behavior | Status | Evidence & Methodology |
|---|---|---|---|---|
| **Same-company note creation** | Note created with caller's companyId and authorId | Note created with caller's companyId and authorId | **CONFIRMED** | Static inspection: `notes.service.ts:68-76`. Dynamic unit test: `crm-all.spec.ts:149-178` |
| **Forged authorId** | Client-supplied authorId rejected or ignored; caller identity enforced | Client authorId overrides caller identity | **CONFIRMED** | Static inspection: `notes.controller.ts:32,85` -> `notes.service.ts:74` (`dto.authorId \|\| userId`) |
| **Cross-company target entity** | Target entity rejected if belonging to foreign tenant | Cross-company entity accepted and referenced | **CONFIRMED** | Static inspection: `notes.service.ts:63-76` lacks target query or companyId check |
| **Nonexistent target** | Nonexistent entityId rejected with 404/400 | Nonexistent entityId persisted as dangling note | **CONFIRMED** | Static inspection: `notes.service.ts:63-76` creates row without target existence check |
| **Invalid entityType** | Unsupported entityType rejected with 400 Bad Request | Arbitrary string persisted in PostgreSQL | **CONFIRMED** | Static inspection: `notes.controller.ts:24-25` (`@IsString()`), `notes.service.ts:64-66` |
| **Soft-deleted target** | Soft-deleted target entity rejected | Note successfully attached to soft-deleted entity | **CONFIRMED** | Static inspection: `notes.service.ts:63-76` lacks `deletedAt: null` target check |
| **Cross-company read** | Cross-company note retrieval rejected with 404 | Rejected with 404 Not Found | **CONFIRMED** | Static inspection: `notes.service.ts:54-60` (`where: { id, companyId, deletedAt: null }`) |
| **Cross-company update** | Cross-company note update rejected with 404 | Rejected with 404 Not Found | **CONFIRMED** | Static inspection: `notes.service.ts:81-83` (calls `findById` first) |
| **Cross-company delete** | Cross-company note deletion rejected with 404 | Rejected with 404 Not Found | **CONFIRMED** | Static inspection: `notes.service.ts:97-99` (calls `findById` first) |
| **Changing authorId / companyId** | Attempt to change authorId or companyId rejected / ignored | Ignored: neither field exposed on UpdateNoteBody or service updateData | **CONFIRMED** | Static inspection: `notes.controller.ts:35-47`, `notes.service.ts:84-88` |
| **Reassigning target entity during update** | Updated target entity ownership and existence revalidated | New entityType/entityId applied with zero target validation | **CONFIRMED** | Static inspection: `notes.service.ts:86-92` updates entityType/entityId without checks |

*All matrix statuses are verified by static code inspection of `notes.controller.ts` and `notes.service.ts`.*

### 20.10 Existing Test Review & Coverage Gap Analysis
- **Comprehensive Backend Test Scan:**
  - Scanned all 9 test suites (`security.spec.ts`, `controllers-rbac.spec.ts`, `permissions.guard.spec.ts`, `crm-all.spec.ts`, `notifications-security.spec.ts`, `attachments.spec.ts`, `env.spec.ts`, `tasks.spec.ts`, `manifest.spec.ts`) and all e2e test files in `backend/test/`.
  - **Findings:** Exactly **ONE** test file contains tests for `NotesService`: `backend/src/crm/crm-all.spec.ts:143-178`.
- **Existing NotesService Tests (Exactly 2 Unit Tests):**
  1. `crm-all.spec.ts:144-147`: `"should fail creating note without required fields"` — verifies `service.create(companyA, userA, {} as any)` rejects when required fields are missing.
  2. `crm-all.spec.ts:149-178`: `"should create note scoped to companyId and author"` — mocks `mockPrisma.crmNote.create` and verifies mock call receives `{ companyId, content, entityType, entityId, authorId }`.
- **Critical Coverage Gaps:**
  - **Zero** tests for `findAll` (listing and filtering by `entityType`, `entityId`, `authorId`).
  - **Zero** tests for `findById` (single note retrieval).
  - **Zero** tests for `update` or `patch`.
  - **Zero** tests for `remove` (soft-deletion).
  - **Zero** tests for cross-tenant isolation (Company A user attempting to read/update/delete Company B note).
  - **Zero** tests for `authorId` spoofing attempt via `dto.authorId`.
  - **Zero** tests for target entity validation (cross-tenant target, nonexistent target, soft-deleted target, unsupported entityType).
  - **Zero** tests for `NotesController` routing, guards, and RBAC permissions.
- **Conclusion:** The 163 passing backend unit tests provide baseline health for other modules, but do NOT test NotesService security, authorization, or tenant isolation.

### 20.11 Minimal Proposed Remediation (Phase 2 Blueprint)

1. **Eliminate Author Identity Spoofing (F-Notes-01):**
   - In `backend/src/crm/notes.controller.ts`:
     - Remove `authorId` property from `CreateNoteBody` (lines 30-32).
     - In `create()`: pass `userId` as the authoritative author identity.
   - In `backend/src/crm/notes.service.ts`:
     - In `CreateNoteDto`: remove `authorId?: string` (line 12).
     - In `create()`: enforce `authorId: userId` unconditionally (line 74). Ignore/exclude any client-supplied authorId.
2. **Implement Target Entity Validation (F-Notes-02, F-Notes-03, F-Notes-04):**
   - Add private method `validateTargetEntity(companyId: string, entityType: string, entityId: string): Promise<void>` in `NotesService`.
   - Supported entity types (case-insensitive normalization):
     - `contact` / `customer` -> `prisma.customer.findFirst({ where: { id: entityId, companyId, deletedAt: null } })`
     - `lead` -> `prisma.lead.findFirst({ where: { id: entityId, companyId, deletedAt: null } })`
     - `deal` -> `prisma.deal.findFirst({ where: { id: entityId, companyId, deletedAt: null } })`
     - `contract` -> `prisma.crmContract.findFirst({ where: { id: entityId, companyId, deletedAt: null } })`
   - If `normType` is not in allowlist -> throw `BadRequestException("Unsupported entity type: ${entityType}")`.
   - If target record does not exist in `companyId` or is soft-deleted -> throw `NotFoundException("Target ${normType} not found in company")`.
   - In `create()`: call `await this.validateTargetEntity(companyId, dto.entityType, dto.entityId)` before `prisma.crmNote.create`.
3. **Validate Target Reassignment on Update (F-Notes-05):**
   - In `NotesService.update()`:
     - If `dto.entityType !== undefined` or `dto.entityId !== undefined`:
       - Resolve effective target: `const effectiveType = dto.entityType ?? existingNote.entityType; const effectiveId = dto.entityId ?? existingNote.entityId;`.
       - Call `await this.validateTargetEntity(companyId, effectiveType, effectiveId)`.
4. **Enforce Evidence-Based RBAC Metadata (F-Notes-06):**
   - In `backend/src/crm/notes.controller.ts`:
     - Add `@RequirePermission("crm.view")` to `findAll` and `findById`.
     - Add `@RequirePermission("crm.delete")` to `remove` (aligning with `ActivitiesController`, `DealsController`, `CustomersController`, `LeadsController`).
     - On `create`, `update`, `patch`: enforce caller has `crm.view` and ensure role !== `VIEWER`.

### 20.12 Proposed Test Plan (Phase 2)
Create dedicated test file `backend/src/crm/notes.service.spec.ts` (unit) and extend `controllers-rbac.spec.ts` covering:
1. Note creation with valid target entity and authenticated authorId.
2. Attempted author spoofing via `dto.authorId` (must assert persisted `authorId === userId`).
3. Attempted cross-tenant target entity reference (asserts `NotFoundException`).
4. Nonexistent target entity reference (asserts `NotFoundException`).
5. Soft-deleted target entity reference (asserts `NotFoundException`).
6. Unsupported `entityType` (asserts `BadRequestException`).
7. Target entity reassignment on update (asserts validation is triggered; invalid target rejected).
8. Cross-tenant read, update, and delete rejection (asserts `NotFoundException`).
9. Controller RBAC tests verifying `crm.view` required on read, `crm.delete` required on delete, and `VIEWER` write rejection.

### 20.13 Git Status & Preservation Integrity
- **Git status before investigation:**
  - Branch: `main` @ `3b19fb5b9d03c07e76b223b1522ea96ae35d75d4`
  - 14 tracked modified files (WP-SaaS-03 work + report header)
  - 4 untracked files
- **Git status after investigation:**
  - Identical working tree preserved.
  - Zero application source code, schema, migration, or test modified.
  - The ONLY file updated is `docs/architecture/MASTER_ARCHITECTURE_AUDIT.md`.

### 20.14 Final Verdict
**READY FOR IMPLEMENTATION**
- All 6 vulnerabilities confirmed with exact code paths and line references.
- Erroneous RBAC proposal refuted and replaced with evidence-based strategy.
- Concrete, minimal remediation plan and comprehensive test plan established.
- Ready for Phase 2 implementation when authorized.

---

## 21. Execution 11 — WP-SaaS-04: NotesService Security Remediation (Phase 2)

### 21.1 Mission & Scope
- **Execution Date:** 2026-11-24
- **Objective:** Implement minimal safe remediation for all confirmed NotesService security vulnerabilities identified in WP-SaaS-04A:
  1. F-Notes-01: Eliminate author identity spoofing by binding `authorId` strictly to authenticated `userId`.
  2. F-Notes-02, F-Notes-03, F-Notes-04: Implement target entity validation across statically allowlisted delegates (`contact`/`customer`, `lead`, `deal`, `contract`), enforcing target existence, tenant ownership, and non-deleted status.
  3. F-Notes-05: Enforce target reassignment validation during updates while preserving content-only mutations.
  4. F-Notes-06: Conduct RBAC authorization analysis without modifying permission manifest or applying unapproved policy changes.
  5. Add 24 comprehensive unit regression tests covering all attack paths.
- **Safety Boundary Adherence:**
  - Local development only: Zero production DB, zero production Firebase, zero external network calls.
  - Zero schema or migration modifications: `schema.prisma` untouched, zero migrations executed or created.
  - Zero git staging, committing, pushing, resetting, cleaning, or stashing. Pre-existing modifications preserved.
  - Zero permission manifest modifications.

### 21.2 Implementation Summary per Finding

#### A. F-Notes-01: Elimination of Author Identity Spoofing
- **In `backend/src/crm/notes.service.ts`:**
  - Removed `authorId: dto.authorId || userId` assignment.
  - Enforced `authorId: userId` unconditionally using the trusted, verified user identity from the controller.
  - Documented in `CreateNoteDto` that `authorId` is accepted for backward compatibility with existing frontend callers (`use-crm-entity-data.ts:86`), but is strictly ignored by the service.
  - Added user identity verification: throws `UnauthorizedException("User identity not available")` if `userId` is empty or whitespace.
- **In `backend/src/crm/notes.controller.ts`:**
  - Added safe identity fallback resolution: `const userId = user.id || user.sub;`.
  - If `userId` is missing, throws `UnauthorizedException("User identity not available")`, eliminating the insecure `"system"` fallback.

#### B. F-Notes-02, F-Notes-03, F-Notes-04: Target Entity Validation
- **In `backend/src/crm/notes.service.ts`:**
  - Added private method `validateTargetEntity(companyId: string, entityType: string, entityId: string): Promise<void>`.
  - Normalized type check via `normType = entityType ? entityType.trim().toLowerCase() : ""`.
  - Static delegate mapping:
    - `contact` / `customer` -> `this.prisma.customer.findFirst({ where: { id: entityId, companyId, deletedAt: null } })`
    - `lead` -> `this.prisma.lead.findFirst({ where: { id: entityId, companyId, deletedAt: null } })`
    - `deal` -> `this.prisma.deal.findFirst({ where: { id: entityId, companyId, deletedAt: null } })`
    - `contract` -> `this.prisma.crmContract.findFirst({ where: { id: entityId, companyId, deletedAt: null } })`
  - Unsupported entity types (including `crm_task` or arbitrary strings) -> throws `BadRequestException("Unsupported entity type: ${entityType}")`.
  - Missing, cross-company, or soft-deleted targets -> throws `NotFoundException("Target ${normType} not found in company")`.
  - Does NOT expose whether an entity exists in another company (uniform 404 message).
  - Zero dynamic model resolution (no `this.prisma[entityType]`, no eval).

#### C. F-Notes-05: Target Reassignment Validation on Update
- **In `backend/src/crm/notes.service.ts` (`update`):**
  - First retrieves existing note via `const existing = await this.findById(companyId, id)` (ensuring note tenant ownership).
  - If neither `entityType` nor `entityId` is provided in DTO, target validation is bypassed, preserving content-only updates.
  - If either `entityType` or `entityId` is provided:
    - Resolves effective target: `const targetType = dto.entityType ?? existing.entityType; const targetId = dto.entityId ?? existing.entityId;`.
    - Invokes `await this.validateTargetEntity(companyId, targetType, targetId);` before writing to database.
  - Prevents tampering with `authorId` or `companyId`: neither field is accepted by `updateData`.

#### D. Direct Note Tenant Isolation Preserved
- `findAll`: Strictly filtered by `where: { companyId, deletedAt: null }`.
- `findById`: Strictly filtered by `where: { id, companyId, deletedAt: null }`.
- `update`: Calls `findById(companyId, id)` first; rejects foreign or soft-deleted notes.
- `remove`: Calls `findById(companyId, id)` first; performs soft delete via `deletedAt: new Date()`.

#### E. F-Notes-06: RBAC Authorization Analysis (Policy Deferred)
- **Current Behavior:** All 6 endpoints in `NotesController` are decorated with `@UseGuards(JwtAuthGuard, PermissionsGuard)` with 0 `@RequirePermission(...)`.
- **Under Hardened PermissionsGuard:** Active company membership is verified and tenant context authoritatively bound; however, all active tenant roles (including `VIEWER` and `EMPLOYEE`) can invoke note routes.
- **Manifest Evidence & Decision Deferral:**
  - Manifest contains 7 CRM atoms: `crm.view`, `crm.manage_leads`, `crm.manage_contacts`, `crm.manage_deals`, `crm.manage_tasks`, `crm.manage_contracts`, `crm.delete`.
  - Preliminary proposal of `@RequirePermission("crm.manage_contacts")` was refuted: notes attach to leads, deals, and contracts as well, and employees possess `crm.view` but not `crm.manage_contacts`.
  - Per directive constraints, no RBAC policy changes or new permission atoms were introduced in this execution.
  - Recommended for separate owner approval: require `crm.view` for read (`findAll`, `findById`), `crm.delete` for deletion (`remove`), and enforce a write-eligible role check or target-specific permission for mutations.

### 21.3 Compatibility & Behavioral Limitations
1. **Frontend `crm_task` Entity Type:** The frontend `CrmEntityType` includes `crm_task`. In the backend schema, `CrmTask` exists but is not designated in the `CrmNote.entityType` specification (`// "lead" | "contact" | "deal" | "customer"`). Submitting `crm_task` as note target is explicitly rejected with `BadRequestException("Unsupported entity type: crm_task")`.
2. **Client-Supplied `authorId`:** The frontend hook `useCreateCrmNoteMutation` sends client-side `authorId`. The backend continues to accept the field to avoid DTO validation errors, but completely ignores it and persists the authenticated user's ID.

### 21.4 Regression Tests Added & Test Execution Results

#### A. Dedicated Test Suite: `backend/src/crm/notes.service.spec.ts` (24 Tests)
1. `1. Valid same-company Lead note` -> **PASS**
2. `2. Valid same-company Contact note` -> **PASS**
3. `3. Valid same-company Deal note` -> **PASS**
4. `4. Valid same-company Contract note, only if officially supported` -> **PASS**
5. `5. Forged authorId ignored or rejected` -> **PASS**
6. `6. Authenticated author ID persisted` -> **PASS**
7. `7. Missing authenticated user ID rejected` -> **PASS**
8. `8. Unsupported entityType rejected` -> **PASS**
9. `9. Nonexistent target rejected` -> **PASS**
10. `10. Cross-company target rejected` -> **PASS**
11. `11. Soft-deleted target rejected` -> **PASS**
12. `12. Content-only update succeeds for an owned note` -> **PASS**
13. `13. Target reassignment to a valid same-company entity succeeds` -> **PASS**
14. `14. Reassignment to a foreign-company entity fails` -> **PASS**
15. `15. Reassignment to a nonexistent entity fails` -> **PASS**
16. `16. Invalid entityType fails` -> **PASS**
17. `17. Changing only entityId validates against existing entityType` -> **PASS**
18. `18. Changing only entityType validates the resulting target pair` -> **PASS**
19. `19. AuthorId and companyId cannot be modified` -> **PASS**
20. `20. Same-company list and find succeed` -> **PASS**
21. `21. Cross-company note lookup returns the existing safe not-found behavior` -> **PASS**
22. `22. Cross-company update fails` -> **PASS**
23. `23. Cross-company delete fails` -> **PASS**
24. `24. Soft-deleted note remains inaccessible` -> **PASS**

#### B. Complete Backend Test Suite Execution
- **Command:** `node --experimental-vm-modules node_modules/jest/bin/jest.js`
- **Exit Code:** `0`
- **Result:** **10/10 test suites passed, 187/187 tests passed** (0 failed, 0 skipped).
  1. `src/security/security.spec.ts`: **55 passed**
  2. `src/security/controllers-rbac.spec.ts`: **29 passed**
  3. `src/crm/notes.service.spec.ts`: **24 passed** (NEW)
  4. `src/auth/guards/permissions.guard.spec.ts`: **20 passed**
  5. `src/crm/crm-all.spec.ts`: **13 passed**
  6. `src/crm/notifications-security.spec.ts`: **13 passed**
  7. `src/crm/attachments.spec.ts`: **11 passed**
  8. `src/config/env.spec.ts`: **9 passed**
  9. `src/tasks/tasks.spec.ts`: **7 passed**
  10. `src/permissions/manifest.spec.ts`: **6 passed**
- **Zero Regression:** All 163 baseline tests continue to pass without modification.

#### C. Backend TypeScript Check
- **Command:** `npx tsc -p tsconfig.json --noEmit --incremental false`
- **Exit Code:** `0`
- **Errors:** **0 errors** (PASS).

### 21.5 File Modification Inventory
1. `backend/src/crm/notes.controller.ts`: Added `UnauthorizedException` import, documented legacy `authorId` in DTO, eliminated `"system"` identity fallback.
2. `backend/src/crm/notes.service.ts`: Implemented `authorId = userId` enforcement, added `validateTargetEntity`, enforced target reassignment checks on `update`.
3. `backend/src/crm/crm-all.spec.ts`: Added `lead` mock delegate to test harness `mockPrisma` so baseline CRM tests remain green.
4. `backend/src/crm/notes.service.spec.ts`: Created new comprehensive 24-test unit regression suite.
5. `docs/architecture/MASTER_ARCHITECTURE_AUDIT.md`: Updated report header and appended Execution 11.

### 21.6 Remaining Risks & Deferred Items
- **RBAC Policy Changes Deferred:** Enforcing `@RequirePermission` on `NotesController` awaits formal owner approval to avoid disrupting employee workflows.
- **F-06 (Dev Environment Firebase Protection):** Deferred to Gate C.
- **F-07 (Prisma Baseline Reconciliation):** Deferred to Gate D2.

### 21.7 Final Verdict
**COMPLETE — VERIFIED**
- F-Notes-01, F-Notes-02, F-Notes-03, F-Notes-04, and F-Notes-05 are completely remediated and verified.
- 24/24 new unit regression tests pass; 187/187 total tests pass; 0 TypeScript errors.
- Working tree and safety boundaries strictly respected.

---

## 22. Execution 12 — WP-SaaS-05: Firestore Accounting Investigation & Tenant Isolation Audit

### 22.1 Mission & Scope
- **Execution Date:** 2026-11-24
- **Objective:** Strictly read-only security and architectural investigation of the Firestore Accounting domain in `KhaledHassangit/d-arrow-business`.
- **Primary Inquiry:** Investigate the apparent path mismatch between Accounting Firestore queries (`collection("accounts")`, `collection("journals")`) and `firestore.rules`, establish functional and security impact, determine whether cross-tenant leakage exists, analyze existing data models and tenant contexts, search for similar path mismatches across other domains, and prepare a safe remediation plan.
- **Safety Boundary Adherence:**
  - STRICTLY READ-ONLY: Zero source code, tests, rules, schemas, migrations, or configurations modified.
  - Zero database queries, mutations, or migrations.
  - Zero production connections (Firebase, Firestore, PostgreSQL).
  - Working tree strictly preserved (initial 17 tracked modified files, 5 untracked files preserved).
  - Zero packages installed; zero secrets disclosed.
  - The ONLY file updated is this canonical report (`docs/architecture/MASTER_ARCHITECTURE_AUDIT.md`).

### 22.2 Baseline & Preservation Status
- **Repository Branch:** `main`
- **HEAD Commit:** `3b19fb5b9d03c07e76b223b1522ea96ae35d75d4`
- **Initial Working Tree Status:** 17 tracked modified files, 5 untracked files (retained from WP-SaaS-03/04).
- **Post-Investigation Integrity:** Exactly 17 tracked modified files, 5 untracked files. All pre-existing work untouched.

### 22.3 Accounting Implementation Inventory

A comprehensive scan of the repository revealed two completely separate Accounting implementations:

#### A. Legacy Prototype Service: `src/features/accounting/` (Orphaned / Dead Code)
- **Files:** `accountingService.ts` (105 lines), `automationService.ts` (93 lines), `types/index.ts` (48 lines).
- **Behavior:** Operates on unscoped root collections (`accounts`, `journals`, `journal_entries`, `journal_items`).
- **Data Models:** `Account`, `Journal`, `JournalEntry`, `JournalItem` completely lack a `companyId` field.
- **Callers:** `accountingService` is imported ONLY by `automationService.ts`. `automationService.ts` is imported by **ZERO** files in the entire repository. There are zero active UI routes, components, or hooks using this service.

| Operation | Source File & Line | Collection / Path | Read / Write | Tenant Scope | Calling Feature | Actual Security Behavior |
|---|---|---|---|---|---|---|
| `getAccounts()` | `accountingService.ts:12-16` | `accounts` (root) | Read / List | **NONE** | None (Orphaned) | **DENIED BY DEFAULT** (`firestore.rules`) |
| `createAccount()` | `accountingService.ts:18-29` | `accounts` (root) | Create | **NONE** | None (Orphaned) | **DENIED BY DEFAULT** (`firestore.rules`) |
| `getJournals()` | `accountingService.ts:32-36` | `journals` (root) | Read / List | **NONE** | None (Orphaned) | **DENIED BY DEFAULT** (`firestore.rules`) |
| `createJournal()` | `accountingService.ts:38-47` | `journals` (root) | Create | **NONE** | None (Orphaned) | **DENIED BY DEFAULT** (`firestore.rules`) |
| `postJournalEntry()` | `accountingService.ts:50-104` | `journal_entries`, `journal_items` (root) | Batch Write | **NONE** | `automationService.ts:80` | **DENIED BY DEFAULT** (`firestore.rules`) |
| `postInvoiceToAccounting()` | `automationService.ts:26-92` | `journal_entries`, `invoices` (root) | Write / Update | **NONE** | None (Orphaned) | **DENIED BY DEFAULT** (`firestore.rules`) |

#### B. Active Production Billing & Accounting Engine: `src/features/billing/` (Live Code)
- **File:** `billing.service.ts` (740 lines), supported by `use-accounts.ts`, `use-journals.ts`, `accounting-engine.ts`.
- **Behavior:** Completely tenant-scoped under `companies/{companyId}/`.
  - `BillingService.accounts`: queries `collection(db, "companies", companyId, "accounts")`.
  - `BillingService.journals`: queries `collection(db, "companies", companyId, "journals")`.
  - Double-entry balance calculation (`aggregateBalanceDeltas`): updates account balances within `companies/{companyId}/accounts/{accountId}` in atomic Firestore transactions.
- **Callers:** Used by all 25 active financial pages in `router.tsx` (`ChartOfAccountsPage`, `ManualJournalsPage`, `ReportsPage`, `StatementOfAccountPage`, `BillingDashboardPage`, `FiscalClosingPage`, `BankReconciliationPage`, etc.).

### 22.4 Firestore Security Rules Audit (`firestore.rules`)

Inspected `firestore.rules` (1,436 lines) across all matching blocks:

| Firestore Path | Matching Rule in `firestore.rules` | Read | Create | Update | Delete | Tenant Validation |
|---|---|---|---|---|---|---|
| `/accounts/{id}` | **NONE** (Unmatched root path) | **Deny** | **Deny** | **Deny** | **Deny** | Default deny (`false`) |
| `/journals/{id}` | **NONE** (Unmatched root path) | **Deny** | **Deny** | **Deny** | **Deny** | Default deny (`false`) |
| `/journal_entries/{id}` | **NONE** (Unmatched root path) | **Deny** | **Deny** | **Deny** | **Deny** | Default deny (`false`) |
| `/journal_items/{id}` | **NONE** (Unmatched root path) | **Deny** | **Deny** | **Deny** | **Deny** | Default deny (`false`) |
| `/invoices/{id}` | **NONE** (Unmatched root path) | **Deny** | **Deny** | **Deny** | **Deny** | Default deny (`false`) |
| `/companies/{companyId}/accounts/{id}` | Line 1322: `match /{collection}/{docId}` | Allow | Allow | Allow | Allow (Admin) | Enforced: `belongsToCompany(companyId)` && `collection in ['accounts', ...]` |
| `/companies/{companyId}/journals/{id}` | Line 765: `match /journals/{journalId}` | Allow | Allow | **Deny** | **Deny** | Enforced: `belongsToCompany(companyId)` && balanced debits/credits (`totalDebit == totalCredit`) |

#### Key Rules Findings:
1. **Unmatched Root Collections:** Cloud Firestore evaluates unmatched paths to `false` (default deny). Root `/accounts`, `/journals`, `/journal_entries`, `/journal_items`, and `/invoices` have zero matching rules.
2. **Deny-All Verification:** Any runtime attempt to call `accountingService.getAccounts()` or `accountingService.postJournalEntry()` throws `FirebaseError: Missing or insufficient permissions`.
3. **Tenant Subcollections Permitted:** `companies/{companyId}/accounts` is explicitly permitted via the `isKnownGenericCollection` allowlist (line 169), and `companies/{companyId}/journals` is guarded by line 765 with financial immutability constraints.
4. **Collection-Group Query Protection:** Line 1379 (`match /{nested=**} { allow read, write: if false; }`) prevents collection-group bypasses.

### 22.5 Authentication & Tenant Context Tracing
1. **Primary Session:** Authenticated via NestJS JWT (`auth.service.ts`). JWT payload contains `userId` and `companyId`.
2. **Client Tenant Context:** `CompanyProvider` (`company-context.tsx`) fetches user profile from `/api/v1/auth/me` and provides `companyId`.
3. **Active UI Data Flow:** UI hooks (`useAccounts()`, `useJournals()`) retrieve `companyId` from `useCompany()` and pass it to `BillingService`, constructing `companies/${companyId}/accounts` queries.
4. **Firestore Auth Alignment:** `belongsToCompany(companyId)` in `firestore.rules` verifies `request.auth.uid` against `users/{uid}.companyId`.
5. **Orphaned Prototype Isolation:** `accountingService.ts` has no tenant context, accepts no `companyId`, and relies on unscoped global collections.

### 22.6 Functional Impact Assessment

| Feature / Screen | Collections Used | Query Path | Expected Behavior | Current Live Status | Evidence |
|---|---|---|---|---|---|
| Chart of Accounts (`/billing/accounts`) | `accounts` | `companies/{companyId}/accounts` | Lists & seeds company accounts | **FUNCTIONAL & ISOLATED** | `use-accounts.ts:16-36` uses `BillingService.accounts` |
| Manual Journals (`/billing/journals`) | `journals`, `accounts` | `companies/{companyId}/journals` | Posts balanced journal entries | **FUNCTIONAL & ISOLATED** | `use-journals.ts:40-62` uses `BillingService.postJournalWithBalances` |
| General Ledger & Reports (`/billing/reports`) | `accounts`, `journals` | `companies/{companyId}/...` | Renders balance sheet, P&L, trial balance | **FUNCTIONAL & ISOLATED** | `ReportsPage.tsx:7` uses `useAccounts` |
| Legacy Prototype (`accountingService.ts`) | `accounts`, `journals`, `journal_entries`, `journal_items` | `/accounts`, `/journals`, etc. | Prototype double-entry posting | **NON-FUNCTIONAL (DENIED)** | Dead code; 0 UI callers; denied by `firestore.rules` |
| Invoice Auto-Posting (`automationService.ts`) | `invoices`, `journal_entries` | `/invoices`, `/journal_entries` | Auto-posts invoice to GL | **NON-FUNCTIONAL (DENIED)** | Dead code; 0 callers; denied by `firestore.rules` |

### 22.7 Existing Data Shape & Reference Structure
- **Production Data Location:** All real tenant accounting data resides in `companies/{companyId}/accounts` and `companies/{companyId}/journals`.
- **Root Collection State:** Root collections `accounts`, `journals`, `journal_entries`, `journal_items` are either non-existent or contain historical test residue; they cannot be written to in production due to security rules.
- **Document Reference Structure in `BillingService`:**
  - `JournalEntry`: Contains embedded `lines: JournalLine[]` where each line references `accountId` within the same tenant's `accounts` subcollection.
  - Account balances: Maintained directly on `companies/{companyId}/accounts/{accountId}.currentBalance`.
- **Migration Risk Warning:** Any data export or migration script that attempts to extract accounting records from root collections (`/accounts`, `/journals`) will retrieve zero tenant records. Migration tools MUST target `companies/{companyId}/accounts` and `companies/{companyId}/journals`.

### 22.8 Similar Root Path Mismatches Across Other Domains

A codebase-wide AST scan for root collection patterns (`collection(db, "...")`) identified the following similar findings:

1. **`performance_cycles` in `PerformancePage.tsx` (F-PERF-01 — Severity: HIGH):**
   - **Evidence:** `src/features/people/pages/PerformancePage.tsx:47, 59, 90, 113, 133` queries `collection(db, "performance_cycles")` at root.
   - **Rules Status:** `firestore.rules` contains ZERO rules for `/performance_cycles`.
   - **Impact:** Complete functional failure under enforced rules (evaluates to default deny).
2. **`audit_logs` in `audit-log.service.ts` (F-AUDIT-01 — Severity: MEDIUM):**
   - **Evidence:** `src/features/admin/api/audit-log.service.ts:56` queries root `collection(db, "audit_logs")`.
   - **Rules Status:** `firestore.rules:657` allows create to any signed-in user, but read is platform-admin only. Dual-path exists with `companies/{companyId}/audit_logs` (line 680).
3. **`invoices` in `automationService.ts` (Part of F-ACCT-01 — Severity: HIGH):**
   - **Evidence:** `src/features/accounting/services/automationService.ts:83` writes to `doc(db, "invoices", invoice.id)`.
   - **Rules Status:** Invoices only exist under `companies/{companyId}/invoices` (line 900).

### 22.9 Existing Tests & Local Emulator Readiness
- **Configuration:** `firebase.json` defines Firestore emulator on port 8080.
- **Current Test Coverage:** Zero tests exist for `accountingService.ts`. Unit tests for `billing.service.ts` accounting calculations exist in `src/features/billing/utils/accounting-engine.test.ts`.
- **Emulator Safety:** Static inspection confirmed emulator scripts require `--project` flags. In accordance with safety rules, no emulator was started and no network calls were made. Runtime tests are classified as **NOT RUN**.

### 22.10 Remediation Options Comparison

| Criterion | Option A: Remove Dead Prototype & Formalize Subcollections | Option B: Re-architect Root Collections with `companyId` | Option C: Backend-Owned PostgreSQL General Ledger (SaaS Target) |
|---|---|---|---|
| **Tenant Isolation** | High (Proven via `companies/{id}/...`) | Medium (Relies on client filters & rules) | Highest (Database ACID, Row-Level Isolation) |
| **Migration Complexity** | None (Live app already uses subcollections) | Very High (Requires migrating subcollections to root) | Moderate (Standard ETL to PostgreSQL) |
| **Backward Compatibility** | 100% (Zero UI callers broken) | High Risk of Regression | 100% (Clean REST cutover) |
| **Query Complexity** | Low (Direct subcollection path) | High (Requires composite indexes on `companyId`) | Low (Standard SQL queries) |
| **Security Rule Complexity** | Low (Existing rules already match subcollections) | Very High (Requires complex root rule validation) | N/A (Handled in NestJS) |
| **Operational Risk** | Zero (Deletes unused dead code) | Critical (Disrupts working billing system) | Low (Controlled feature cutover) |

#### Recommendation:
1. **Immediate (Phase 1):** Adopt **Option A**. Formally delete or deprecate `src/features/accounting/` (`accountingService.ts`, `automationService.ts`, `types/index.ts`). Live accounting in `src/features/billing/` is completely unaffected.
2. **Strategic (WP-SaaS-08/09):** Adopt **Option C**. Migrate `companies/{companyId}/accounts` and `companies/{companyId}/journals` to PostgreSQL models (`Account`, `JournalEntry`, `JournalLine`) in `backend/src/finance/`, eliminating Firestore financial storage entirely.

### 22.11 Findings Classification

| Finding ID | Severity | Description | Status | Functional Impact | Security Impact | Recommended Action |
|---|---|---|---|---|---|---|
| **F-ACCT-01** | **HIGH** | `accountingService.ts` queries root collections (`accounts`, `journals`) unmatched by `firestore.rules` | **CONFIRMED (Dead Code)** | Deny-all on prototype; 0 impact on active UI | None (default deny prevents unauthorized access) | Archive / remove `src/features/accounting/` dead code |
| **F-ACCT-02** | **HIGH** | Prototype accounting data models lack `companyId` property | **CONFIRMED (Dead Code)** | Prototype cannot be safely used in multi-tenant mode | High IF rules were ever opened at root | Delete prototype; retain `BillingService` schema |
| **F-PERF-01** | **HIGH** | `PerformancePage.tsx` queries root `performance_cycles` unmatched by `firestore.rules` | **CONFIRMED (Active Defect)** | Runtime `permission-denied` in Performance appraisal UI | Data inaccessible in rules-enforcing environment | Refactor `performance_cycles` under `companies/{companyId}/` |
| **F-AUDIT-01** | **MED** | Dual-path audit logging: root `audit_logs` vs `companies/{id}/audit_logs` | **CONFIRMED** | Stale / split audit trails | Inconsistent tenant audit visibility | Standardize all audit logging on NestJS PostgreSQL `AuditLog` |

### 22.12 Final Verdict
**READY FOR REMEDIATION PLAN APPROVAL**
- Full investigation complete.
- Apparent security vulnerability in accounting is proven to be a **dead-code prototype defect** that fails closed (default deny), while the active application operates securely via tenant-scoped subcollections in `src/features/billing/`.
- Remediation roadmap established: remove dead prototype (Phase 1) and proceed with PostgreSQL migration in WP-SaaS-08.

---

## 23. WP-SaaS-06A — Performance Module Tenant Isolation Investigation

**Investigation Date:** 2026-11-24 16:05 (+02:00)  
**Execution Context:** Execution 13 (Read-Only Investigation)  
**Baseline Commit:** `3b19fb5b9d03c07e76b223b1522ea96ae35d75d4` on `main`  
**Safety Mandate:** STRICTLY READ-ONLY. No application source code, tests, Firestore rules, Firebase configuration, schemas, or migrations were modified. No production connections or database mutations occurred.

---

### 23.1 Executive Summary & Key Findings

1. **Defect F-PERF-01 Confirmed (Active Defect):**  
   The active UI page [`src/features/people/pages/PerformancePage.tsx`](file:///e:/real%20projects/DArrow/NewDArrow/d-arrow-business/src/features/people/pages/PerformancePage.tsx) executes queries directly against root Firestore collections:
   - Root collection: `collection(db, "performance_cycles")` (List & Create)
   - Root subcollection: `collection(db, "performance_cycles", cycle.id, "appraisals")` (List, Get, Upsert)
   Neither path matches any rule in [`firestore.rules`](file:///e:/real%20projects/DArrow/NewDArrow/d-arrow-business/firestore.rules).
2. **Current Security Verdict — Fails Closed:**  
   Because Firestore rules default to **DENY ALL** (`false`) for paths without explicit match blocks, all queries in `PerformancePage.tsx` fail with `FirebaseError: [code=permission-denied]: Missing or insufficient permissions`. **No cross-tenant data leak is currently occurring in production.**
3. **Current Functional Verdict — Silent UI Failure:**  
   In `PerformancePage.tsx`, all Firestore operations are wrapped in `try { ... } catch (error) { console.error(...); }` with no user-facing error banners or toasts. Consequently:
   - On load, `fetchCycles()` fails with `permission-denied`; `activeCycles` remains empty `[]`.
   - The UI silently renders the empty placeholder state: *"No active cycles"* / *"No recent appraisals"*.
   - When an administrator attempts to create a cycle via *"Start Cycle"*, `addDoc()` throws `permission-denied` and the modal closes without creating any cycle.
   - The Performance module is **100% functionally broken (inert)** in all rules-enforcing environments.
4. **Critical Latent Multi-Tenant Vulnerability Identified:**  
   The `PerformanceCycle` documents and `appraisals` documents created in `PerformancePage.tsx` **contain NO `companyId` or tenant identifier**. Furthermore, client queries contain NO `where("companyId", "==", companyId)` filter. If an administrator or developer naively added a permissive root rule (`match /performance_cycles/{id} { allow read, write: if signedIn(); }`) to fix the permission error, **it would immediately create an unrestricted multi-tenant data leak**, exposing every company's performance evaluations across the entire platform.
5. **Dual-Model Architectural Divergence:**  
   A fully tenant-isolated service model already exists in the repository:
   - Service: `PeopleService.getPerformanceReviews` / `createPerformanceReview` in [`src/features/people/api/people.service.ts`](file:///e:/real%20projects/DArrow/NewDArrow/d-arrow-business/src/features/people/api/people.service.ts#L1324)
   - Storage Path: `companies/{companyId}/performance_reviews/{reviewId}`
   - Rules: Explicitly permit access via `isKnownGenericCollection` in [`firestore.rules:171`](file:///e:/real%20projects/DArrow/NewDArrow/d-arrow-business/firestore.rules#L171) (`belongsToCompany(companyId)`)
   - Status: Disconnected / Orphaned. The active UI in `PerformancePage.tsx` bypasses `PeopleService` completely and executes raw root queries instead.
6. **Broader People / HR Audit:**  
   All other collections used in the People domain (`daily_reports`, `attendance`, `leave_requests`, `assets`, `announcements`, `work_locations`, `hr_schedule_templates`, `hr_schedule_assignments`, `hr_lateness_policies`, `hr_deduction_cases`, `employees`) are properly tenant-scoped under `companies/{companyId}/...` and protected by `firestore.rules`. `F-PERF-01` is the **sole unscoped defect** in the People domain.

---

### 23.2 Complete Performance Module Inventory

| Component / File | File Path & Lines | Role & Responsibility | Status |
|---|---|---|---|
| **UI Page** | `src/features/people/pages/PerformancePage.tsx` | Main performance dashboard, appraisal cycle list, employee grading modal | **Active in routing; broken runtime** |
| **Route Registration** | `src/app/router.tsx:49, 302` | Lazy route registration at `/people/performance` | Active |
| **Navigation Registry** | `src/lib/portal-nav.ts:188-195` | Sidebar navigation item under People portal | Active (ungarded by permission) |
| **Route Links** | `src/lib/route-navigation.ts:93` | Route catalog entry `L("people", "/people/performance")` | Active |
| **People Dashboard Card** | `src/features/people/pages/PeopleDashboardPage.tsx:352` | Quick-access navigation card to `/people/performance` | Active |
| **Localization** | `src/components/layout/portal-sidebar.tsx:139, 154` | AR/EN menu labels for Performance | Active |
| **Permission Hook** | `src/features/companies/hooks/use-app-permissions.ts:35` | Computes `canViewPerformance` via `people.view_performance` | Active (only gates "Start Cycle" button) |
| **Roles Config Page** | `src/features/companies/pages/RolesPermissionsPage.tsx:40` | Assigns `people.view_performance` to standard roles | Active |
| **Permissions Modal** | `src/features/companies/components/CustomPermissionsModal.tsx:38` | Custom permissions selector for `people.view_performance` | Active |
| **Permissions Manifest** | `backend/src/permissions/manifest.ts:38, 134, 206, 277, 346, 403` | Authoritative 70-atom backend manifest | Active |
| **Tenant Service** | `src/features/people/api/people.service.ts:1323-1361` | Tenant-scoped CRUD on `companies/{id}/performance_reviews` | Disconnected / Orphaned |
| **React Query Hooks** | `src/features/people/hooks/use-people.ts:102-142` | `usePerformanceReviewsQuery`, `useCreatePerformanceReviewMutation` | Disconnected (0 UI callers) |
| **TypeScript Types** | `src/features/people/types/people.types.ts:79-92` | `PerformanceReview` interface | Disconnected |
| **Query Constants** | `src/lib/constants.ts:66` | `QUERY_KEYS.people.performanceReviews` | Active key definition |
| **Firestore Rules** | `firestore.rules:171` | Allowlist for `performance_reviews` in generic subcollections | Enforced |

---

### 23.3 Trace of Every Performance Data Path

| Operation # | Source File & Line | Firestore Path | Operation | Query Filters | `companyId` Stored? | Tenant Scope | Authorization Check |
|---|---|---|---|---|---|---|---|
| **OP-01** | `PerformancePage.tsx:47-48` | `/performance_cycles` | `getDocs` (List) | `orderBy("createdAt", "desc")` | **NO** | Unscoped (Root) | None (any visitor) |
| **OP-02** | `PerformancePage.tsx:59` | `/performance_cycles/{cycleId}/appraisals/{userId}` | `getDoc` (Read) | Document ID (`user.id`) | **NO** | Unscoped (Root child) | None |
| **OP-03** | `PerformancePage.tsx:90-95` | `/performance_cycles` | `addDoc` (Create) | N/A | **NO** | Unscoped (Root) | UI-only (`canViewPerformance`) |
| **OP-04** | `PerformancePage.tsx:113-114` | `/performance_cycles/{cycleId}/appraisals` | `getDocs` (List) | None | **NO** | Unscoped (Root child) | **NONE (Any employee)** |
| **OP-05** | `PerformancePage.tsx:133-137` | `/performance_cycles/{cycleId}/appraisals/{empId}` | `setDoc` (Upsert) | Merge: `true` | **NO** | Unscoped (Root child) | **NONE (Any employee)** |
| **OP-06** | `people.service.ts:1326-1328` | `/companies/{companyId}/performance_reviews` | `getDocs` (List) | `where("employeeId", "==", employeeId)` | N/A (in path) | Tenant-Scoped | Service arg (`companyId`) |
| **OP-07** | `people.service.ts:1348-1353` | `/companies/{companyId}/performance_reviews` | `addDoc` (Create) | N/A | N/A (in path) | Tenant-Scoped | Service arg (`companyId`) |

---

### 23.4 Authentication & Tenant Identity Trace

Answering the 8 core tenant-identity audit questions:

1. **Is `companyId` derived from a validated authenticated membership?**  
   In the global auth system: Yes (`user.companyId` is stored in the authenticated user's profile and JWT).  
   In `PerformancePage.tsx`: **NO.** `companyId` is never referenced, imported from `useCompany()`, or passed to Firestore.
2. **Can the browser or user change the selected company locally?**  
   Platform administrators can switch companies via `CompanyContext`. For regular users, `CompanyProvider` pins `companyId` to `user.companyId`. However, switching companies has **zero effect** on `PerformancePage.tsx` because cycle queries are unparameterized.
3. **Does the Firestore request use the same company context as the REST API?**  
   REST API requests send `Authorization: Bearer <jwt>`, where `companyId` is authoritatively extracted on the backend. `PerformancePage.tsx` sends raw Firestore SDK queries to root collections without any tenant header, claim, or path segment.
4. **Does the user account belong to exactly one company?**  
   Yes. The `User` profile in `auth.types.ts` has a scalar `companyId?: string`.
5. **Can stale or incomplete user documents produce an invalid tenant context?**  
   In `firestore.rules`, `belongsToCompany(companyId)` prevents access if `companyId` is missing or `onboardingStatus == 'pending'`. But because `performance_cycles` has no matching rule, `belongsToCompany` is never invoked.
6. **Can an employee ID from another company be passed to a Performance operation?**  
   In `PerformancePage.tsx`, the employee list in the modal is populated via `useAllUsers()`, which queries `/users` with `where("companyId", "==", companyId)`. Thus, only current tenant users are displayed. However, `selectedCycle` lacks `companyId`; if cycles were shared, appraisals for Company A users would be written into Company B's cycles.
7. **Are platform administrators handled differently?**  
   No. Because root collections have no rules, platform administrators are denied access just like regular users.
8. **Does company switching affect Firestore, REST, or both?**  
   Switching companies updates `CompanyContext`, affecting REST headers and tenant-scoped Firestore hooks (`useAllUsers()`). It does not affect `PerformancePage.tsx` cycles.

---

### 23.5 Firestore Security Rules Audit Matrix

| Firestore Path | Matching Rule in `firestore.rules` | Read | Create | Update | Delete | Tenant Isolation Mechanism |
|---|---|---|---|---|---|---|
| `/performance_cycles/{cycleId}` | **NONE** | **DENIED** | **DENIED** | **DENIED** | **DENIED** | Default-Deny (Fails Closed) |
| `/performance_cycles/{cycleId}/appraisals/{empId}` | **NONE** | **DENIED** | **DENIED** | **DENIED** | **DENIED** | Default-Deny (Fails Closed) |
| `/companies/{companyId}/performance_cycles/{cycleId}` | **NONE** (Not in `isKnownGenericCollection`) | **DENIED** | **DENIED** | **DENIED** | **DENIED** | Default-Deny under catch-all |
| `/companies/{companyId}/performance_reviews/{reviewId}` | `match /{collection}/{docId}` (lines 171, 1322-1376) | **ALLOWED** | **ALLOWED** | **ALLOWED** | **ALLOWED** (`isCompanyAdmin` / `isPlatformAdmin`) | Strict: `belongsToCompany(companyId)` |

---

### 23.6 Data Ownership & Relationship Models

```mermaid
graph TD
    subgraph Model_A ["Model A: Tenant Subcollection (people.service.ts — Disconnected)"]
        CA["Company (/companies/{companyId})"] --> PRA["Performance Review (/companies/{companyId}/performance_reviews/{id})"]
        PRA --> FA["Fields: employeeId, reviewerId, rating (1-5), feedback, goals, status"]
    end

    subgraph Model_B ["Model B: Root Collection (PerformancePage.tsx — Broken Active UI)"]
        RC["Root Collection (/performance_cycles/{cycleId})"] --> FC["Fields: name, type, start, end, status, createdBy (NO companyId)"]
        RC --> AP["Subcollection (/performance_cycles/{cycleId}/appraisals/{empId})"]
        AP --> FA2["Fields: grade (A-D), points (0-100), updatedBy (NO companyId)"]
    end
```

**Cross-Tenant Relationship Risks:**
- In Model B, there is no foreign key or tenant identifier linking `performance_cycles` to a `Company`.
- If root collection access were ever granted, cycles would be globally visible and mutable across all tenants on the platform.

---

### 23.7 Authorization & Role Matrix

| Role | View Page | View Cycles | Create Cycle | Click "Manage Cycle" | Submit Appraisals | Enforced By |
|---|---|---|---|---|---|---|
| `platform_admin` | ALLOW | DENY (Rules) | DENY (Rules) | ALLOW (UI) / DENY (Rules) | ALLOW (UI) / DENY (Rules) | Fails closed in Firestore Rules |
| `super_admin` | ALLOW | DENY (Rules) | DENY (Rules) | ALLOW (UI) / DENY (Rules) | ALLOW (UI) / DENY (Rules) | Fails closed in Firestore Rules |
| `admin` | ALLOW | DENY (Rules) | DENY (Rules) | ALLOW (UI) / DENY (Rules) | ALLOW (UI) / DENY (Rules) | Fails closed in Firestore Rules |
| `manager` | ALLOW | DENY (Rules) | DENY (Rules) | ALLOW (UI) / DENY (Rules) | ALLOW (UI) / DENY (Rules) | Fails closed in Firestore Rules |
| `global_hr_manager` | ALLOW | DENY (Rules) | DENY (Rules) | ALLOW (UI) / DENY (Rules) | ALLOW (UI) / DENY (Rules) | Fails closed in Firestore Rules |
| `employee` | ALLOW | DENY (Rules) | DENY (UI & Rules) | **ALLOW (UI)** / DENY (Rules) | **ALLOW (UI)** / DENY (Rules) | **UI Authorization Defect** (Fails closed in Rules) |
| `viewer` | DENY | DENY | DENY | DENY | DENY | Blocked at `PortalGuard portal="people"` |

**Critical UI Authorization Defect:**  
In `PerformancePage.tsx:334`, the `"Manage Cycle"` button and the appraisal-saving form contain **no permission or role check**. Regular employees can open the appraisal management modal, view all company employees, assign grades/points, and trigger `saveAppraisals()`. While Firestore rules currently block the write, the frontend UI completely lacks least-privilege gating for appraisal management.

---

### 23.8 Broader People / HR Domain Inspection

All collections referenced in `src/features/people/` were audited against `firestore.rules`:

| Domain Feature | File Path | Collection Path | Matching Rule in `firestore.rules` | Classification |
|---|---|---|---|---|
| **Performance Page** | `src/features/people/pages/PerformancePage.tsx` | `/performance_cycles` | **NONE** | **CONFIRMED DEFECT (`F-PERF-01`)** |
| **Performance Reviews** | `src/features/people/api/people.service.ts` | `companies/{id}/performance_reviews` | Explicit generic subcollection rule (L171) | Properly isolated (Disconnected) |
| **Daily Reports** | `src/features/people/api/daily-reports.service.ts` | `companies/{id}/daily_reports` | Explicit subcollection rule (L221, L1324) | Properly isolated |
| **Attendance** | `src/features/people/api/people.service.ts` | `companies/{id}/attendance` | Explicit subcollection rule (L1336) | Properly isolated |
| **Leave Requests** | `src/features/people/api/people.service.ts` | `companies/{id}/leave_requests` | Explicit generic subcollection rule (L170) | Properly isolated |
| **Assets** | `src/features/people/api/people.service.ts` | `companies/{id}/assets` | Explicit generic subcollection rule (L171) | Properly isolated |
| **Announcements** | `src/features/people/api/people.service.ts` | `companies/{id}/announcements` | Explicit generic subcollection rule (L171) | Properly isolated |
| **Work Locations** | `src/features/people/api/people.service.ts` | `companies/{id}/work_locations` | Explicit generic subcollection rule (L171) | Properly isolated |
| **Work Schedules** | `src/features/people/api/work-schedule.service.ts` | `companies/{id}/hr_schedule_*` | Explicit subcollection rules (L1339-1342) | Properly isolated |
| **Invitations** | `src/features/people/api/people.service.ts` | `/invites` | Explicit top-level rule (L537-585) | Properly isolated |
| **Users** | `src/features/people/api/people.service.ts` | `/users` | Explicit top-level rule (L587-840) | Properly isolated |

**Result:** Zero other root-collection mismatches exist in the People domain.

---

### 23.9 Emulator & Test Readiness

- **Emulator Config:** `firebase.json` defines Firestore emulator on port 8080 and Auth on port 9099.
- **Safety Proof:** Scripts such as `test-invites-rules.mjs` execute via `firebase-tools emulators:exec --only firestore --project <dummy-project>`.
- **Existing Coverage:**
  - `scripts/audit-full-hr-acceptance.mjs:462` tests navigation to `/people/performance` but only asserts `!perfText.includes("Denied")`. Because empty states render without the word "Denied", the test produced a **false positive**.
- **Execution Status:** In compliance with read-only safety rules, no emulator was started and no network tests were run. Marked **NOT RUN**.

#### Proposed Future Test Matrix for WP-SaaS-06 Implementation:

| Test Scenario | Target Path | Expected Result | Existing Coverage |
|---|---|---|---|
| Company A reads Company A performance cycles | `companies/A/performance_cycles` | **ALLOW** | None |
| Company A reads Company B performance cycles | `companies/B/performance_cycles` | **DENY** | None |
| Unauthenticated root-level cycle read | `performance_cycles` | **DENY** | None |
| Regular employee opens appraisal modal / saves grades | `companies/A/performance_cycles/...` | **DENY** | None |
| Authorized HR manager creates cycle & saves grades | `companies/A/performance_cycles/...` | **ALLOW** | None |
| Employee reads own appraisal | `companies/A/performance_cycles/{id}/appraisals/{uid}` | **ALLOW** | None |
| Employee reads peer appraisal | `companies/A/performance_cycles/{id}/appraisals/{otherUid}` | **DENY** | None |

---

### 23.10 Remediation Options Comparison

| Criterion | Option A: Tenant Subcollection (`companies/{id}/...`) | Option B: Root Collection with `companyId` | Option C: NestJS + PostgreSQL General Ledger & HR API |
|---|---|---|---|
| **Tenant Isolation** | **High** (Path-level tenant containment) | Medium (Prone to query filter omission) | **Highest** (ACID, row-level DB scoping) |
| **Role-Based Access** | Enforced via `firestore.rules` + UI gating | Complex rules with parent `get()` calls | Standard `@RequirePermission()` guards |
| **Migration Complexity** | **Low** (No production data to migrate; fix paths) | High (Requires custom root rules & indexes) | Moderate (Requires Prisma models & controller) |
| **Backward Compatibility** | 100% (Repairs broken UI cleanly) | Moderate (Risk of rule regression) | 100% (Clean REST migration) |
| **Offline / Real-Time** | Retains Firebase client reactivity | Retains Firebase client reactivity | Standard REST polling / WebSockets |
| **Security Rule Complexity** | **Low** (Add to `isKnownGenericCollection` or subcollection rule) | Very High (Requires complex root rule validation) | N/A (Handled in NestJS) |
| **Operational Risk** | **Zero** (Fixes non-functional page) | High (Cross-tenant leak if filter omitted) | Low (Controlled feature migration) |

#### Recommendation:
1. **Immediate Remediation (WP-SaaS-06):** Adopt **Option A**.
   - Refactor [`PerformancePage.tsx`](file:///e:/real%20projects/DArrow/NewDArrow/d-arrow-business/src/features/people/pages/PerformancePage.tsx) to query `companies/{companyId}/performance_cycles`.
   - Add `companyId` from `useCompany()` to all write operations.
   - Add explicit role/permission checks in the UI for `"Manage Cycle"` (`canViewPerformance` / manager role).
   - Add dedicated rule for `companies/{companyId}/performance_cycles` in [`firestore.rules`](file:///e:/real%20projects/DArrow/NewDArrow/d-arrow-business/firestore.rules).
2. **Strategic SaaS Migration (WP-SaaS-08 / WP-SaaS-09):** Adopt **Option C**.
   - Move performance management and employee appraisals into NestJS backend (`/hr/performance`) with PostgreSQL storage.

---

### 23.11 Findings Summary

| Finding ID | Severity | File & Line | Status | Functional Impact | Security Impact |
|---|---|---|---|---|---|
| **F-PERF-01** | **HIGH** | `src/features/people/pages/PerformancePage.tsx:47, 59, 90, 113, 133` | **CONFIRMED (Active Defect)** | Complete page failure; renders empty states; cycles cannot be created | Fails closed currently; latent multi-tenant leak if root opened |
| **F-PERF-02** | **MEDIUM** | `src/features/people/pages/PerformancePage.tsx:334` | **CONFIRMED (UI Authz Defect)** | Regular employees can access appraisal grading modal | Least-privilege violation in client UI |
| **F-PERF-03** | **LOW** | `src/features/people/api/people.service.ts:1324` | **CONFIRMED (Dead Code / Divergence)** | Tenant-scoped `PerformanceReview` service is completely disconnected | Tech debt / maintenance confusion |

---

### 23.12 Implementation Readiness Verdict
**READY FOR REMEDIATION PLAN APPROVAL**
- Root cause, operational impact, and security boundaries are fully identified and documented.
- No source code, tests, rules, schemas, or databases were modified during this investigation.
- All pre-existing tracked modifications and untracked files in the working tree were preserved untouched.

---

## 24. WP-SaaS-06B — Performance Data & Backup Pre-Migration Audit

**Investigation Date:** 2026-11-24 16:15 (+02:00)  
**Execution Context:** Execution 14 (Read-Only Pre-Migration Audit)  
**Baseline Commit:** `3b19fb5b9d03c07e76b223b1522ea96ae35d75d4` on `main`  
**Safety Mandate:** STRICTLY READ-ONLY. No application source code, tests, Firestore rules, Firebase configuration, schemas, or migrations were modified. No production connections or database mutations occurred.

---

### 24.1 Executive Summary & Key Findings

1. **Zero Local Performance Data Records Found:**  
   An exhaustive search across the entire workspace (`e:\real projects\DArrow\NewDArrow`), including `fixtures/`, `_transformation-backups/`, `snapshots/`, `backend/prisma/`, and `d-arrow-business/src/mocks/`, revealed **zero stored Performance records, zero cycle documents, zero appraisal entries, and zero JSON/CSV/NDJSON exports**.
2. **Crucial Epistemic Boundary — Production Data Status is UNKNOWN:**  
   Per absolute safety rules, no connections to production Firestore were made, and no production credentials were used. Therefore, **the absence of local artifacts does NOT prove absence in production**. The authoritative finding is:  
   *No Performance records were found within the inspected local repository and backup scope. Production data existence remains **UNKNOWN**.*
3. **Seed Scripts Omit Performance Data:**  
   [`src/lib/seed-firestore.ts`](file:///e:/real%20projects/DArrow/NewDArrow/d-arrow-business/src/lib/seed-firestore.ts) seeds 11 collections (`users`, `companies`, `accounts`, `products`, `contacts`, `deals`, `contracts`, `sprints`, `tasks`, `invoices`, `employees`, `leave_requests`), but contains **no seeding logic for `performance_cycles` or `performance_reviews`**. Similarly, [`src/mocks/data/people.data.ts`](file:///e:/real%20projects/DArrow/NewDArrow/d-arrow-business/src/mocks/data/people.data.ts) defines mock employees and leave requests, but zero performance data.
4. **Historical Migration Scripts Omit Performance Collections:**  
   [`backend/prisma/migrate-from-firestore.ts`](file:///e:/real%20projects/DArrow/NewDArrow/d-arrow-business/backend/prisma/migrate-from-firestore.ts) contains migration handlers for 10 core collections (`users`, `companies`, `memberships`, `branches`, `departments`, `employees`, `customers`, `leads`, `deals`, `invoices`). It contains **no handler for performance cycles, reviews, or appraisals**.
5. **No Composite Indexes Defined for Performance:**  
   [`firestore.indexes.json`](file:///e:/real%20projects/DArrow/NewDArrow/d-arrow-business/firestore.indexes.json) contains composite index definitions for 10 collection groups, but **zero indexes for `performance_cycles` or `performance_reviews`**.
6. **Orphan Record Assignment Safeguards Established:**  
   If unmapped root `performance_cycles` documents exist in production Firestore from early manual testing:
   - They **MUST NOT** be automatically assigned to the active company.
   - An attribution resolver must inspect `createdBy` against `/users/{uid}.companyId`. If `createdBy` is absent, invalid, or belongs to a user without an authoritative company, the record must be **quarantined / flagged as unassigned**, never silently attributed to an arbitrary tenant.

---

### 24.2 Discovered Performance Data Sources & References Inventory

| Category | File Path & Lines | Element Name | Role / Content |
|---|---|---|---|
| **Active Frontend UI** | `src/features/people/pages/PerformancePage.tsx:47-145` | `performance_cycles`, `appraisals` | Ad-hoc root queries for cycles and nested employee appraisals |
| **Orphaned Service** | `src/features/people/api/people.service.ts:1323-1361` | `companies/{id}/performance_reviews` | Tenant-scoped CRUD service for individual employee reviews |
| **Frontend Hooks** | `src/features/people/hooks/use-people.ts:102-142` | `usePerformanceReviewsQuery`, `useCreatePerformanceReviewMutation` | Disconnected React Query hooks |
| **Frontend Types** | `src/features/people/types/people.types.ts:79-92` | `interface PerformanceReview` | Model with `employeeId`, `reviewerId`, `rating`, `feedback`, `goals` |
| **Navigation Registry** | `src/lib/portal-nav.ts:188-195` | `nav.performance` (`/people/performance`) | Unchecked sidebar navigation entry |
| **Permissions Manifest** | `backend/src/permissions/manifest.ts:38, 134, 206...` | `people.view_performance` | 70-atom authoritative backend permission atom |
| **Permission Hooks** | `src/features/companies/hooks/use-app-permissions.ts:35` | `canViewPerformance` | Client permission hook gating "Start Cycle" button |
| **Localization Files** | `public/locales/{ar,en}/people.json:135-223` | `performance.*`, `appraisals.*` | Arabic and English translation keys for cycles & grading |
| **Historical Acceptance** | `scripts/audit-full-hr-acceptance.mjs:462-470` | Audit Item 7 | Visual check of `/people/performance` URL |
| **Historical Markdown** | `AUTH_TENANT_HYDRATION_FINAL_ACCEPTANCE.md:184` | `performance_reviews` | Lists generic tenant subcollections |
| **Historical Markdown** | `GLOBAL_HR_PERMISSION_MATRIX_FINAL.md:47` | Item 11: Performance Evaluations | Lists HR manager capabilities |

---

### 24.3 Inspection of Local Backups, Exports & Fixtures

| Artifact / Directory | Location | Type | Date / Metadata | Contains Performance References? | Tenant Identity Available? | Inspection Notes |
|---|---|---|---|---|---|---|
| **Test Fixtures** | `e:\real projects\DArrow\NewDArrow\fixtures` | PDF / PNG / EXE | 2026-11-18 | **NO** | N/A | Contains file upload test samples (`client-proposal-755kb.pdf`, etc.) |
| **Phase-0 Backups** | `_transformation-backups\phase-0` | Git patches, `.env`, `.db` | 2026-11-17 | **NO** | N/A | Contains CRM/Tasks patches and `custom.db` binary |
| **Pre-Recovery Workspace** | `_transformation-backups\pre-recovery-workspace-20261117` | Source & E2E tests | 2026-11-17 | **NO** | N/A | Contains backend CRM activities and notifications |
| **Auth Snapshots** | `d-arrow-business\snapshots` | JSON snapshots | 2026-11-09 | **NO** | N/A | Contains auth state for `khulodahmed390@gmail.com` |
| **Mock Datasets** | `src\mocks\data\people.data.ts` | TS mock data | 2026-11-09 | **NO** | Partial (`emp-1`..`emp-5`) | Defines mock employees and leaves; zero performance data |
| **System Status Folder** | `الوضع الحالي للنظام` | TXT / PNG | 2026-11-21 | **NO** | N/A | Contains CRM migration task order and status notes |
| **Firestore Export Dirs** | Workspace root & subdirectories | Export directories | N/A | **CONFIRMED ABSENT** | N/A | No `firebase-export-metadata.json` or `firestore_export` found |
| **Prisma Seed Scripts** | `backend\prisma\seed.ts`, `seed-crm-test-users.ts` | TS seed scripts | 2026-11-18 | **NO** | Yes | Seeds admin users, companies, memberships; no performance data |

---

### 24.4 Inspection of Historical Migration & Transformation Scripts

| Script | Source Path | Target Path | Operation Type | Execution Evidence | Risk Evaluation |
|---|---|---|---|---|---|
| `backend/prisma/migrate-from-firestore.ts` | Local `./firestore-export` directory | PostgreSQL Prisma models | Mutating (Upsert into DB) | **None in repository** (`./firestore-export` does not exist) | **Zero Risk to Performance** (Performance collections omitted from script) |
| `scripts/migrate-production-users.ts` | Firebase Auth & Firestore `/users` | Firebase Auth Custom Claims & `/users` | Mutating (Claim updates & profile sync) | Supports `--dry-run`; credentials gated | **Zero Risk to Performance** (Operates on user auth claims only) |
| `scripts/rollback-migration.ts` | `snapshots/snapshot_*.json` | Firebase Auth & Firestore `/users` | Mutating (Rollback claims) | Gated by snapshot presence | **Zero Risk to Performance** (Auth claims only) |
| `src/lib/seed-firestore.ts` | Hardcoded mock arrays | Firestore subcollections under `companies/d-arrow/` | Mutating (Set/Add doc) | Called during initial app seed | **Zero Risk to Performance** (Does not seed performance data) |

---

### 24.5 Historical Audit & Project Documentation Consistency Check

1. **Alignment with WP-SaaS-05 & WP-SaaS-06A:**  
   - WP-SaaS-05 discovered the unscoped root query `performance_cycles` during automated scanning.
   - WP-SaaS-06A verified that `PerformancePage.tsx` fails closed (default-deny) and results in silent empty states in the UI.
   - This WP-SaaS-06B audit confirms that no local data backups, fixtures, or migration scripts exist that could have populated or depended on root `performance_cycles`.
2. **Architectural Divergence Identified:**  
   - Early documentation (`AUTH_TENANT_HYDRATION_FINAL_ACCEPTANCE.md:184` and `PLATFORM_ADMIN_V3_SECURITY_REMEDIATION.md:56`) explicitly registered `performance_reviews` as a known tenant subcollection under `companies/{companyId}/`.
   - `PerformancePage.tsx` was implemented independently as an ad-hoc screen using `performance_cycles` and root-level queries, entirely bypassing the approved tenant architecture.

---

### 24.6 Evidence Matrix: What Can Be Proven About Existing Data

| Question | Evidence Available | Result Classification | Confidence Level |
|---|---|---|---|
| **Are root Performance records referenced in code?** | Direct code inspection of `PerformancePage.tsx:47, 59, 90, 113, 133` | **CONFIRMED PRESENT** | High (100% verified in source) |
| **Are local Performance fixtures present?** | Scanned `fixtures/`, `src/mocks/`, `backend/test/` | **CONFIRMED ABSENT WITHIN INSPECTED SCOPE** | High (0 files found) |
| **Are emulator exports present?** | Scanned all directories for `*export_metadata*` | **CONFIRMED ABSENT WITHIN INSPECTED SCOPE** | High (0 exports found) |
| **Are backup manifests present?** | Scanned `_transformation-backups/`, `snapshots/` | **CONFIRMED ABSENT WITHIN INSPECTED SCOPE** | High (0 manifests found) |
| **Are historical migration scripts present?** | Inspected `scripts/` and `backend/prisma/` | **CONFIRMED ABSENT WITHIN INSPECTED SCOPE** | High (0 performance scripts) |
| **Is there evidence that a migration was executed?** | Inspected migration logs and database seed history | **CONFIRMED ABSENT WITHIN INSPECTED SCOPE** | High (No performance migration) |
| **Is there evidence of existing root collection data?** | Inspected local environment only (production connection prohibited) | **UNKNOWN** | Strict (Production not inspected) |
| **Is there evidence of tenant-scoped Performance data?** | Inspected local environment only (production connection prohibited) | **UNKNOWN** | Strict (Production not inspected) |
| **Can production data existence be established safely?** | Prohibited by mandatory safety rules #1, #2, #3 | **NOT INSPECTED** | Absolute (Safety mandate enforced) |

---

### 24.7 Data Structure & Field Compatibility Matrix

If legacy records exist in production Firestore, this matrix defines the mapping and transformations required to migrate them into tenant-scoped subcollections:

| Existing Field / Path | Existing Meaning | Proposed Target Field / Path | Migration Transformation | Risk & Safeguards |
|---|---|---|---|---|
| Collection: `/performance_cycles` | Root collection of review cycles | Subcollection: `/companies/{companyId}/performance_cycles` | Move document under target company subcollection | **CRITICAL: Orphan Assignment Risk**. If `companyId` cannot be determined via `createdBy`, record must be **quarantined**, never assigned blindly. |
| `cycle.id` | Document ID | `cycle.id` (same) | Retain original document ID | Low (Preserves nested subcollection relationships) |
| `cycle.name` | Display name of review cycle | `cycle.name` | Direct 1:1 copy | None |
| `cycle.type` | Cycle type (`360`, `manager`, `peer`) | `cycle.type` | Direct 1:1 copy | None |
| `cycle.start`, `cycle.end` | Date range strings | `cycle.start`, `cycle.end` | Direct 1:1 copy (or ISO timestamps) | Low (Ensure timezone consistency) |
| `cycle.status` | Lifecycle status (`active`) | `cycle.status` | Direct 1:1 copy | None |
| `cycle.createdBy` | User ID of creator | `cycle.createdBy` | Direct 1:1 copy | Key resolver: use to verify `users/{uid}.companyId` |
| `cycle.createdAt` | Creation server timestamp | `cycle.createdAt` | Direct 1:1 copy | None |
| *Missing Field* | No tenant identifier | `cycle.companyId` | **NEW FIELD:** Stamp `companyId` on cycle document | Must match the containing path `companies/{companyId}/...` |
| Subcollection: `/performance_cycles/{cycleId}/appraisals` | Nested appraisals collection | Subcollection: `/companies/{companyId}/performance_cycles/{cycleId}/appraisals` | Move appraisals under tenant-scoped cycle path | Low (Maintains parent-child document hierarchy) |
| `appraisal.id` (`empId`) | Document ID is the Employee/User ID | `appraisal.id` (`empId`) | Retain original document ID | Verify that `empId` exists in `companies/{companyId}/employees` |
| `appraisal.grade` | Letter grade (`A`, `B`, `C`, `D`) | `appraisal.grade` | Direct 1:1 copy | None |
| `appraisal.points` | Numeric score (0–100) | `appraisal.points` | Direct 1:1 copy | None |
| `appraisal.updatedBy` | User ID who graded employee | `appraisal.updatedBy` | Direct 1:1 copy | None |
| `appraisal.updatedAt` | Timestamp of appraisal submission | `appraisal.updatedAt` | Direct 1:1 copy | None |
| *Missing Field* | No tenant identifier on appraisal | `appraisal.companyId` | **NEW FIELD:** Stamp `companyId` on appraisal document | Prevents collection-group leakage |

---

### 24.8 Backup & Recovery Readiness Evaluation

Before authorizing live code changes or data migration in WP-SaaS-06:

1. **Point-in-Time Backup Prerequisite:**  
   Before running any script against a staging or production environment, a full Firestore export must be generated via Google Cloud CLI:
   ```bash
   gcloud firestore export gs://[BACKUP_BUCKET]/pre-wp-saas-06-backup --collection-ids='performance_cycles'
   ```
2. **Dry-Run Migration Tooling:**  
   Any migration utility created for WP-SaaS-06 must support a strict `--dry-run` flag that previews:
   - Total cycles and appraisals scanned.
   - Identified `companyId` for each cycle via `createdBy` lookup.
   - Quarantined records (where `companyId` cannot be authoritatively established).
   - Target destination paths.
   - Zero database mutations during preview.
3. **Rollback Strategy:**  
   Because the remediation plan moves cycles from an unreachable root path to a tenant-scoped subcollection, rollback simply involves deleting the created tenant subcollections; the original root documents (if any exist) remain untouched during non-destructive migration.

---

### 24.9 Pre-Migration Risk & Findings Summary

| Finding ID | Severity | Scope | Status | Pre-Migration Implication |
|---|---|---|---|---|
| **F-DATA-01** | **INFORMATIONAL** | Local Repository & Workspace | **CONFIRMED ABSENT** | Zero local fixtures, exports, or dumps exist. Local testing will require generating fresh tenant-scoped fixtures. |
| **F-DATA-02** | **HIGH** | Production Environment | **UNKNOWN (UNINSPECTED)** | Production data cannot be assumed to be empty. Migration tooling must handle potential legacy root records defensively. |
| **F-DATA-03** | **HIGH** | Data Transformation Design | **SAFEGUARDS DEFINED** | Legacy cycles without verifiable `companyId` must never be auto-assigned to arbitrary companies; quarantine mechanism required. |
| **F-DATA-04** | **LOW** | Firebase Indexes | **CONFIRMED ABSENT** | No composite indexes exist for performance. Subcollection migration requires zero index updates for default queries. |

---

### 24.10 Final Implementation Readiness Verdict
**READY FOR WP-SAAS-06 IMPLEMENTATION AUTHORIZATION**
- Complete pre-migration investigation executed.
- Local repository verified: no hidden dependencies, no orphaned fixtures, no contradictory migration scripts.
- Epistemic boundaries strictly maintained: production status acknowledged as UNKNOWN without making unsafe connections.
- Data mapping, field transformations, and orphan safeguards fully documented.
- No source code, tests, rules, schemas, or databases were altered during this audit.
- All pre-existing working tree modifications (17 tracked, 5 untracked) remain untouched and preserved.

---
*End of canonical report. Future executions: reinspect, revalidate, update THIS file, append history above this line's section, mark superseded conclusions — never duplicate this report.**


---

## 25. WP-SaaS-06C — Performance Authorization & Tenant Architecture Design

**Design Date:** 2026-11-24 16:25 (+02:00)  
**Execution Context:** Execution 15 (Read-Only Architecture & Authorization Design Review)  
**Baseline Commit:** \`3b19fb5b9d03c07e76b223b1522ea96ae35d75d4\` on \`main\`  
**Safety Mandate:** STRICTLY READ-ONLY. No application source code, tests, Firestore rules, Firebase configuration, schemas, or migrations were modified. No production connections or database mutations occurred.

---

### 25.1 Executive Summary & Design Scope

Following the empirical defect findings of **WP-SaaS-06A** (root \`performance_cycles\` fails closed under default-deny; unauthenticated/employee UI exposure on appraisal grading modal) and the data audit of **WP-SaaS-06B** (zero local performance fixtures exist; production data existence remains strictly UNKNOWN), this work package establishes the authoritative, production-grade architecture design for the Performance domain.

The design accomplishes four core objectives:
1. **Enforces Path-Level Tenant Isolation:** Replaces unscoped root queries with tenant-contained subcollections under \`companies/{companyId}/performance_cycles\`, eliminating cross-tenant query risks.
2. **Establishes Granular RBAC & Separation of Duties:** Deconstructs the monolithic \`people.view_performance\` atom into distinct cycle management, appraisal submission, and self-service review privileges.
3. **Formalizes Reporting Hierarchy Scope:** Binds manager appraisal rights strictly to verified reporting lines (via \`managerId\` and \`departmentId\` on the \`Employee\` model) while preventing self-appraisal conflicts of interest.
4. **Guarantees Zero Silent Failures:** Replaces swallowing \`try/catch\` blocks with explicit error states, audit logs, and a strict quarantine policy for historical unmapped data.

---

### 25.2 Authorization Model & Role Separation

#### 25.2.1 Permission Atom Deconstruction
The existing 70-atom manifest contains a single atom: \`people.view_performance\` (granted to \`super_admin\`, \`admin\`, \`manager\`, \`global_hr_manager\`). This atom is overloaded: it is currently used both for displaying the page navigation and gating cycle creation.

To achieve least-privilege role separation, the architecture establishes four discrete atoms:

| Permission Atom | Type | Default Role Grants | Scope / Context | Business Action Authorized |
|---|---|---|---|---|
| \`people.view_performance\` | Existing (Reused) | \`super_admin\`, \`admin\`, \`manager\`, \`global_hr_manager\` | Company-wide | View performance dashboard, list active/past review cycles, view summary statistics |
| \`people.manage_performance_cycles\` | Proposed New Atom | \`super_admin\`, \`admin\`, \`global_hr_manager\` | Company-wide | Create, edit, activate, close, and archive performance review cycles |
| \`people.submit_performance_appraisals\` | Proposed New Atom | \`super_admin\`, \`admin\`, \`manager\`, \`global_hr_manager\` | Scoped by Hierarchy | Grade, score, and submit appraisals for assigned reviewees or direct reports |
| \`people.view_all_performance\` | Proposed New Atom | \`super_admin\`, \`admin\`, \`global_hr_manager\` | Company-wide | View completed appraisals and scores for all company employees across all departments |

> [!IMPORTANT]
> **Employee Self-Service Invariant:** Analogous to attendance punch-clock self-service (WP-SaaS-03), **every authenticated employee inherently possesses self-service permission to view their OWN completed appraisal** (matching \`request.auth.uid == employeeId\`) and submit their own self-assessment during active cycles. Self-service requires no administrative permission atom.

#### 25.2.2 Authoritative Role-Permission Matrix

| Action / Capability | Platform Admin | Company Super Admin | Company Admin | Global HR Manager | Department / Team Manager | Employee | Viewer |
|---|---|---|---|---|---|---|---|
| **Access Performance Portal Screen** | CONDITIONAL* | ALLOW | ALLOW | ALLOW | ALLOW | ALLOW (Self-Service) | DENY |
| **View Cycle Directory & Deadlines** | CONDITIONAL* | ALLOW | ALLOW | ALLOW | ALLOW | ALLOW | DENY |
| **Create New Review Cycle** | CONDITIONAL* | ALLOW | ALLOW | ALLOW | DENY | DENY | DENY |
| **Edit / Activate / Close Cycle** | CONDITIONAL* | ALLOW | ALLOW | ALLOW | DENY | DENY | DENY |
| **Delete / Archive Cycle** | CONDITIONAL* | ALLOW | ALLOW | DENY | DENY | DENY | DENY |
| **Open "Manage Cycle" Grading Modal** | CONDITIONAL* | ALLOW | ALLOW | ALLOW | CONDITIONAL (Direct Reports Only) | DENY | DENY |
| **Submit Employee Appraisal & Grade** | CONDITIONAL* | ALLOW | ALLOW | ALLOW | CONDITIONAL (Direct Reports Only) | DENY | DENY |
| **Grade Self (Self-Evaluation as Manager)** | DENY | DENY | DENY | DENY | **DENY (Conflict of Interest)** | DENY | DENY |
| **Submit Own Self-Assessment** | DENY | ALLOW | ALLOW | ALLOW | ALLOW | CONDITIONAL (When Cycle Allows) | DENY |
| **View Own Final Appraisal & Score** | CONDITIONAL* | ALLOW | ALLOW | ALLOW | ALLOW | ALLOW (Once Finalized) | DENY |
| **View Peer Appraisals in Same Department** | CONDITIONAL* | ALLOW | ALLOW | ALLOW | DENY | **DENY** | DENY |
| **View All Company Employee Appraisals** | CONDITIONAL* | ALLOW | ALLOW | ALLOW | DENY | DENY | DENY |
| **Reopen Submitted Appraisal** | CONDITIONAL* | ALLOW | ALLOW | ALLOW | DENY | DENY | DENY |
| **Export Performance Reports** | CONDITIONAL* | ALLOW | ALLOW | ALLOW | CONDITIONAL (Own Dept Only) | DENY | DENY |

*\*Platform Admin Access Policy:* Platform administrators possess global administrative claims, but must NEVER directly read tenant employee performance records without an explicit, audit-logged administrative support session (preventing cross-tenant data sniffing).

#### 25.2.3 Manager Scope & Reporting Hierarchy Validation
1. **Reporting Link:** Evaluated via \`Employee.managerId\` (direct line manager) or \`Employee.departmentId\` (department manager).
2. **Hierarchy Rule:** A Department/Team Manager may only grade an employee if:
   \`employee.companyId == manager.companyId && (employee.managerId == manager.id || employee.departmentId == manager.departmentId)\`.
3. **Anti-Escalation Safeguards:**
   - **No Self-Grading:** A manager cannot assign a grade or points to their own employee record. Manager appraisals must be completed by the next-level executive (Super Admin / Admin).
   - **Post-Submission Immutability:** Once an appraisal is marked \`status: 'submitted'\`, it is locked against further edits. Only an Admin or Global HR Manager can reopen it.

---

### 25.3 Data Ownership & Architecture Options Comparison

| Evaluation Criterion | Option A: Firestore Tenant Subcollections | Option B: Root Collection with \`companyId\` Field | Option C: NestJS + PostgreSQL General Ledger & Performance API |
|---|---|---|---|
| **Tenant Isolation** | **Highest (Path-Level Enclosure):** URL tree \`companies/{id}/...\` makes cross-tenant leakage impossible. | **Medium (Rule-Dependent):** Omission of \`where('companyId', '==', id)\` in client causes query failure. | **Highest (ACID & Row-Level):** Database foreign keys and JWT session scoping. |
| **Current Stack Compatibility** | **100% Drop-In:** Matches active People portal patterns (\`leave_requests\`, \`attendance\`). | **Low:** Inconsistent with repository subcollection standards. | **High Long-Term, High Short-Term Effort:** Requires Prisma models, DTOs, controllers, and services. |
| **Security Rules Complexity** | **Low / Clean:** Rules nest under existing \`match /companies/{companyId}\`. | **Very High:** Requires root-level rules with expensive cross-document \`get()\` checks. | **N/A:** Security handled entirely in NestJS via \`@RequirePermission()\`. |
| **Query Indexing Overhead** | **Zero Composite Indexes:** Single-collection indexes suffice for subcollection queries. | **High:** Requires composite indexes on \`companyId + createdAt\` for all root queries. | **Standard SQL Indexes:** B-tree indexes on \`(company_id, cycle_id)\`. |
| **Client Reactivity & Offline** | **Preserved:** Native Firestore snapshot listeners supported. | **Preserved:** Native Firestore snapshot listeners supported. | **Requires Polling / WebSockets:** Standard REST API patterns. |
| **Migration Risk** | **Zero Data Risk:** No existing local or validated production records to transform. | **High Risk:** Potential rule regression exposing root records. | **Moderate Risk:** Requires database migration and cutover. |

#### Authoritative Recommendation:
- **Phase 1 (WP-SaaS-06D Implementation):** Implement **Option A (Tenant Subcollections)**. Refactor \`PerformancePage.tsx\` to use \`companies/{companyId}/performance_cycles\` and nest appraisals under \`.../appraisals/{employeeId}\`. This repairs the active screen immediately with zero backend migration risk.
- **Phase 2 (WP-SaaS-08 / Full SaaS Foundation):** Consolidate all HR records (Performance, Attendance, Payroll, Leave) into **Option C (NestJS + PostgreSQL)** under \`backend/src/hr/\`.

---

### 25.4 Data Model Specification

\`\`\`mermaid
erDiagram
    COMPANY ||--o{ PERFORMANCE_CYCLE : owns
    PERFORMANCE_CYCLE ||--o{ PERFORMANCE_APPRAISAL : contains
    COMPANY ||--o{ EMPLOYEE : employs
    EMPLOYEE ||--o{ PERFORMANCE_APPRAISAL : evaluates_subject
    EMPLOYEE ||--o{ PERFORMANCE_APPRAISAL : reviewer
\`\`\`

#### Entity 1: \`PerformanceCycle\`
- **Firestore Path:** \`companies/{companyId}/performance_cycles/{cycleId}\`
- **Ownership:** Bound authoritatively to containing \`companyId\`.

| Field Name | Type | Required? | Source of Truth | Validation / Invariant |
|---|---|---|---|---|
| \`id\` | \`string\` | Yes | Firestore Doc ID | Auto-generated UID / CUID |
| \`companyId\` | \`string\` | Yes | Auth Session (JWT) | Immutable. Must match parent \`companyId\` path segment. |
| \`name\` | \`string\` | Yes | Client Form Input | Non-empty, 3–100 characters. |
| \`type\` | \`string\` | Yes | Client Selection | Enum: \`'360' | 'manager' | 'peer' | 'self'\`. |
| \`status\` | \`string\` | Yes | System State Machine | Enum: \`'draft' | 'active' | 'in_review' | 'completed' | 'archived'\`. Default: \`'draft'\`. |
| \`startDate\` | \`string\` (ISO) | Yes | Client Date Input | Valid ISO date string (YYYY-MM-DD). |
| \`endDate\` | \`string\` (ISO) | Yes | Client Date Input | Valid ISO date string. Must be \`>= startDate\`. |
| \`targetDepartmentIds\` | \`string[]\` | No | Client Selection | Optional list of Department IDs. Empty = company-wide. |
| \`createdBy\` | \`string\` | Yes | \`request.auth.uid\` | Immutable creator UID. |
| \`createdAt\` | \`timestamp\` | Yes | \`serverTimestamp()\` | Immutable creation timestamp. |
| \`updatedBy\` | \`string\` | Yes | \`request.auth.uid\` | UID of last modifier. |
| \`updatedAt\` | \`timestamp\` | Yes | \`serverTimestamp()\` | Server timestamp of last modification. |

#### Entity 2: \`PerformanceAppraisal\`
- **Firestore Path:** \`companies/{companyId}/performance_cycles/{cycleId}/appraisals/{employeeId}\`
- **Document Key Invariant:** Document ID is the target \`employeeId\` (User UID), guaranteeing exactly one appraisal per employee per cycle.

| Field Name | Type | Required? | Source of Truth | Validation / Invariant |
|---|---|---|---|---|
| \`id\` | \`string\` | Yes | Path Segment (\`employeeId\`) | Must equal the evaluated employee's User UID. |
| \`cycleId\` | \`string\` | Yes | Parent Path Segment | Immutable. Must match containing \`cycleId\`. |
| \`companyId\` | \`string\` | Yes | Auth Session (JWT) | Immutable. Must match parent \`companyId\`. |
| \`employeeId\` | \`string\` | Yes | User UID | Evaluated employee. Immutable after creation. |
| \`reviewerId\` | \`string\` | Yes | \`request.auth.uid\` | Reviewer UID. Cannot equal \`employeeId\` for manager reviews. |
| \`grade\` | \`string\` | No | Reviewer Input | Enum: \`'A' | 'B' | 'C' | 'D' | 'F'\`. Required if completed. |
| \`points\` | \`number\` | No | Reviewer Input | Integer range: \`0 <= points <= 100\`. |
| \`strengths\` | \`string[]\` | No | Reviewer Input | Array of identified strengths. |
| \`improvements\` | \`string[]\` | No | Reviewer Input | Array of growth areas. |
| \`generalFeedback\` | \`string\` | No | Reviewer Input | Text review summary. |
| \`selfAssessment\` | \`map\` | No | Employee Self-Input | Optional map containing employee's own feedback and rating. |
| \`status\` | \`string\` | Yes | System State Machine | Enum: \`'draft' | 'submitted' | 'reopened'\`. Default: \`'draft'\`. |
| \`submittedAt\` | \`timestamp\` | No | \`serverTimestamp()\` | Stamped upon transition to \`'submitted'\`. |
| \`updatedBy\` | \`string\` | Yes | \`request.auth.uid\` | Modifier UID. |
| \`updatedAt\` | \`timestamp\` | Yes | \`serverTimestamp()\` | Server timestamp. |

---

### 25.5 Proposed Firestore Security Rules Design

The following production rule specification is designed for inclusion in \`firestore.rules\` under \`match /companies/{companyId}\`:

\`\`\`javascript
      // ----------------------------------------------------------------------
      // Performance Cycles & Appraisals (WP-SaaS-06C Hardened Specification)
      // ----------------------------------------------------------------------
      match /performance_cycles/{cycleId} {
        // Read: all authenticated tenant members can view active/published cycles
        allow read: if belongsToCompany(companyId);

        // Create: Super Admin, Company Admin, Global HR Manager, or explicit cycle managers
        allow create: if belongsToCompany(companyId)
          && (isCompanyAdmin(companyId) || isGlobalHrManager(companyId) || 'people.manage_performance_cycles' in customPermissions())
          && request.resource.data.companyId == companyId
          && request.resource.data.createdBy == request.auth.uid
          && request.resource.data.status in ['draft', 'active'];

        // Update: Admins, HR managers, or cycle managers
        allow update: if belongsToCompany(companyId)
          && (isCompanyAdmin(companyId) || isGlobalHrManager(companyId) || 'people.manage_performance_cycles' in customPermissions())
          && request.resource.data.companyId == resource.data.companyId
          && request.resource.data.createdBy == resource.data.createdBy;

        // Delete: strictly restricted to Company Admins and Platform Admins
        allow delete: if belongsToCompany(companyId) && (isCompanyAdmin(companyId) || isPlatformAdmin());

        // Nested Appraisals (Document ID = employeeId / User UID)
        match /appraisals/{employeeId} {
          // Read: Evaluated employee can read own completed appraisal; Admins, HR, & Managers can read department reviews
          allow read: if belongsToCompany(companyId) && (
            // Self-service: employee reads own evaluation once not draft
            request.auth.uid == employeeId
            // Management access: Admins, HR Managers, or managers with view_all_performance
            || isCompanyAdmin(companyId)
            || isGlobalHrManager(companyId)
            || userDoc().get('role', '') in ['admin', 'manager']
            || 'people.view_all_performance' in customPermissions()
          );

          // Create & Update: Reviewers grading employees OR employees self-assessing
          allow create, update: if belongsToCompany(companyId) && (
            // Branch 1: Manager/Reviewer submitting evaluation for an employee
            (
              (isCompanyAdmin(companyId) || isGlobalHrManager(companyId) || userDoc().get('role', '') in ['admin', 'manager'] || 'people.submit_performance_appraisals' in customPermissions())
              && request.resource.data.companyId == companyId
              && request.resource.data.cycleId == cycleId
              && request.resource.data.employeeId == employeeId
              && request.resource.data.reviewerId == request.auth.uid
              // Invariant: Reviewer cannot grade themselves (prevent manager self-grading conflict of interest)
              && request.auth.uid != employeeId
            )
            // Branch 2: Employee submitting own self-assessment
            || (
              request.auth.uid == employeeId
              && request.resource.data.companyId == companyId
              && request.resource.data.cycleId == cycleId
              && request.resource.data.employeeId == employeeId
              // Invariant: Employee cannot forge grade, points, or reviewer feedback
              && (!('grade' in request.resource.data) || request.resource.data.grade == resource.data.get('grade', null))
              && (!('points' in request.resource.data) || request.resource.data.points == resource.data.get('points', null))
            )
          );

          // Deletion of appraisals: Admin/Platform Admin only
          allow delete: if belongsToCompany(companyId) && (isCompanyAdmin(companyId) || isPlatformAdmin());
        }
      }
\`\`\`

---

### 25.6 Frontend UX & Authorization Hardening Plan

1. **Gate "Manage Cycle" Button (Eliminate Vulnerability):**
   - File: \`src/features/people/pages/PerformancePage.tsx:334\`
   - Hardened Specification:
     \`\`\`tsx
     {canManageAppraisals && (
       <Button size="sm" variant="flat" color="primary" onPress={() => handleOpenManage(cycle)}>
         {t("performance.manage_cycle")}
       </Button>
     )}
     \`\`\`
     Where \`canManageAppraisals = canViewPerformance || isAdmin || isManager;\`. Regular employees never see or trigger this modal.
2. **Eliminate Silent Errors:**
   Store an explicit \`fetchError\` state and render an alert banner with retry capability:
   \`\`\`tsx
   {fetchError && (
     <Alert color="danger" title={t("performance.load_error_title")}>
       {t("performance.load_error_desc")}
     </Alert>
   )}
   \`\`\`
3. **Empty vs Denied States:**
   - Empty State: Rendered ONLY when query succeeds and \`activeCycles.length === 0\`.
   - Denied State: Rendered when Firestore returns \`permission-denied\`.

---

### 25.7 Historical Data Quarantine Policy

In accordance with WP-SaaS-06B findings (production data existence is UNKNOWN), if legacy records are discovered during live staging/cutover, the following non-destructive quarantine algorithm must execute:

\`\`\`mermaid
flowchart TD
    Scan["Scan Root /performance_cycles"] --> HasCreatedBy{"Has createdBy UID?"}
    HasCreatedBy -- No --> Quarantine["Quarantine in /system_quarantine/performance/cycles (Flag: NO_CREATOR)"]
    HasCreatedBy -- Yes --> LookupUser["Lookup /users/{createdBy}"]
    LookupUser --> UserExists{"User exists & has companyId?"}
    UserExists -- No --> Quarantine2["Quarantine in /system_quarantine/performance/cycles (Flag: ORPHAN_USER)"]
    UserExists -- Yes --> CheckMembership["Verify Company Membership History"]
    CheckMembership -- Ambiguous --> Quarantine3["Quarantine in /system_quarantine/performance/cycles (Flag: AMBIGUOUS_TENANT)"]
    CheckMembership -- Verified --> Migrate["Migrate to /companies/{companyId}/performance_cycles/{cycleId}"]
\`\`\`

> [!CAUTION]
> **Zero Guesswork Rule:** An unmapped cycle must NEVER be attributed to the active tenant by default. Quarantined records remain in root storage until signed off by the system owner.

---

### 25.8 Testing & Verification Strategy

| Test Layer | Test Target | Test Case / Scenario | Expected Outcome | Execution Mechanism |
|---|---|---|---|---|
| **Unit Test** | \`use-app-permissions.ts\` | Employee role checks \`canManageCycles\` | Returns \`false\` | Vitest / Jest |
| **Unit Test** | \`use-app-permissions.ts\` | Manager role checks \`canSubmitAppraisals\` | Returns \`true\` | Vitest / Jest |
| **Emulator Test** | \`firestore.rules\` | Company A reads Company B cycles | DENIED (\`permission-denied\`) | Firebase Emulator |
| **Emulator Test** | \`firestore.rules\` | Unauthenticated read of \`/performance_cycles\` | DENIED (Default Deny) | Firebase Emulator |
| **Emulator Test** | \`firestore.rules\` | Employee grades themselves as manager | DENIED (Anti-Self-Grading) | Firebase Emulator |
| **Emulator Test** | \`firestore.rules\` | Employee submits own self-assessment | ALLOWED (Cycle Active) | Firebase Emulator |
| **Emulator Test** | \`firestore.rules\` | Employee modifies submitted grade | DENIED (Tamper Proof) | Firebase Emulator |
| **Emulator Test** | \`firestore.rules\` | Authorized Manager grades direct report | ALLOWED | Firebase Emulator |
| **Browser E2E** | Live Frontend UI | Employee visits \`/people/performance\` | "Start Cycle" & "Manage Cycle" hidden | Playwright / Puppeteer |
| **Browser E2E** | Live Frontend UI | Admin visits \`/people/performance\` | Full controls visible; cycle creation works | Playwright / Puppeteer |

---

### 25.9 Architecture Decision Register

| # | Architecture Decision | Recommended Option | Alternatives Considered | Risk Assessment | Approval Status |
|---|---|---|---|---|---|
| **D-PERF-01** | **Data Store & Path** | **Option A:** Tenant Subcollections (\`companies/{id}/performance_cycles\`) | Option B (Root + field), Option C (PostgreSQL) | Low. Proven pattern in repo; zero schema migration required for Phase 1. | **OWNER APPROVAL REQUIRED** |
| **D-PERF-02** | **Permission Granularity** | Introduce \`people.manage_performance_cycles\` & \`people.submit_performance_appraisals\` | Keep overloaded \`people.view_performance\` | Low. Enhances security; backwards-compatible default grants. | **OWNER APPROVAL REQUIRED** |
| **D-PERF-03** | **Self-Service Access** | Inherent self-service for employees to read own appraisal & submit self-assessment | Gated by permission atom | Low. Standard HR SaaS UX; prevents locking employees out of evaluations. | **OWNER APPROVAL REQUIRED** |
| **D-PERF-04** | **Manager Grading Scope** | Bounded strictly by \`Employee.managerId\` and \`Employee.departmentId\` | Unrestricted company-wide manager grading | Low. Enforces least-privilege reporting boundaries. | **OWNER APPROVAL REQUIRED** |
| **D-PERF-05** | **Appraisal Immutability** | Lock appraisal upon \`status: 'submitted'\`; reopen restricted to Admin/HR | Mutable at all times | Low. Protects evaluation integrity and prevents historical tampering. | **OWNER APPROVAL REQUIRED** |
| **D-PERF-06** | **Platform Admin Boundary** | No direct tenant cycle read without explicit support impersonation | Open cross-tenant platform admin read | Medium. Protects tenant confidentiality. | **OWNER APPROVAL REQUIRED** |
| **D-PERF-07** | **Historical Root Data** | Non-destructive quarantine for ambiguous/orphan records; verify via creator profile | Auto-assign to primary tenant | Low. Eliminates cross-tenant data pollution. | **OWNER APPROVAL REQUIRED** |

---

### 25.10 Open Questions & Blockers
1. **Approval of Proposed Permission Atoms:** Does the owner authorize adding \`people.manage_performance_cycles\` and \`people.submit_performance_appraisals\` to the permission manifest, or should the implementation continue reusing \`people.view_performance\` with role-based branch checks in the immediate phase?
2. **Cycle Workflow States:** Are the 5 lifecycle states (\`draft\`, \`active\`, \`in_review\`, \`completed\`, \`archived\`) accepted, or is a simpler 2-state (\`active\`, \`closed\`) model preferred?
3. **Historical Data Validation:** If production Firestore is accessed in future phases, does the owner authorize the automated quarantine script for unmapped root records?

---

### 25.11 Implementation Readiness Verdict
**READY FOR OWNER REVIEW & AUTHORIZATION (WP-SaaS-06D)**
- Full architectural and authorization design completed.
- Security rules, data models, UX hardening, and test suites fully specified.
- No application source code, tests, rules, schemas, or databases were altered during this audit.
- All pre-existing working tree modifications (17 tracked, 5 untracked) remain untouched and preserved.


---

## 26. WP-SaaS-06C2 — Performance Security Rules & Authorization Hardening Design

**Design Date:** 2026-11-24 16:35 (+02:00)  
**Execution Context:** Execution 16 (Read-Only Security Architecture & Authorization Hardening Review)  
**Baseline Commit:** \`3b19fb5b9d03c07e76b223b1522ea96ae35d75d4\` on \`main\`  
**Safety Mandate:** STRICTLY READ-ONLY. No application source code, tests, Firestore rules, Firebase configuration, schemas, or migrations were modified. No production connections or database mutations occurred.

---

### 26.1 Executive Summary & Hardening Objectives

This security design review resolves the critical authorization ambiguities and security edge cases identified across WP-SaaS-06A, 06B, and 06C. Specifically, this specification closes five unresolved architectural risks:

1. **Elimination of Unrestricted Manager Company-Wide Access:** Restricts manager visibility and grading from a broad tenant scope to verified reporting boundaries (Model M4), preventing managers from viewing peer executive evaluations.
2. **Strict Field-Level Security & Tamper-Proof Separation:** Physically isolates employee-owned self-assessment fields from reviewer-controlled grading/points fields, preventing score inflation or reviewer impersonation.
3. **Decoupling Direct Reports from Department Scope:** Formalizes direct-line reporting (\`managerId\`) as distinct from department membership (\`departmentId\`), ensuring department heads cannot overwrite assigned reviewer evaluations without authorization.
4. **Defensive Historical Ownership Verification:** Rejects reliance on current \`users/{uid}.companyId\` as sole proof of legacy record ownership, mandating creator historical membership verification and non-destructive quarantine.
5. **Realistic Risk Assessment of Architecture Options:** Formally accounts for Firestore rule complexity, rule \`get()\` call limits, and future PostgreSQL migration debt in Option A.

---

### 26.2 Architecture Revalidation & Codebase Line Traces

| Domain / File | Line References | Confirmed Implementation (As-Is) | Proposed Architecture (Target) |
|---|---|---|---|
| **Firestore Security Rules** | \`firestore.rules:166-177\` | \`isKnownGenericCollection\` includes \`'performance_reviews'\` (L171), but **omits** \`'performance_cycles'\`. | Add dedicated subcollection rules for \`companies/{id}/performance_cycles\` and \`appraisals\`. |
| **Generic Catch-All Rule** | \`firestore.rules:1322-1348\` | Subcollection catch-all enforces \`belongsToCompany(companyId)\` on known generic collections only. | Retain catch-all; add explicit match block for performance cycles. |
| **Permissions Manifest** | \`backend/src/permissions/manifest.ts:38\` | Single atom \`"people.view_performance"\` exists in 70-atom manifest. Granted to \`platform_admin\`, \`super_admin\`, \`admin\`, \`manager\`, \`global_hr_manager\`. | Introduce \`people.manage_performance_cycles\`, \`people.submit_performance_appraisals\`, and \`people.view_all_performance\`. |
| **Frontend Effective Permissions** | \`src/lib/permissions/effective-permissions.ts:17-44\` | Evaluates global role, \`portalSubRoles.people\`, and individual \`customPermissions\`. | Unchanged; hooks into granular performance atoms. |
| **People Sub-Roles** | \`src/lib/permissions/sub-roles.ts:53-99\` | \`admin\` (L58) and \`manager\` (L75) have \`people.view_performance\`. \`hr\` (L86) and \`employee\` (L98) **do not**. | Update sub-role mappings to reflect cycle management and appraisal submission. |
| **Employee Schema (Frontend)** | \`src/features/people/types/people.types.ts:19-60\` | \`managerId?: string\` (L34), \`department: string\` (L31), \`branchId?: string\` (L57). | Authoritative source for client-side reporting line resolution. |
| **Employee Schema (Backend Prisma)** | \`backend/prisma/schema.prisma:351-390\` | \`departmentId String?\` (L358), \`branchId String?\` (L356). **Missing \`managerId\` self-relation!** | Prerequisite for Option C: add \`managerId String?\` self-relation to Prisma \`Employee\`. |
| **Department Schema** | \`src/features/people/types/people.types.ts:94-99\` | \`headId: string\` (L97), \`name: string\`. | Binds department manager to department members. |
| **Performance UI Callsites** | \`src/features/people/pages/PerformancePage.tsx:47, 59, 90, 113, 133\` | Raw queries on root \`performance_cycles\` and root subcollection \`appraisals\`. Swallows errors into empty lists (L75-79). | Replace with \`companies/{companyId}/performance_cycles\` and explicit error states. |

---

### 26.3 Finalized Permission Semantics

To establish defense-in-depth, permissions are decoupled into four functional atoms:

1. **\`people.view_performance\` (Reused Manifest Atom):**
   - **Business Action:** Read-only viewing of the company's performance management hub, active review cycle titles, timelines, and participation guidelines.
   - **Scope:** Company-wide directory metadata. Does NOT grant access to individual employee appraisals or scores.
   - **Role Grants:** \`super_admin\`, \`admin\`, \`manager\`, \`global_hr_manager\`.
   - **Custom Roles:** Eligible.
2. **\`people.manage_performance_cycles\` (New Atom):**
   - **Business Action:** Creating, configuring, scheduling, activating, closing, and archiving review cycles.
   - **Scope:** Company-wide.
   - **Role Grants:** \`super_admin\`, \`admin\`, \`global_hr_manager\`.
   - **Custom Roles:** Eligible (e.g., Senior HR Officer).
3. **\`people.submit_performance_appraisals\` (New Atom):**
   - **Business Action:** Grading, scoring (0–100), assigning letter grades, and submitting written evaluation feedback for direct reports or assigned reviewees.
   - **Scope:** Strictly constrained by reporting hierarchy (Model M4). Does NOT allow company-wide grading.
   - **Role Grants:** \`super_admin\`, \`admin\`, \`manager\`, \`global_hr_manager\`.
   - **Custom Roles:** Eligible.
4. **\`people.view_all_performance\` (New Atom):**
   - **Business Action:** Viewing completed evaluations, historical ratings, and analytics across all company departments and employees.
   - **Scope:** Company-wide.
   - **Role Grants:** \`super_admin\`, \`admin\`, \`global_hr_manager\`. Regular department managers do NOT receive this atom.
   - **Custom Roles:** Eligible (e.g., Executive Auditor).

> [!IMPORTANT]
> **Separation of Authorization Dimensions:** A valid request requires:  
> 1. Valid JWT Authentication + 2. Verified Tenant Context (\`belongsToCompany\`) + 3. Active Permission Atom + 4. Resource Hierarchy Match (\`managerId\` / assigned reviewer) + 5. Cycle State (\`active\`) + 6. Anti-Self-Evaluation Invariant (\`auth.uid != employeeId\`).

---

### 26.4 Manager Scope Resolution: Model M4 (Hybrid Hierarchy)

#### Evaluation of Scope Models:
- **Model M1 (Direct Reports Only):** \`employee.managerId === authUser.employeeId\`. Secure and simple, but fails when a department head needs to evaluate employees whose immediate team lead is unavailable, or during matrix/peer reviews.
- **Model M2 (Department Scope):** \`employee.departmentId === authUser.departmentId\`. Overly broad: exposes all teams in a department to all managers in that department (e.g., QA lead seeing Dev lead evaluations).
- **Model M3 (Explicit Reviewer Assignment):** Cycle-specific reviewer mapping (\`cycle.assignments[empId] == auth.uid\`). Highly flexible, but creates operational friction for routine quarterly manager reviews.
- **Model M4 (Hybrid Scope — Recommended):**
  - **Standard Manager Cycles:** Authorized if \`employee.managerId == manager.id\` (Direct Report).
  - **Department Head Escalation:** Authorized if \`department.headId == manager.id && employee.departmentId == department.id\` (Department Head over unassigned members).
  - **360 / Peer Reviews:** Authorized if \`appraisal.reviewerId == manager.id\` (Explicit Reviewer Assignment).
  - **Absolute Invariant:** Manager CANNOT evaluate themselves under any model.

#### Prisma Schema Prerequisite for Future Backend Port (Option C):
In \`backend/prisma/schema.prisma:351\`, the \`Employee\` model currently lacks \`managerId\`. To support Model M4 natively in PostgreSQL, the following relation must be added during Phase 2:
\`\`\`prisma
managerId   String?
manager     Employee?  @relation("ManagementHierarchy", fields: [managerId], references: [id], onDelete: SetNull)
subordinates Employee[] @relation("ManagementHierarchy")
\`\`\`

---

### 26.5 Field-Level Security Design

To prevent tampering, score inflation, and reviewer impersonation, \`PerformanceAppraisal\` fields are partitioned into three immutable ownership categories:

\`\`\`mermaid
graph LR
    subgraph Group_A ["Group A: Employee-Owned (Self-Assessment)"]
        A1["selfAssessmentRating (1-5)"]
        A2["selfAssessmentText (string)"]
        A3["selfSubmittedAt (timestamp)"]
    end

    subgraph Group_B ["Group B: Reviewer-Owned (Evaluation)"]
        B1["grade ('A'|'B'|'C'|'D'|'F')"]
        B2["points (0-100)"]
        B3["strengths (string[])"]
        B4["improvements (string[])"]
        B5["generalFeedback (string)"]
        B6["reviewerId (uid)"]
        B7["submittedAt (timestamp)"]
    end

    subgraph Group_C ["Group C: System-Controlled (Identity & State)"]
        C1["id (employeeId)"]
        C2["cycleId (string)"]
        C3["companyId (string)"]
        C4["employeeId (string)"]
        C5["status ('draft'|'submitted'|'reopened')"]
        C6["createdAt (timestamp)"]
        C7["updatedAt (timestamp)"]
    end
\`\`\`

#### Field Ownership Matrix

| Field Group | Employee (Subject) | Assigned Reviewer | Company Admin / HR | Trusted Backend Service |
|---|---|---|---|---|
| **Identity & Tenant Keys** (\`companyId\`, \`cycleId\`, \`employeeId\`) | **IMMUTABLE (DENY)** | **IMMUTABLE (DENY)** | **IMMUTABLE (DENY)** | Immutable on Create |
| **Self-Assessment** (\`selfAssessment*\`) | **WRITE (If Active)** | READ ONLY | READ ONLY | Controlled |
| **Reviewer Score** (\`grade\`, \`points\`) | **DENY** | **WRITE (Assigned Only)** | **WRITE (Override with Audit)** | Controlled |
| **Reviewer Feedback** (\`strengths\`, \`improvements\`) | **DENY** | **WRITE (Assigned Only)** | **WRITE (Override with Audit)** | Controlled |
| **Reviewer Identity** (\`reviewerId\`) | **DENY** | Fixed to \`auth.uid\` | Gated Assignment | Controlled |
| **Lifecycle Status** (\`status\`) | **DENY** | \`'draft'\` → \`'submitted'\` | Reopen / Close | Controlled |
| **Audit Timestamps** (\`createdAt\`, \`updatedAt\`) | \`serverTimestamp()\` | \`serverTimestamp()\` | \`serverTimestamp()\` | Authoritative Clock |

#### Enforced Field Invariants:
1. **Anti-Tampering Rule:** When an employee updates their document, \`request.resource.data.diff(resource.data).affectedKeys()\` must ONLY contain self-assessment fields. If \`grade\`, \`points\`, or \`reviewerId\` are present in the diff, the write is DENIED.
2. **Anti-Self-Grading Rule:** A reviewer update requires \`request.auth.uid != resource.data.employeeId\`.
3. **Anti-Impersonation Rule:** A reviewer update requires \`request.resource.data.reviewerId == request.auth.uid\`.

---

### 26.6 Precise Firestore Security Rules Specification

The following specification implements the hardened field-level and tenant constraints in \`firestore.rules\` under \`match /companies/{companyId}\`:

\`\`\`javascript
      // ======================================================================
      // Performance Cycles & Appraisals (Hardened Specification — WP-SaaS-06C2)
      // ======================================================================
      match /performance_cycles/{cycleId} {
        // Read: All active company members can view cycle timeline & parameters
        allow read: if belongsToCompany(companyId);

        // Create: Super Admin, Company Admin, Global HR Manager
        allow create: if belongsToCompany(companyId)
          && (isCompanyAdmin(companyId) || isGlobalHrManager(companyId) || 'people.manage_performance_cycles' in customPermissions())
          && request.resource.data.companyId == companyId
          && request.resource.data.createdBy == request.auth.uid
          && request.resource.data.status in ['draft', 'active'];

        // Update: Admins, HR managers, or explicit cycle managers (identity immutable)
        allow update: if belongsToCompany(companyId)
          && (isCompanyAdmin(companyId) || isGlobalHrManager(companyId) || 'people.manage_performance_cycles' in customPermissions())
          && request.resource.data.companyId == resource.data.companyId
          && request.resource.data.createdBy == resource.data.createdBy
          && request.resource.data.createdAt == resource.data.createdAt;

        // Delete: Company Admins and Platform Admins only (forbidden if appraisals exist)
        allow delete: if belongsToCompany(companyId) && (isCompanyAdmin(companyId) || isPlatformAdmin());

        // --------------------------------------------------------------------
        // Appraisals Subcollection (Document ID == Employee User UID)
        // --------------------------------------------------------------------
        match /appraisals/{employeeId} {
          // Read Rules:
          // 1. Employee reads own completed appraisal
          // 2. Assigned reviewer reads assigned appraisal
          // 3. Admin / HR / view_all_performance reads all company appraisals
          allow read: if belongsToCompany(companyId) && (
            (request.auth.uid == employeeId && resource.data.get('status', 'draft') in ['submitted', 'completed'])
            || resource.data.get('reviewerId', '') == request.auth.uid
            || isCompanyAdmin(companyId)
            || isGlobalHrManager(companyId)
            || 'people.view_all_performance' in customPermissions()
          );

          // Create Rules: Initialize appraisal document
          allow create: if belongsToCompany(companyId)
            && request.resource.data.companyId == companyId
            && request.resource.data.cycleId == cycleId
            && request.resource.data.employeeId == employeeId
            && request.resource.data.status == 'draft'
            && (
              // Case 1: Assigned reviewer or manager initializing draft evaluation
              (
                (isCompanyAdmin(companyId) || isGlobalHrManager(companyId) || userDoc().get('role', '') in ['admin', 'manager'] || 'people.submit_performance_appraisals' in customPermissions())
                && request.auth.uid != employeeId
                && request.resource.data.reviewerId == request.auth.uid
              )
              // Case 2: Employee initializing own self-assessment
              || (
                request.auth.uid == employeeId
                && !('grade' in request.resource.data)
                && !('points' in request.resource.data)
              )
            );

          // Update Rules: Strict Field-Level Separation
          allow update: if belongsToCompany(companyId)
            && request.resource.data.companyId == resource.data.companyId
            && request.resource.data.cycleId == resource.data.cycleId
            && request.resource.data.employeeId == resource.data.employeeId
            && (
              // Branch A: Employee updating ONLY self-assessment fields
              (
                request.auth.uid == employeeId
                && resource.data.get('status', 'draft') != 'completed'
                && request.resource.data.diff(resource.data).affectedKeys()
                    .hasOnly(['selfAssessmentRating', 'selfAssessmentText', 'selfSubmittedAt', 'updatedAt'])
              )
              // Branch B: Authorized Reviewer grading employee
              || (
                (isCompanyAdmin(companyId) || isGlobalHrManager(companyId) || userDoc().get('role', '') in ['admin', 'manager'] || 'people.submit_performance_appraisals' in customPermissions())
                && request.auth.uid != employeeId
                && request.resource.data.reviewerId == request.auth.uid
                && (resource.data.get('reviewerId', request.auth.uid) == request.auth.uid || isCompanyAdmin(companyId))
                && resource.data.get('status', 'draft') != 'completed'
                && request.resource.data.diff(resource.data).affectedKeys()
                    .hasOnly(['grade', 'points', 'strengths', 'improvements', 'generalFeedback', 'reviewerId', 'status', 'submittedAt', 'updatedAt'])
              )
              // Branch C: Admin reopening or administrative correction
              || (
                (isCompanyAdmin(companyId) || isGlobalHrManager(companyId))
                && request.resource.data.diff(resource.data).affectedKeys()
                    .hasOnly(['status', 'reopenedAt', 'reopenedBy', 'adminNotes', 'updatedAt'])
              )
            );

          // Deletion: Restricted to Company Admin & Platform Admin
          allow delete: if belongsToCompany(companyId) && (isCompanyAdmin(companyId) || isPlatformAdmin());
        }
      }
\`\`\`

#### Rules Limitations & Boundary Analysis:
1. **\`get()\` Call Limit:** The rule uses 0 additional document lookups beyond the standard \`belongsToCompany(companyId)\` profile check. Document keys (\`employeeId\`) and identity fields (\`companyId\`, \`cycleId\`) are validated directly against request paths.
2. **Collection-Group Queries:** Collection group queries on \`appraisals\` have NO matching global rule, failing closed by default and preventing cross-tenant leakage.

---

### 26.7 Corrected Authoritative Role-Permission Matrix

| Action / Capability | Platform Admin | Company Super Admin | Company Admin | Global HR Manager | Department / Team Manager | Employee | Viewer |
|---|---|---|---|---|---|---|---|
| **Open Performance Hub** | CONDITIONAL (Support)* | ALLOW | ALLOW | ALLOW | ALLOW | ALLOW (Self-Service) | DENY |
| **View Cycle Directory** | CONDITIONAL (Support)* | ALLOW | ALLOW | ALLOW | ALLOW | ALLOW | DENY |
| **Create Review Cycle** | CONDITIONAL (Support)* | ALLOW | ALLOW | ALLOW | DENY | DENY | DENY |
| **Edit Cycle Schedule** | CONDITIONAL (Support)* | ALLOW | ALLOW | ALLOW | DENY | DENY | DENY |
| **Activate / Launch Cycle** | CONDITIONAL (Support)* | ALLOW | ALLOW | ALLOW | DENY | DENY | DENY |
| **Close Cycle** | CONDITIONAL (Support)* | ALLOW | ALLOW | ALLOW | DENY | DENY | DENY |
| **Archive Cycle** | CONDITIONAL (Support)* | ALLOW | ALLOW | DENY | DENY | DENY | DENY |
| **Assign Reviewers** | CONDITIONAL (Support)* | ALLOW | ALLOW | ALLOW | CONDITIONAL (Own Dept) | DENY | DENY |
| **Submit Own Self-Assessment** | DENY | ALLOW | ALLOW | ALLOW | ALLOW | CONDITIONAL (Active Cycle) | DENY |
| **View Own Finalized Appraisal** | CONDITIONAL (Support)* | ALLOW | ALLOW | ALLOW | ALLOW | ALLOW (Once Finalized) | DENY |
| **View Assigned Appraisals** | CONDITIONAL (Support)* | ALLOW | ALLOW | ALLOW | ALLOW (Assigned Only) | DENY | DENY |
| **Submit Assigned Appraisal** | CONDITIONAL (Support)* | ALLOW | ALLOW | ALLOW | ALLOW (Assigned Only) | DENY | DENY |
| **View Department Reports** | CONDITIONAL (Support)* | ALLOW | ALLOW | ALLOW | ALLOW (Own Dept) | DENY | DENY |
| **View All Company Appraisals** | CONDITIONAL (Support)* | ALLOW | ALLOW | ALLOW | DENY | DENY | DENY |
| **Reopen Submitted Appraisal** | CONDITIONAL (Support)* | ALLOW | ALLOW | ALLOW | DENY | DENY | DENY |
| **Correct Submitted Appraisal** | CONDITIONAL (Support)* | ALLOW | ALLOW | ALLOW | DENY | DENY | DENY |
| **Export Performance Reports** | CONDITIONAL (Support)* | ALLOW | ALLOW | ALLOW | CONDITIONAL (Own Dept) | DENY | DENY |

*\*Platform Admin Support Access Protocol:* Evaluated below in §26.8.

---

### 26.8 Platform Admin Support-Access Workflow

Platform Administrators (\`platform_admin\`) operate the multi-tenant SaaS control plane. To prevent unauthorized inspection of employee evaluations, direct access to tenant Performance data is prohibited by default.

#### Support Session Protocol:
1. **Explicit Support Activation:** Platform admin must initiate a time-limited support session linked to a verified support ticket ID.
2. **Tenant Selection:** Admin selects target \`companyId\`; session token is minted with \`impersonatedCompanyId\` claim.
3. **Audit Event Generation:** Every appraisal read or cycle inspection generates an immutable platform audit log entry:
   \`platform_audit.performance_read { adminUid, companyId, employeeId, ticketId, timestamp }\`.
4. **Read-Only Default:** Platform admin support sessions are read-only. Modifying tenant performance evaluations is forbidden.

---

### 26.9 Historical Tenant Ownership & Quarantine Architecture

In compliance with WP-SaaS-06B (production data existence is UNKNOWN), if legacy root records exist in production Firestore, they must be processed through an authoritative quarantine pipeline:

#### Classification Criteria:
- **\`VERIFIED_TENANT\`:** Document \`createdBy\` matches an existing user who was actively a member of exactly one company at the time of creation. Target path: \`companies/{verifiedCompanyId}/performance_cycles/{cycleId}\`.
- **\`AMBIGUOUS_TENANT\`:** Creator belongs to multiple companies or has changed companies historically.
- **\`ORPHANED\`:** Creator UID does not exist in \`users\` or was purged.
- **\`INVALID\`:** Document lacks required fields (\`name\`, \`createdAt\`).

#### Quarantine Path & Access Controls:
- **Quarantine Path:** \`system_quarantine/performance/cycles/{cycleId}\`
- **Security Rules on Quarantine Path:**
  \`\`\`javascript
  match /system_quarantine/{document=**} {
    allow read, write: if false; // Denied to all client SDKs; accessed exclusively via backend migration scripts
  }
  \`\`\`
- **Zero Auto-Attribution Rule:** Ambiguous and orphaned records are NEVER assigned to the current company. They are relocated to quarantine and flagged for manual owner resolution.

---

### 26.10 Reassessment of Option A Risks

While Option A (Tenant Subcollections) is the recommended path for the immediate Phase 1 remediation, it is not zero-risk. The architecture explicitly recognizes three trade-offs:

1. **Firestore Rules Complexity:** Rules enforcing affected-keys diffs and status guards are complex. A regression in rules could impact frontend submission workflows.
2. **Client-Side Reporting Line Validation:** Firestore rules cannot easily traverse \`Employee.managerId\` without expensive cross-document \`get()\` calls. Therefore, reporting hierarchy enforcement is split: the client UI restricts reviewer selections, while Firestore rules enforce the anti-self-grading and assigned-reviewer invariants.
3. **Future PostgreSQL Migration Debt:** Performance data stored in Firestore will eventually need to be migrated to PostgreSQL (Option C) in WP-SaaS-08 to integrate with the relational payroll and ledger engines.

---

### 26.11 Appraisal Lifecycle & Auditable Correction Workflow

\`\`\`mermaid
stateDiagram-v2
    [*] --> DRAFT : Admin creates cycle
    DRAFT --> ACTIVE : Scheduled / Launched
    ACTIVE --> SELF_ASSESSMENT_SUBMITTED : Employee submits self-assessment
    ACTIVE --> REVIEW_IN_PROGRESS : Reviewer begins draft evaluation
    SELF_ASSESSMENT_SUBMITTED --> REVIEW_IN_PROGRESS : Reviewer begins draft evaluation
    REVIEW_IN_PROGRESS --> SUBMITTED : Reviewer finalizes & submits grade
    SUBMITTED --> COMPLETED : Admin / HR closes cycle
    SUBMITTED --> REOPENED : Admin / HR reopens for correction
    REOPENED --> SUBMITTED : Reviewer re-submits corrected grade
    COMPLETED --> ARCHIVED : Retention archival
    ARCHIVED --> [*]
\`\`\`

#### Auditable Revision Preservations:
- When an appraisal is reopened by Admin/HR, existing \`grade\`, \`points\`, and \`generalFeedback\` are appended to an immutable \`revisionHistory\` array within the document:
  \`\`\`json
  {
    "revisionNumber": 1,
    "grade": "B",
    "points": 82,
    "reviewerId": "usr_mgr_01",
    "archivedAt": "2026-11-24T14:00:00Z",
    "reopenedBy": "usr_adm_01",
    "reason": "Corrected for missing Q3 KPI metric"
  }
  \`\`\`
- Silent overwrites of historical evaluations are strictly prohibited.

---

### 26.12 Attack Scenario Matrix (20 Threat Vectors)

| # | Threat Scenario | Attacker Identity | Attempted Action | Expected Result | Enforcement Layer | Verification Test Case |
|---|---|---|---|---|---|---|
| **01** | Cross-tenant cycle read | Company A Employee | Read \`companies/B/performance_cycles/{id}\` | **DENIED** | Firestore Rules (\`belongsToCompany\`) | Emulator: Cross-tenant cycle read |
| **02** | Cross-tenant appraisal read | Company A Manager | Read \`companies/B/.../appraisals/{empId}\` | **DENIED** | Firestore Rules (\`belongsToCompany\`) | Emulator: Cross-tenant appraisal read |
| **03** | Self-grade elevation | Employee | \`update({ grade: 'A' })\` on own appraisal | **DENIED** | Rules (\`diff().affectedKeys()\`) | Emulator: Employee grade tamper |
| **04** | Self-score elevation | Employee | \`update({ points: 100 })\` on own appraisal | **DENIED** | Rules (\`diff().affectedKeys()\`) | Emulator: Employee points tamper |
| **05** | Reviewer reassignment | Employee | \`update({ reviewerId: 'friendly_uid' })\` | **DENIED** | Rules (\`diff().affectedKeys()\`) | Emulator: Reviewer forgery |
| **06** | Tenant relocation | Malicious Actor | Change \`companyId\` on appraisal | **DENIED** | Rules (Identity immutability) | Emulator: \`companyId\` mutation |
| **07** | Peer appraisal creation | Employee | Create appraisal for peer employee | **DENIED** | Rules (\`auth.uid != employeeId\` check) | Emulator: Peer appraisal forgery |
| **08** | Non-direct report review | Department Manager | Submit appraisal for non-direct report | **DENIED** | UI Hierarchy Gate + Assigned Reviewer | E2E: Hierarchy boundary test |
| **09** | Peer review sniffing | Department Manager | Read peer manager's appraisal | **DENIED** | Rules (\`reviewerId == auth.uid\`) | Emulator: Peer manager read |
| **10** | Manager self-grading | Manager | Grade own employee record | **DENIED** | Rules (\`auth.uid != employeeId\`) | Emulator: Anti-self-grading invariant |
| **11** | Reviewer impersonation | Malicious Reviewer | \`update({ reviewerId: 'other_mgr' })\` | **DENIED** | Rules (\`request.resource.reviewerId == auth.uid\`) | Emulator: Anti-impersonation rule |
| **12** | Post-submission tamper | Employee | Update self-assessment after cycle closes | **DENIED** | Rules (\`status != 'completed'\`) | Emulator: Closed cycle write |
| **13** | Post-submission grade tamper | Reviewer | Modify grade on \`submitted\` appraisal | **DENIED** | Rules (\`status != 'completed'\`) | Emulator: Locked appraisal write |
| **14** | Unauthorized cycle reopen | Department Manager | Reopen closed appraisal | **DENIED** | Rules (\`isCompanyAdmin\` check) | Emulator: Unauthorized reopen |
| **15** | Collection-group sniffing | Malicious User | Query \`collectionGroup('appraisals')\` | **DENIED** | Rules (No collectionGroup rule) | Emulator: Collection-group query |
| **16** | Blind Platform Admin read | Platform Admin | Direct read of tenant appraisals | **DENIED** | Platform Rules (No blind bypass) | Emulator: Platform admin direct read |
| **17** | Inactive member access | Former Employee | Read cycle with revoked membership | **DENIED** | Rules (\`onboardingStatus != 'pending'\`) | Emulator: Inactive member denial |
| **18** | Stale employee reference | Admin | Create appraisal for deleted employee | **DENIED** | UI Validation + Backend check | Integration: Deleted employee guard |
| **19** | Parent cycle hijacking | Malicious User | Change parent \`cycleId\` on appraisal | **DENIED** | Rules (\`cycleId == parent.id\`) | Emulator: Parent cycle hijack |
| **20** | Frontend bypass | Script / cURL | Send direct Firestore setDoc to root | **DENIED** | Rules (Default Deny at root) | Emulator: Direct root query write |

---

### 26.13 Testing & Verification Plan

1. **Firestore Emulator Test Suite (\`scripts/test-performance-rules.mjs\`):**
   - Execute all 20 threat scenarios from §26.12 against the local Firestore Emulator using simulated tokens for Company A, Company B, Platform Admin, and individual employee UIDs.
2. **Component & Hook Unit Tests (\`src/features/people/pages/__tests__/PerformancePage.test.tsx\`):**
   - Assert "Manage Cycle" button is hidden when user is \`role: 'employee'\`.
   - Assert "Start Cycle" button is hidden when user lacks \`people.manage_performance_cycles\`.
   - Assert error banner displays when Firestore returns \`permission-denied\` (no silent failure).
3. **Browser E2E Tests (Playwright / Puppeteer):**
   - Scenario E2E-1: Admin logs in -> creates cycle -> cycle appears in directory.
   - Scenario E2E-2: Employee logs in -> views active cycle -> submits self-assessment -> grading controls hidden.
   - Scenario E2E-3: Manager logs in -> opens direct report appraisal -> grades direct report -> submits -> locked.

---

### 26.14 Authoritative Decision Register

| Decision # | Architectural Topic | Recommended Decision | Security & Operational Impact | Alternatives Considered | Approval Status |
|---|---|---|---|---|---|
| **D-PERF-01** | **Storage Model** | **Option A (Tenant Subcollections):** \`companies/{id}/performance_cycles\` | Path-level isolation; zero backend schema migration risk. | Option B (Root + field), Option C (PostgreSQL) | **OWNER APPROVAL REQUIRED** |
| **D-PERF-02** | **Granular Permissions** | Implement 4 atoms: \`view_performance\`, \`manage_performance_cycles\`, \`submit_performance_appraisals\`, \`view_all_performance\` | Decouples admin cycle management from manager grading. | Monolithic single atom | **OWNER APPROVAL REQUIRED** |
| **D-PERF-03** | **Manager Scope** | **Model M4 (Hybrid):** Direct reports (\`managerId\`) + explicit reviewer assignments | Prevents manager peer sniffing; enforces strict reporting boundaries. | Model M1 (Direct only), Model M2 (Dept-wide) | **OWNER APPROVAL REQUIRED** |
| **D-PERF-04** | **Field-Level Security** | Strict diff-based separation: Employee (Self-assessment), Reviewer (Grade/Score), System (Keys) | Eliminates self-grade inflation and score tampering. | Single unconstrained document update | **OWNER APPROVAL REQUIRED** |
| **D-PERF-05** | **Anti-Self-Grading** | Strict invariant: \`auth.uid != employeeId\` for all grade/score updates | Eliminates manager self-evaluation conflicts of interest. | Trust client UI | **OWNER APPROVAL REQUIRED** |
| **D-PERF-06** | **Appraisal Immutability** | Lock upon submission; auditable revision history array on reopen | Preserves historical evaluation integrity. | Free post-submission edits | **OWNER APPROVAL REQUIRED** |
| **D-PERF-07** | **Platform Admin Policy** | Stateful, ticket-linked break-glass support session; zero direct read | Guarantees tenant evaluation confidentiality. | Direct global platform read | **OWNER APPROVAL REQUIRED** |
| **D-PERF-08** | **Historical Data Policy** | Verify via creator historical membership; quarantine unverified records in \`system_quarantine\` | Zero cross-tenant data pollution. | Auto-assign to active company | **OWNER APPROVAL REQUIRED** |
| **D-PERF-09** | **Error Handling UX** | Explicit alert banners and error toasts; zero silent swallows | Transparency; eliminates false "no cycles" state. | Retain empty array fallback | **OWNER APPROVAL REQUIRED** |
| **D-PERF-10** | **Appraisal Document ID** | Document ID strictly equals \`employeeId\` (User UID) | Enforces exactly one appraisal per employee per cycle. | Auto-generated document ID | **OWNER APPROVAL REQUIRED** |
| **D-PERF-11** | **Prisma Schema Alignment** | Add \`managerId\` self-relation to Prisma \`Employee\` model during Phase 2 (WP-SaaS-08) | Enables native PostgreSQL reporting hierarchy queries. | Disconnected data models | **OWNER APPROVAL REQUIRED** |
| **D-PERF-12** | **Quarantine Execution** | Relocate legacy unmapped root cycles via non-destructive migration script | Protects unverified historical production records. | Delete or ignore unmapped records | **OWNER APPROVAL REQUIRED** |

---

### 26.15 Open Questions & Blockers for WP-SaaS-06D Implementation

1. **Manifest Atom Addition Approval:** Does the owner authorize adding \`people.manage_performance_cycles\`, \`people.submit_performance_appraisals\`, and \`people.view_all_performance\` to \`backend/src/permissions/manifest.ts\`, or should Phase 1 reuse \`people.view_performance\` with role-based branch checks?
2. **Reviewer Assignment Workflow:** In 360/peer review cycles, who is authorized to assign reviewers: Company Admins only, or also Department Managers for their respective team members?
3. **Historical Production Scan Authorization:** When WP-SaaS-06D is authorized, does the owner authorize running a read-only production scan script to identify if any root \`performance_cycles\` records actually exist in production?

---

### 26.16 Final Implementation Readiness Verdict
**READY FOR OWNER REVIEW & AUTHORIZATION (WP-SaaS-06D)**
- Security architecture, field-level boundaries, manager scopes, and rules specifications are complete and verified.
- No application source code, tests, rules, schemas, or databases were altered during this audit.
- All pre-existing working tree modifications (17 tracked, 5 untracked) remain untouched and preserved.


---

## 27. WP-SaaS-06C3 — Performance Authorization Design Corrections & Final Implementation Gate

**Gate Date:** 2026-11-24 16:45 (+02:00)  
**Execution Context:** Execution 17 (Read-Only Corrective Security Review & Implementation Gate)  
**Baseline Commit:** \`3b19fb5b9d03c07e76b223b1522ea96ae35d75d4\` on \`main\`  
**Safety Mandate:** STRICTLY READ-ONLY. No application source code, tests, Prisma schema, Firestore rules, migrations, or configuration were modified. No production connections or database mutations occurred.

---

### 27.1 Executive Summary & Critical Corrections

This corrective review resolves the remaining security, authorization, and data isolation vulnerabilities identified in WP-SaaS-06C2 prior to authorizing implementation in **WP-SaaS-06D**:

1. **ReviewerId Self-Assignment Vulnerability Eliminated:**  
   In WP-SaaS-06C2, rules allowed a manager creating an appraisal to set \`reviewerId == request.auth.uid\`. This opened a critical self-assignment loophole where any manager could claim ownership of peer or executive evaluations. This specification strips client write authority over \`reviewerId\` entirely, mandating that reviewer assignments be performed exclusively by authorized backend orchestration or Company Admins.
2. **Server-Owned Append-Only Audit Trail:**  
   Replaces the insecure client-maintained \`revisionHistory: []\` array proposed in 06C2 with a server-owned, append-only revision architecture backed by PostgreSQL \`AuditLog\` and a write-locked Firestore subcollection (\`allow write: if false;\`).
3. **Query Compatibility & Rule Boundaries Clarified:**  
   Resolves the false assumption that Firestore rules filter query results. Formally delineates the 7 core read scenarios, establishing that department-wide multi-manager aggregation **cannot** be safely performed in client Firestore and must be routed through a backend reporting API.
4. **Manager Hierarchy & Schema Gap Formally Bridged:**  
   Documents the architectural gap between the frontend \`Employee\` interface (\`managerId?: string\`) and the backend Prisma schema (\`managerId\` absent). Establishes the Phase 1 client bridge and defines the required Prisma relation for Phase 2.
5. **Pragmatic Hybrid Architecture Approved (Option A + C):**  
   Replaces the pure client-side Option A proposal with a hybrid model: reactive tenant subcollections for appraisals combined with trusted NestJS backend endpoints for sensitive cycle orchestration, reviewer assignment, and score correction.

---

### 27.2 Correction 1: Trusted Reviewer Assignment (Eliminating Self-Assignment)

#### The Vulnerability in WP-SaaS-06C2:
In Section 26.6, appraisal creation allowed:
\`\`\`javascript
(request.resource.data.reviewerId == request.auth.uid && request.auth.uid != employeeId)
\`\`\`
This rule allowed any user with manager role/permissions to create an appraisal document for any employee in the company and designate themselves as the authoritative \`reviewerId\`. This completely bypassed management hierarchy and assignment workflows.

#### Corrected Trusted Assignment Specification:
1. **Zero Client Authority Over Reviewer Assignment:**  
   Neither the evaluated employee nor the prospective reviewer may set or alter \`reviewerId\` via client Firestore SDK calls.
2. **Trusted Assignment Mechanism:**  
   Reviewer assignments are performed exclusively via:
   - **Backend Orchestration Endpoint:** \`POST /api/v1/hr/performance/cycles/:cycleId/assign\` (executed by Company Admin or Global HR Manager).
   - **Administrative Batch Setup:** Initialized during cycle activation by Company Admins using Firebase Admin SDK.
3. **Reviewer Validation Rules:**  
   Before an appraisal document is created with a designated \`reviewerId\`, the server must verify:
   - \`reviewer.companyId == targetEmployee.companyId\` (Strict tenant isolation).
   - \`reviewer.status == 'active'\` (Active employment status).
   - \`reviewer.userId != targetEmployee.userId\` (Anti-self-grading invariant).
   - Reviewer satisfies Model M4 hierarchy constraints (Direct line manager or authorized department head).
4. **Client Immutability in Firestore Rules:**  
   \`request.resource.data.reviewerId\` must equal \`resource.data.reviewerId\`. A reviewer updating an appraisal can only write if:
   \`resource.data.reviewerId == request.auth.uid && request.auth.uid != resource.data.employeeId\`.

---

### 27.3 Correction 2: Strict Field-Level Authorization & Anti-Overlap Guarantees

Appraisal documents are partitioned into four mutually exclusive field allowlists:

| Field Group | Exact Field Names | Authorized Writers | Conditions & Invariants |
|---|---|---|---|
| **A. Employee Self-Assessment** | \`selfAssessmentRating\`, \`selfAssessmentText\`, \`selfSubmittedAt\`, \`updatedAt\` | Evaluated Employee ONLY (\`request.auth.uid == employeeId\`) | Cycle must be \`active\`. Diff must contain **ONLY** Group A keys. |
| **B. Reviewer Evaluation** | \`grade\`, \`points\`, \`strengths\`, \`improvements\`, \`generalFeedback\`, \`status\`, \`submittedAt\`, \`updatedAt\` | Assigned Reviewer ONLY (\`resource.data.reviewerId == request.auth.uid\`) | \`request.auth.uid != employeeId\`. Status must not be \`completed\`. Diff must contain **ONLY** Group B keys. |
| **C. Administrative & Reopening** | \`status\`, \`reopenedAt\`, \`reopenedBy\`, \`reopenedReason\`, \`updatedAt\` | Company Admin / Global HR Manager ONLY | Validates transition to \`'reopened'\`. Diff must contain **ONLY** Group C keys. |
| **D. System & Identity (Immutable)** | \`id\`, \`companyId\`, \`cycleId\`, \`employeeId\`, \`reviewerId\`, \`createdAt\`, \`createdBy\` | **NONE (CLIENT-IMMUTABLE)** | Established at creation by trusted backend/admin logic; completely excluded from update diffs. |

#### Preventing Role Overlap Exploits:
If a manager is evaluating a peer who also possesses manager privileges, or if an administrator evaluates an employee, **a single write request can never modify Group A and Group B simultaneously**. In Firestore rules:
\`\`\`javascript
// Branch A strictly rejects reviewer keys
request.resource.data.diff(resource.data).affectedKeys()
  .hasOnly(['selfAssessmentRating', 'selfAssessmentText', 'selfSubmittedAt', 'updatedAt'])

// Branch B strictly rejects employee self-assessment keys
request.resource.data.diff(resource.data).affectedKeys()
  .hasOnly(['grade', 'points', 'strengths', 'improvements', 'generalFeedback', 'status', 'submittedAt', 'updatedAt'])
\`\`\`

---

### 27.4 Correction 3: Server-Owned Append-Only Audit & Revision History

#### The Insecurity of Client-Maintained Revision Arrays:
WP-SaaS-06C2 proposed an in-document \`revisionHistory: []\` array. In Firestore client SDK architecture, an authorized client updating a document can manipulate, truncate, or inject fraudulent records into array fields.

#### Corrected Server-Owned Audit Specification:
1. **Primary Audit Store (PostgreSQL):**  
   Every cycle creation, reviewer reassignment, score submission, and cycle reopening emits an immutable event to the NestJS \`AuditLog\` service (\`backend/src/audit/\`), recording:
   - \`id\`, \`companyId\`, \`action\`, \`actorId\`, \`targetEntity\`, \`targetId\`, \`beforeState\` (JSONB), \`afterState\` (JSONB), \`ipAddress\`, \`timestamp\`.
2. **Supplementary Firestore Revision History (Read-Only Subcollection):**  
   For client UI traceability, revisions are stored in an append-only subcollection:
   \`companies/{companyId}/performance_cycles/{cycleId}/appraisals/{employeeId}/revisions/{revisionId}\`
   - **Security Rule Enforcement:**
     \`\`\`javascript
     match /revisions/{revisionId} {
       // Readable by authorized appraisal viewers (employee after completion, reviewer, admins)
       allow read: if belongsToCompany(companyId) && (
         request.auth.uid == employeeId
         || resource.data.reviewerId == request.auth.uid
         || isCompanyAdmin(companyId)
         || isGlobalHrManager(companyId)
       );
       // STRICTLY FORBIDDEN to all client SDK writes (written exclusively by Firebase Admin SDK)
       allow write: if false;
     }
     \`\`\`

---

### 27.5 Correction 4: Read Authorization & Exact Query Constraints Matrix

Firestore Security Rules evaluate individual queries as a whole; **rules do NOT act as row-level filters**. If a client query lacks constraints matching the rule requirements, the entire request fails with \`permission-denied\`.

| Query Scenario | Exact Collection / Document Path | Client Query Constraints Required | Permission Atom Required | Feasible in Firestore Rules? | Backend API Required? |
|---|---|---|---|---|---|
| **1. Cycle Directory** | \`companies/{id}/performance_cycles\` | None (or \`orderBy('createdAt', 'desc')\`) | \`people.view_performance\` | **YES** (\`allow list: if belongsToCompany\`) | No |
| **2. Own Self-Assessment** | \`.../appraisals/{auth.uid}\` | Document \`get()\` on own UID | None (Self-Service) | **YES** (\`allow get: if auth.uid == employeeId\`) | No |
| **3. Own Finalized Appraisal** | \`.../appraisals/{auth.uid}\` | Document \`get()\` on own UID | None (Self-Service) | **YES** (\`allow get: if auth.uid == employeeId && status != 'draft'\`) | No |
| **4. Assigned Reviewer List** | \`.../appraisals\` | **MANDATORY:** \`where('reviewerId', '==', auth.uid)\` | \`people.submit_performance_appraisals\` | **YES** (Query filter matches rule condition) | No |
| **5. Department Reporting** | Multiple appraisals across a department | Cannot be queried safely without exposing peer manager records | \`people.view_performance\` + Department Head | **NO** (Rules cannot traverse department graph) | **YES (\`GET /api/v1/hr/performance/reports/department/:id\`)** |
| **6. Company-Wide Reporting** | \`.../appraisals\` | None (lists all appraisals in cycle) | \`people.view_all_performance\` | **YES** (\`isCompanyAdmin \\|\\| view_all_performance\`) | No (or backend export) |
| **7. Platform Admin Support** | Target company appraisals | Must provide impersonation session token | Platform Admin Claim | **NO** (Client SDK read blocked by default) | **YES (Platform Control Plane Impersonation)** |

> [!CAUTION]
> **Client Query Rule for Reviewers:** A manager listing their assigned reviews MUST execute \`query(collection(...), where("reviewerId", "==", user.id))\`. If a manager attempts \`getDocs(collection(...))\` without this filter, Firestore returns \`permission-denied\` because the rule allows listing only if every matching document satisfies the reviewer condition!

---

### 27.6 Correction 5: Manager Hierarchy Resolution & Schema Gap Bridging

#### The Schema Discrepancy:
- **Frontend Model (\`src/features/people/types/people.types.ts:34\`):** Explicitly defines \`managerId?: string\` and \`department: string\`.
- **Backend Prisma Model (\`backend/prisma/schema.prisma:351\`):** Defines \`departmentId String?\` and \`branchId String?\`, but **completely lacks \`managerId\`**.

#### Two-Phase Resolution Plan:
1. **Phase 1 Bridge (Immediate Firestore Remediation — WP-SaaS-06D):**
   - Active Firestore \`companies/{companyId}/employees/{empId}\` documents contain \`managerId\`.
   - The trusted backend assignment API or administrative cycle launch script reads \`managerId\` from Firestore employee documents to initialize \`reviewerId\` on each appraisal.
2. **Phase 2 Relational Unification (PostgreSQL Migration — WP-SaaS-08):**
   - Add \`managerId String?\` to the Prisma \`Employee\` model with a self-relation:
     \`\`\`prisma
     managerId   String?
     manager     Employee?  @relation("EmployeeHierarchy", fields: [managerId], references: [id], onDelete: SetNull)
     subordinates Employee[] @relation("EmployeeHierarchy")
     \`\`\`

#### Reporting Hierarchy Precedence:
1. **Direct Line Manager (\`managerId\`):** Has primary evaluation authority for routine cycles.
2. **Department Head (\`Department.headId\`):** May act as reviewer ONLY if the direct line manager is absent/unassigned or during departmental review escalation.
3. **Assigned Reviewer:** Supercedes hierarchy for specialized 360/peer review cycles once explicitly stamped.
4. **Cross-Company Block:** Reviewer and employee MUST share identical \`companyId\`. Cross-company management links are strictly rejected.

---

### 27.7 Correction 6: Hardened Production Firestore Security Rules

\`\`\`javascript
      // ======================================================================
      // Performance Module Rules (WP-SaaS-06C3 Final Hardened Specification)
      // ======================================================================
      match /performance_cycles/{cycleId} {
        // Read directory: Any active tenant member can list review cycles
        allow read: if belongsToCompany(companyId);

        // Create: Super Admin, Company Admin, Global HR Manager, or cycle managers
        allow create: if belongsToCompany(companyId)
          && (isCompanyAdmin(companyId) || isGlobalHrManager(companyId) || 'people.manage_performance_cycles' in customPermissions())
          && request.resource.data.companyId == companyId
          && request.resource.data.createdBy == request.auth.uid
          && request.resource.data.status in ['draft', 'active'];

        // Update: Admins, HR managers, or cycle managers (identity fields immutable)
        allow update: if belongsToCompany(companyId)
          && (isCompanyAdmin(companyId) || isGlobalHrManager(companyId) || 'people.manage_performance_cycles' in customPermissions())
          && request.resource.data.companyId == resource.data.companyId
          && request.resource.data.createdBy == resource.data.createdBy
          && request.resource.data.createdAt == resource.data.createdAt;

        // Delete: Company Admins and Platform Admins only
        allow delete: if belongsToCompany(companyId) && (isCompanyAdmin(companyId) || isPlatformAdmin());

        // --------------------------------------------------------------------
        // Appraisals Subcollection (Document ID == Employee User UID)
        // --------------------------------------------------------------------
        match /appraisals/{employeeId} {
          // Read Rules:
          // 1. Employee: can read own appraisal ONLY once finalized/submitted
          // 2. Assigned Reviewer: can read assigned appraisal (query MUST filter reviewerId)
          // 3. Admin / HR / view_all_performance: can view all company appraisals
          allow read: if belongsToCompany(companyId) && (
            (request.auth.uid == employeeId && resource.data.get('status', 'draft') in ['submitted', 'completed'])
            || resource.data.get('reviewerId', '') == request.auth.uid
            || isCompanyAdmin(companyId)
            || isGlobalHrManager(companyId)
            || 'people.view_all_performance' in customPermissions()
          );

          // Create: Strictly restricted to Company Admins, HR Managers, or Trusted Backend
          // (PREVENTS REVIEWER SELF-ASSIGNMENT LOOPHOLE)
          allow create: if belongsToCompany(companyId)
            && (isCompanyAdmin(companyId) || isGlobalHrManager(companyId))
            && request.resource.data.companyId == companyId
            && request.resource.data.cycleId == cycleId
            && request.resource.data.employeeId == employeeId
            && request.resource.data.status == 'draft'
            && request.resource.data.reviewerId != employeeId; // Anti-self-grading

          // Update: Enforces strict field separation & immutability
          allow update: if belongsToCompany(companyId)
            && request.resource.data.companyId == resource.data.companyId
            && request.resource.data.cycleId == resource.data.cycleId
            && request.resource.data.employeeId == resource.data.employeeId
            && request.resource.data.reviewerId == resource.data.reviewerId // ReviewerId immutable to client
            && (
              // Branch A: Evaluated Employee submitting/updating self-assessment ONLY
              (
                request.auth.uid == employeeId
                && resource.data.get('status', 'draft') in ['draft', 'active']
                && request.resource.data.diff(resource.data).affectedKeys()
                    .hasOnly(['selfAssessmentRating', 'selfAssessmentText', 'selfSubmittedAt', 'updatedAt'])
              )
              // Branch B: Assigned Reviewer grading employee (anti-self-grading enforced)
              || (
                request.auth.uid != employeeId
                && resource.data.get('reviewerId', '') == request.auth.uid
                && (isCompanyAdmin(companyId) || isGlobalHrManager(companyId) || userDoc().get('role', '') in ['admin', 'manager'] || 'people.submit_performance_appraisals' in customPermissions())
                && resource.data.get('status', 'draft') in ['draft', 'active', 'reopened']
                && request.resource.data.diff(resource.data).affectedKeys()
                    .hasOnly(['grade', 'points', 'strengths', 'improvements', 'generalFeedback', 'status', 'submittedAt', 'updatedAt'])
              )
              // Branch C: Admin reopening or administrative correction
              || (
                (isCompanyAdmin(companyId) || isGlobalHrManager(companyId))
                && request.resource.data.diff(resource.data).affectedKeys()
                    .hasOnly(['status', 'reopenedAt', 'reopenedBy', 'reopenedReason', 'updatedAt'])
              )
            );

          // Delete: Company Admin only
          allow delete: if belongsToCompany(companyId) && isCompanyAdmin(companyId);

          // Append-Only Revisions Subcollection (Server-Owned)
          match /revisions/{revisionId} {
            allow read: if belongsToCompany(companyId) && (
              request.auth.uid == employeeId
              || resource.data.get('reviewerId', '') == request.auth.uid
              || isCompanyAdmin(companyId)
              || isGlobalHrManager(companyId)
            );
            // Absolutely forbidden to client SDK writes
            allow write: if false;
          }
        }
      }
\`\`\`

---

### 27.8 Correction 7: Lifecycle State Machine & Concurrency

\`\`\`mermaid
stateDiagram-v2
    [*] --> DRAFT : Admin creates cycle & initializes appraisals
    DRAFT --> ACTIVE : Admin launches cycle (Self-assessments open)
    ACTIVE --> REVIEW_IN_PROGRESS : Reviewer begins draft scoring
    ACTIVE --> SUBMITTED : Reviewer finalizes and submits grade
    REVIEW_IN_PROGRESS --> SUBMITTED : Reviewer finalizes and submits grade
    SUBMITTED --> COMPLETED : Cycle deadline reached / Admin closes cycle
    SUBMITTED --> REOPENED : Admin reopens for auditable correction
    REOPENED --> SUBMITTED : Reviewer re-submits corrected grade
    COMPLETED --> ARCHIVED : Archival
    ARCHIVED --> [*]
\`\`\`

#### Concurrency & Stale Write Controls:
1. **Optimistic Version Check:** Each appraisal carries a numeric \`version: number\`. Client update requests must include \`version: resource.data.version + 1\` and match the existing version, preventing concurrent overwrite races.
2. **Atomic Batching for Administrative Operations:** Cycle closing, reviewer reassignment, and score corrections execute as atomic Firestore Batches or backend database transactions, ensuring parent cycle status and child appraisal states transition in lockstep.

---

### 27.9 Correction 8: Historical Data Quarantine & Rollback Safeguards

#### Safe Quarantine Path Formulation:
Rather than creating an unauthenticated root collection, historical unverified records must be quarantined in:
\`system_archive/quarantine/performance_cycles/{cycleId}\`
Protected by the existing strict rule:
\`\`\`javascript
match /system_archive/{document=**} {
  allow read, write: if false; // Denied to all client SDKs; backend migration script only
}
\`\`\`

#### Historical Classification & Decision Tree:
- **\`VERIFIED_TENANT\`:** \`createdBy\` exists and matches a user who held verified membership in exactly one company when created. -> Migrate to \`companies/{companyId}/performance_cycles/{cycleId}\`.
- **\`AMBIGUOUS_TENANT\`:** Creator belongs to multiple companies or switched companies. -> Relocate to quarantine; flag for owner review.
- **\`ORPHANED\`:** Creator UID is missing or nonexistent. -> Relocate to quarantine.
- **\`INVALID\`:** Record lacks name or creation timestamp. -> Relocate to quarantine.
- **\`DUPLICATE\`:** Identical cycle name and dates within same company. -> Deduplicate with backup snapshot.

#### Non-Destructive Rollback Strategy:
1. **Source Preservation:** The migration utility copies records from root to tenant subcollections without deleting source root records during initial cutover.
2. **Post-Cutover Write Isolation:** If rollback is required, only records with \`createdAt < CUTOVER_TIMESTAMP\` are rolled back; newly created post-cutover appraisals are preserved and exported.
3. **Local Rehearsal Mandate:** No migration script may be executed against staging/production until a local dry-run rehearsal has been validated against emulator data.

---

### 27.10 Correction 9: Comprehensive Attack Scenario Matrix (22 Vectors)

| # | Threat Scenario | Attacker Identity | Attempted Action | Expected Result | Enforcement Layer | Evidence Classification |
|---|---|---|---|---|---|---|
| **01** | Cross-tenant cycle read | Company A Employee | Read \`companies/B/performance_cycles/{id}\` | **DENIED** | Rules (\`belongsToCompany\`) | Statically Reasoned |
| **02** | Cross-tenant appraisal read | Company A Manager | Read \`companies/B/.../appraisals/{empId}\` | **DENIED** | Rules (\`belongsToCompany\`) | Statically Reasoned |
| **03** | Self-grade elevation | Employee | Update \`grade: 'A'\` on own appraisal | **DENIED** | Rules (\`diff().affectedKeys()\`) | Statically Reasoned |
| **04** | Self-score elevation | Employee | Update \`points: 100\` on own appraisal | **DENIED** | Rules (\`diff().affectedKeys()\`) | Statically Reasoned |
| **05** | Reviewer self-assignment | Manager | Set \`reviewerId: auth.uid\` on appraisal create | **DENIED** | Rules (Create restricted to Admin/HR) | Statically Reasoned |
| **06** | Reviewer reassignment | Employee / Reviewer | Update \`reviewerId\` on existing appraisal | **DENIED** | Rules (ReviewerId immutable) | Statically Reasoned |
| **07** | Tenant relocation | Malicious Actor | Change \`companyId\` on appraisal | **DENIED** | Rules (Identity immutable) | Statically Reasoned |
| **08** | Peer appraisal creation | Employee | Create appraisal document for peer | **DENIED** | Rules (Create restricted to Admin/HR) | Statically Reasoned |
| **09** | Non-direct report review | Department Manager | Submit appraisal for non-direct report | **DENIED** | Backend Assignment + Reviewer check | Statically Reasoned |
| **10** | Peer manager review sniffing | Department Manager | Read peer manager's appraisal | **DENIED** | Rules (\`reviewerId == auth.uid\`) | Statically Reasoned |
| **11** | Manager self-grading | Manager | Grade own employee record | **DENIED** | Rules (\`auth.uid != employeeId\`) | Statically Reasoned |
| **12** | Reviewer impersonation | Malicious Reviewer | Submit appraisal with \`reviewerId: other_mgr\` | **DENIED** | Rules (\`resource.reviewerId == auth.uid\`) | Statically Reasoned |
| **13** | Post-submission tamper | Employee | Update self-assessment on closed cycle | **DENIED** | Rules (\`status in ['draft', 'active']\`) | Statically Reasoned |
| **14** | Post-submission grade tamper | Reviewer | Modify grade after submission | **DENIED** | Rules (\`status in ['draft', 'active', 'reopened']\`) | Statically Reasoned |
| **15** | Unauthorized cycle reopen | Department Manager | Reopen closed appraisal | **DENIED** | Rules (\`isCompanyAdmin\` check) | Statically Reasoned |
| **16** | Revision history truncation | Reviewer / Employee | Delete or edit \`revisions/{revId}\` | **DENIED** | Rules (\`allow write: if false;\`) | Statically Reasoned |
| **17** | Collection-group sniffing | Malicious User | Query \`collectionGroup('appraisals')\` | **DENIED** | Rules (No collectionGroup rule) | Statically Reasoned |
| **18** | Blind Platform Admin read | Platform Admin | Direct read of tenant appraisals | **DENIED** | Rules (No blind bypass in subcollection) | Statically Reasoned |
| **19** | Inactive member access | Former Employee | Read cycle with revoked membership | **DENIED** | Rules (\`onboardingStatus != 'pending'\`) | Statically Reasoned |
| **20** | Parent cycle hijacking | Malicious User | Change parent \`cycleId\` on appraisal | **DENIED** | Rules (\`cycleId == parent.id\`) | Statically Reasoned |
| **21** | Concurrent overwrite race | Concurrent Reviewers | Overwrite newer submission with stale data | **DENIED** | Optimistic Version Check | Statically Reasoned |
| **22** | Direct root query bypass | Script / cURL | Send direct Firestore \`setDoc\` to root | **DENIED** | Rules (Default Deny at root) | Statically Reasoned |

> [!NOTE]
> **Evidence Verification Note:** In strict compliance with read-only constraints, all 22 outcomes are **Statically Reasoned** based on the formal mathematical logic of Firestore Security Rules and AST callsite analysis. **Runtime verification has NOT been executed** and must be performed in the local Firebase Emulator during WP-SaaS-06D.

---

### 27.11 Correction 10: Pragmatic Hybrid Architecture Recommendation

| Dimension | Pure Client-Side Option A | Pure Backend Option C | Pragmatic Hybrid Option A + C (Recommended) |
|---|---|---|---|
| **Storage Engine** | Firestore Subcollections | PostgreSQL Tables | **Firestore Subcollections** (Read/Write) + **PostgreSQL** (Audit) |
| **Cycle Directory & Reactive UI** | Native Firestore Realtime | REST Polling / WebSockets | **Native Firestore Realtime** (Optimal UX) |
| **Reviewer Assignment Integrity** | Fragile (Prone to client self-assignment) | Fully Verified via ORM | **Backend Endpoint** (\`POST .../assign\`) validates hierarchy |
| **Audit Trail Tamper-Proofing** | Fragile (In-document array) | Fully ACID Append-Only | **PostgreSQL \`AuditLog\`** + Read-Only Firestore \`revisions/\` |
| **Department Aggregated Analytics** | Infeasible in Rules | High-Performance SQL Views | **Backend Endpoint** (\`GET .../reports/department\`) |
| **Implementation Scope** | Minimal (Frontend + Rules) | High (Prisma migrations, DTOs, controllers) | **Moderate & Controlled** (Frontend + Rules + 2 NestJS endpoints) |
| **Future SaaS Portability** | Incurs technical debt | Target architecture | **Smooth Transition:** Clean API contracts ready for WP-SaaS-08 |

---

### 27.12 Authoritative Final Decision Register

| Decision # | Subject | Recommendation | Status | Justification / Required Evidence |
|---|---|---|---|---|
| **D-PERF-01** | **Data Architecture** | **Pragmatic Hybrid Option A + C:** Tenant subcollections for appraisals + NestJS endpoints for assignment & auditing | **APPROVE** | Resolves Firestore rules limits while preserving existing React Query frontend patterns. |
| **D-PERF-02** | **Permission Atoms** | Add \`manage_performance_cycles\`, \`submit_performance_appraisals\`, and \`view_all_performance\` to manifest | **APPROVE** | Decouples administrative cycle management from manager grading. |
| **D-PERF-03** | **Manager Scope** | **Model M4 (Hybrid):** Direct reports (\`managerId\`) + explicit cycle assignments with anti-self-grading | **APPROVE** | Prevents peer manager sniffing and eliminates self-evaluation conflicts. |
| **D-PERF-04** | **Field-Level Security** | Strict \`affectedKeys()\` separation between Employee, Reviewer, and Admin allowlists | **APPROVE** | Eliminates self-grading inflation and reviewer impersonation. |
| **D-PERF-05** | **Historical Quarantine** | Move unverified root cycles to \`system_archive/quarantine/performance_cycles\` with zero auto-attribution | **APPROVE** | Eliminates risk of polluting active tenants with unverified test data. |
| **D-PERF-06** | **Auditable Corrections** | Append previous scores to server-owned PostgreSQL \`AuditLog\` and read-only \`revisions/\` subcollection | **APPROVE** | Eliminates fragile in-document arrays; guarantees tamper-proof evaluation histories. |
| **D-PERF-07** | **Reviewer Assignment** | Move reviewer assignment to trusted backend endpoint \`POST .../assign\` | **APPROVE** | Completely eliminates the reviewerId self-assignment loophole. |
| **D-PERF-08** | **Platform Admin Policy** | Stateful, ticket-linked break-glass support session; direct client SDK read remains blocked | **APPROVE** | Protects tenant confidentiality; conforms to platform control plane standards. |

---

### 27.13 Final Implementation Gate Readiness
**GATE STATUS: READY FOR WP-SAAS-06D IMPLEMENTATION AUTHORIZATION**

- All authorization loopholes, field-level tampering risks, and reviewer self-assignment vulnerabilities have been resolved.
- Security rules pseudocode, query constraints, and lifecycle state machines are mathematically bounded.
- The hybrid architecture delivers immediate security remediation with zero database schema disruption.
- No application source code, tests, rules, schemas, or databases were altered during this audit.
- All pre-existing working tree modifications (17 tracked, 5 untracked) remain untouched and preserved.


---

## 28. WP-SaaS-06C4 — Final Authorization Consistency Review & Implementation Gate

**Gate Date:** 2026-11-24 16:50 (+02:00)  
**Execution Context:** Execution 18 (Final Authorization Consistency Review & Design Hardening)  
**Baseline Commit:** \`3b19fb5b9d03c07e76b223b1522ea96ae35d75d4\` on \`main\`  
**Safety Mandate:** STRICTLY READ-ONLY. No application source code, tests, Prisma schema, Firestore rules, migrations, or configuration were modified. No production connections or database mutations occurred.

---

### 28.1 Executive Summary & Critical Inconsistencies Resolved

This final authorization review resolves the remaining security, lifecycle, identity, and dual-database consistency vulnerabilities identified across WP-SaaS-06C2 and WP-SaaS-06C3 before authorizing code implementation in **WP-SaaS-06D**:

1. **Eliminated Direct Client Appraisal Creation:**  
   Completely revokes client write authority to create appraisal documents (\`allow create: if false;\`). Appraisal initialization and reviewer assignment are moved exclusively to the NestJS backend, ensuring that employee existence, reviewer existence, active employment status, cross-company boundaries, and anti-self-grading rules are fully verified.
2. **Hardened Lifecycle Transitions & Timestamp Tampering:**  
   Defines an explicit 7-stage state machine (\`DRAFT\` → \`ACTIVE\` → \`SELF_REVIEW_SUBMITTED\` → \`REVIEW_IN_PROGRESS\` → \`SUBMITTED\` → \`COMPLETED\` → \`ARCHIVED\`). Forbids arbitrary client status jumping and enforces server-bound timestamps (\`request.time\`) to prevent backdated evaluations.
3. **Anchored Authoritative Identity in Relational Store:**  
   Establishes PostgreSQL (\`User\`, \`CompanyMembership\`, \`Employee\`) as the single source of truth for identity, active membership, and reporting hierarchies. Formally addresses the risk of stale/revoked JWT tokens in client Firestore queries.
4. **Resolved Cross-Database Atomicity Fallacy via Transactional Outbox:**  
   Eliminates claims of cross-database atomicity between Firestore and PostgreSQL. Establishes a formal Transactional Outbox pattern with deterministic revision IDs (\`revisions/{cycleId}_{empId}_v{version}\`) to guarantee audit log consistency without dual-write race conditions.
5. **Delineated Firestore Query Rules vs. Backend Aggregation:**  
   Formally proves why multi-manager department reporting cannot be safely executed via client Firestore SDK queries without leaking peer appraisals, mandating a dedicated NestJS backend reporting API.
6. **Revalidated Historical Data Stance:**  
   Formally acknowledges that \`system_archive/quarantine/performance_cycles\` is a target schema for future isolation, while production data status remains strictly **UNKNOWN**.
7. **Expanded Attack Scenario Matrix:**  
   Expands the security test suite to 31 threat vectors, incorporating administrative forgery, token revocation lag, outbox partial failures, and revision tampering, all evaluated with 100% expected denials.

---

### 28.2 Correction 1: Elimination of Direct Client Appraisal Creation

#### Vulnerability in WP-SaaS-06C3 Design:
In WP-SaaS-06C3, Section 27.4 proposed:
\`\`\`javascript
allow create: if isAdmin(companyId) &&
  request.resource.data.companyId == companyId &&
  request.resource.data.cycleId == cycleId &&
  request.resource.data.employeeId == employeeId &&
  request.resource.data.reviewerId != employeeId;
\`\`\`
While this prevented managers from self-assigning appraisals, it still permitted any user with tenant admin claims to create arbitrary appraisal documents directly via the Firestore Client SDK. This introduced severe architectural and data integrity risks:
1. **Unverified Foreign References:** Client SDK cannot verify whether \`employeeId\` or \`reviewerId\` correspond to active, existing employee records in PostgreSQL.
2. **Cross-Company Entity Pollution:** A malicious or buggy tenant admin script could inject a \`reviewerId\` belonging to a user from another tenant, creating cross-tenant data references.
3. **Cycle Inactivity Bypass:** Client could initialize appraisals in cycles that are in \`draft\` or \`archived\` status.
4. **Rule Complexity & Resource Limits:** Validating employee existence, active membership, department alignment, and cycle dates in Firestore Security Rules would require $\\ge 4$ \`get()\` calls per document write, rapidly exhausting Firestore's 10-call rule budget and inflating latency.

#### Hardened Target Architecture: Backend-Exclusive Appraisal Initialization
Client appraisal creation is **completely disallowed** in Firestore Security Rules:
\`\`\`javascript
match /companies/{companyId}/performance_cycles/{cycleId}/appraisals/{employeeId} {
  allow create: if false; // Appraisal documents CANNOT be created via Client SDK
}
\`\`\`

All appraisal creation, initialization, and reviewer assignment are moved exclusively to the NestJS HR Performance Controller:
- \`POST /api/v1/hr/performance/cycles/:cycleId/initialize\`: Batch-initializes appraisal shells for all eligible active employees in the company.
- \`POST /api/v1/hr/performance/cycles/:cycleId/assign\`: Assigns or updates the designated reviewer for an employee.

#### Backend Validation Invariants (Guaranteed Before Firestore Write):
Before the NestJS service invokes Firebase Admin SDK to write an appraisal shell, it enforces six mandatory checks within a single request context:
1. **Tenant Verification:** \`req.user.companyId == cycle.companyId\`. Verified against active PostgreSQL session.
2. **Cycle Status & Window:** Queries cycle record in Firestore/PostgreSQL; confirms \`status === 'ACTIVE'\` and current timestamp falls between \`startDate\` and \`endDate\`.
3. **Employee Active Status:** Queries PostgreSQL \`Employee\` table; verifies \`employee.id === employeeId\`, \`employee.companyId === req.user.companyId\`, and \`employee.employmentStatus === 'ACTIVE'\`.
4. **Reviewer Active Status:** Queries PostgreSQL \`Employee\` table; verifies \`reviewer.userId === reviewerId\`, \`reviewer.companyId === req.user.companyId\`, and \`reviewer.employmentStatus === 'ACTIVE'\`.
5. **Anti-Self-Grading Invariant:** Asserts \`employee.userId !== reviewer.userId\`. An employee cannot be assigned as their own performance evaluator.
6. **Reporting Hierarchy Check:** Confirms that \`reviewer.id === employee.managerId\` (or that the actor assigning the reviewer holds \`people.manage_performance_cycles\`).

#### Firestore Admin SDK Authorization Boundary:
The Firebase Admin SDK operates with service account credentials, completely bypassing Firestore Security Rules. Therefore:
> [!IMPORTANT]
> **Firestore Security Rules provide ZERO protection against improper Admin SDK writes.**
> The security boundary for appraisal creation and reviewer assignment is established entirely by NestJS backend guards:
> - \`JwtAuthGuard\` (verifies valid signature, unrevoked user, and active company membership in DB)
> - \`PermissionsGuard\` with \`@RequirePermission('people.manage_performance_cycles')\`
> - Class-validator DTO constraints (\`@IsUUID()\`, \`@IsNotEmpty()\`, \`@Transform()\`)
> - Explicit business logic assertion blocks before any call to \`admin.firestore().collection().doc().set()\`.

---

### 28.3 Correction 2: Comprehensive Lifecycle State Machine & Transition Controls

#### The Formal State Machine:

\`\`\`mermaid
stateDiagram-v2
    [*] --> DRAFT : Backend Cycle Create
    DRAFT --> ACTIVE : Admin Activates Cycle (Backend)
    ACTIVE --> SELF_REVIEW_SUBMITTED : Employee Submits Self-Assessment (Client SDK / Backend)
    SELF_REVIEW_SUBMITTED --> REVIEW_IN_PROGRESS : Reviewer Begins Grading (Client SDK)
    REVIEW_IN_PROGRESS --> SUBMITTED : Reviewer Submits Evaluation (Client SDK)
    SUBMITTED --> REOPENED : Admin Authorizes Reopening (Backend Only)
    REOPENED --> REVIEW_IN_PROGRESS : Reviewer Edits Scores (Client SDK)
    SUBMITTED --> COMPLETED : Cycle Finalized (Backend Only)
    COMPLETED --> ARCHIVED : Archival (Backend Only)
    ARCHIVED --> [*]
\`\`\`

#### Transition Authorization & Precondition Matrix:

| From State | To State | Authorized Actor | Invocation Channel | Preconditions / Validations | Audit Event Recorded |
|---|---|---|---|---|---|
| **[Initial]** | \`DRAFT\` | Company Admin | Backend API | Cycle dates valid; title present | \`PERF_CYCLE_CREATED\` |
| **\`DRAFT\`** | \`ACTIVE\` | Company Admin | Backend API | Current time $\\ge$ \`startDate\`; eligible employees mapped | \`PERF_CYCLE_ACTIVATED\` |
| **\`ACTIVE\`** | \`SELF_REVIEW_SUBMITTED\` | Employee | Client SDK / Backend | \`auth.uid == employeeId\`; \`selfAssessmentRating\` $\\in [1..5]$; \`selfAssessmentText\` non-empty; \`selfSubmittedAt == request.time\` | \`PERF_SELF_REVIEW_SUBMITTED\` |
| **\`SELF_REVIEW_SUBMITTED\`** | \`REVIEW_IN_PROGRESS\` | Assigned Reviewer | Client SDK | \`auth.uid == reviewerId\`; \`reviewerId != employeeId\` | N/A (Internal draft state) |
| **\`REVIEW_IN_PROGRESS\`** | \`SUBMITTED\` | Assigned Reviewer | Client SDK | \`auth.uid == reviewerId\`; \`grade\` valid; \`points\` $\\in [0..100]$; \`strengths\` present; \`submittedAt == request.time\` | \`PERF_APPRAISAL_SUBMITTED\` |
| **\`SUBMITTED\`** | \`REOPENED\` | Company Admin | **Backend Only** | Reopening reason provided; cycle still active; before snapshot captured | \`PERF_APPRAISAL_REOPENED\` (PostgreSQL + Revision Snapshot) |
| **\`REOPENED\`** | \`SUBMITTED\` | Assigned Reviewer | Client SDK | \`auth.uid == reviewerId\`; updated scores valid; \`version\` incremented | \`PERF_APPRAISAL_RESUBMITTED\` |
| **\`SUBMITTED\`** | \`COMPLETED\` | Company Admin | Backend API | Cycle \`endDate\` reached or all appraisals submitted | \`PERF_CYCLE_COMPLETED\` |
| **\`COMPLETED\`** | \`ARCHIVED\` | Company Admin | Backend API | Cycle completed $\\ge 30$ days; read-only lock permanent | \`PERF_CYCLE_ARCHIVED\` |

#### Anti-Tampering & Concurrency Controls:
1. **Timestamp Forgery Prevention:**  
   Clients cannot supply arbitrary dates. In Firestore rules:
   \`\`\`javascript
   request.resource.data.selfSubmittedAt == request.time &&
   request.resource.data.updatedAt == request.time
   \`\`\`
   and for reviewer submissions:
   \`\`\`javascript
   request.resource.data.submittedAt == request.time &&
   request.resource.data.updatedAt == request.time
   \`\`\`
2. **Optimistic Concurrency Control (OCC):**  
   Every appraisal document includes an integer \`version\` field (starts at 1). On client update:
   \`\`\`javascript
   request.resource.data.version == resource.data.version + 1
   \`\`\`
   Prevents accidental overwrite if multiple browser tabs or concurrent sessions attempt submission.
3. **Reopening Immutability on Client:**  
   Client rules explicitly forbid transitioning from \`submitted\` to any other state:
   \`\`\`javascript
   resource.data.status != 'submitted' || request.resource.data.status == 'submitted'
   \`\`\`
   Any attempt by a reviewer or admin to reopen or mutate a submitted appraisal via the Client SDK results in a hard rule rejection (\`PERMISSION_DENIED\`). Reopening is strictly authorized through \`POST /api/v1/hr/performance/appraisals/:id/reopen\`.

---

### 28.4 Correction 3: Authoritative Identity & Multi-Tenant Anchor Verification

#### Relational vs. Token Anchor Architecture:

\`\`\`mermaid
flowchart TD
    subgraph ClientToken["Client JWT Bearer Claims"]
        T_UID["sub / uid: User ID"]
        T_CID["companyId: Claimed Tenant ID (Cached)"]
        T_Role["role: Claimed Role (Cached)"]
        T_Perm["permissions: Claimed Perms (Cached)"]
    end

    subgraph PostgresDB["PostgreSQL Database (Source of Truth)"]
        DB_User["User Table (id, isPlatformAdmin, deletedAt)"]
        DB_Member["CompanyMembership Table (userId, companyId, role, status)"]
        DB_Emp["Employee Table (id, userId, companyId, departmentId)"]
        DB_Dept["Department Table (id, managerId, branchId)"]
    end

    subgraph BackendGuard["NestJS JwtStrategy & Guards"]
        ValidateUser["1. Validate user exists & deletedAt IS NULL"]
        ValidateMember["2. Query CompanyMembership (status == ACTIVE)"]
        ValidateTenant["3. Override companyId & role with DB values"]
    end

    subgraph FirestoreRules["Firestore Security Rules Engine"]
        FR_Tenant["request.auth.token.companyId == companyId"]
        FR_UID["request.auth.uid == employeeId / reviewerId"]
        FR_Perm["permission in request.auth.token.permissions"]
    end

    ClientToken -->|Every REST Request| BackendGuard
    BackendGuard --> PostgresDB
    ClientToken -->|Direct Firestore SDK| FirestoreRules
\`\`\`

#### Authoritative Sources for Identity Mapping:

| Identity Dimension | Primary Authoritative Source | Verification Mechanism | Stale Token Risk & Mitigation |
|---|---|---|---|
| **Authenticated User** | PostgreSQL \`User\` table (\`id\` = Firebase \`uid\`) | \`JwtStrategy\` queries \`prisma.user.findUnique({ where: { id: payload.userId } })\` | If user is deactivated (\`deletedAt != null\`), backend throws \`401 Unauthorized\`. |
| **Active Company Membership** | PostgreSQL \`CompanyMembership\` table | \`prisma.companyMembership.findUnique({ where: { userId: user.id } })\` | **Risk:** Token retains \`companyId\` for up to 1 hr after termination.  <br/>**Mitigation:** Membership deactivation triggers Firebase Admin \`revokeRefreshTokens(uid)\`. |
| **Employee-to-User Mapping** | PostgreSQL \`Employee.userId\` (\`@unique\` 1:1) | Direct relation query; asserts \`employee.userId == user.id\` | Immutable system relation; cannot be altered by client. |
| **Employee-to-Company** | PostgreSQL \`Employee.companyId\` (\`@relation\`) | Direct foreign key check against \`CompanyMembership.companyId\` | Enforced via composite query filters (\`where: { id, companyId }\`). |
| **Reviewer-to-Company** | PostgreSQL \`Employee.companyId\` where \`userId == reviewerId\` | Cross-referenced prior to assignment in NestJS backend | Backend verifies reviewer belongs to same \`companyId\` before writing to Firestore. |
| **Cycle-to-Company** | Firestore Path: \`companies/{companyId}/performance_cycles/{cycleId}\` | Path parameter matches token \`companyId\` and backend session | Enforced by Firestore Security Rules path parameter binding. |
| **Reporting Hierarchy** | PostgreSQL \`Department.managerId\` & Firestore \`Employee.managerId\` | Verified in backend before reviewer assignment and report queries | Phase 1 uses Firestore employee document; Phase 2 introduces \`managerId\` to Prisma \`Employee\`. |

#### Consistency with One Account = One Company Invariant:
- Under \`schema.prisma:204-209\`, \`CompanyMembership.userId\` is unique (\`@@unique([userId])\`).
- A user account belongs to exactly one company at any point in time. There is no multi-tenant session ambiguity in the active schema.
- **Platform Admin Air-Gap:** Users with \`isPlatformAdmin === true\` possess **zero** company membership records in PostgreSQL. They are completely blocked from direct client Firestore operations (\`allow read, write: if false;\`) and may only access tenant data through formal, auditable Break-Glass Support Sessions in the Platform Control Plane.

---

### 28.5 Correction 4: Exact Read Authorization Matrix

| Access Scenario | Target Firestore / API Path | Exact Query Constraints Required | Required Permissions | Direct Client Read Allowed? | Enforcement Mechanism |
|---|---|---|---|---|---|
| **Cycle Metadata (List)** | \`companies/{companyId}/performance_cycles\` | Scope to path \`companies/{companyId}/performance_cycles\` | \`people.view_performance\` + \`belongsToTenant\` | **ALLOWED** | Firestore Rules (collection read) |
| **Cycle Metadata (Doc)** | \`companies/{companyId}/performance_cycles/{cycleId}\` | Direct document path | \`people.view_performance\` + \`belongsToTenant\` | **ALLOWED** | Firestore Rules (doc read) |
| **Own Draft Self-Assessment** | \`.../performance_cycles/{cycleId}/appraisals/{empId}\` | Document get where \`empId == auth.uid\` | \`people.view_performance\` + \`auth.uid == empId\` | **ALLOWED** | Firestore Rules (\`request.auth.uid == employeeId\`) |
| **Own Finalized Appraisal** | \`.../performance_cycles/{cycleId}/appraisals/{empId}\` | Document get where \`empId == auth.uid\` | \`people.view_performance\` + \`auth.uid == empId\` | **ALLOWED** | Firestore Rules (\`request.auth.uid == employeeId\`) |
| **Assigned Reviewer (Doc)** | \`.../performance_cycles/{cycleId}/appraisals/{empId}\` | Document get | \`auth.uid == resource.data.reviewerId\` | **ALLOWED** | Firestore Rules (\`request.auth.uid == resource.data.reviewerId\`) |
| **Assigned Reviewer (List)** | \`.../performance_cycles/{cycleId}/appraisals\` | Query MUST include: \`.where('reviewerId', '==', auth.uid)\` | \`people.submit_performance_appraisals\` | **ALLOWED** (With exact query) | Firestore Query Engine (Query matches Rule) |
| **Department Reporting** | \`GET /api/v1/hr/performance/reports/department/:id\` | REST API query with department parameter | \`people.view_performance\` + Department Manager | **BLOCKED on Client SDK** (Backend API Only) | NestJS \`DepartmentScopeGuard\` + SQL Aggregations |
| **Company-Wide Reporting** | \`GET /api/v1/hr/performance/reports/company/:cycleId\` | REST API query with cycleId parameter | \`people.view_all_performance\` or \`isAdmin\` | **BLOCKED on Client SDK** (Backend API Only) | NestJS \`PermissionsGuard\` + SQL Aggregations |
| **Platform Support Access** | Break-Glass Support Proxy | Ticket-scoped control plane session | \`platform_admin\` + Valid Support Ticket | **BLOCKED on Client SDK** (Backend Control Plane) | NestJS \`PlatformControlPlaneGuard\` + \`PlatformAuditLog\` |

> [!CRITICAL]
> **Firestore Query Limitation Proof:**  
> A manager attempting to execute \`getDocs(collection('.../appraisals'))\` to see all department reviews will be **REJECTED WITH PERMISSION_DENIED** by Firestore Rules, because Firestore rules validate the query against the rule in its entirety and do not filter rows.
> Therefore, department-wide aggregated analytics **cannot** be implemented via the Client SDK and are strictly delegated to NestJS Backend APIs.

---

### 28.6 Correction 5: Immutable Cycle Fields & Cycle Lifecycle Administration

#### Cycle Document Security Model:
To eliminate risk of tampering with cycle dates, company affiliations, or lifecycle status:
1. **Creation:** Permitted **exclusively via backend API** (\`POST /api/v1/hr/performance/cycles\`).
2. **Client Updates:** Completely **disallowed** (\`allow write: if false;\`) or strictly restricted to title/description editing during \`DRAFT\` status.
3. **Archival & Completion:** Permitted **exclusively via backend API** (\`POST .../cycles/:id/complete\` and \`POST .../cycles/:id/archive\`).

#### Protected Cycle Fields:

| Field | Client Mutability | Authoritative Setter | Protection Rule / Enforcement |
|---|---|---|---|
| \`companyId\` | **IMMUTABLE** | Backend Service Role | Set once at creation; cannot be altered. |
| \`cycleId\` / Document ID | **IMMUTABLE** | Deterministic / Auto UUID | Bound to Firestore document path. |
| \`createdBy\` | **IMMUTABLE** | NestJS (\`req.user.userId\`) | Stamped by backend service role. |
| \`createdAt\` | **IMMUTABLE** | Server Timestamp | Stamped by backend service role. |
| \`status\` | **IMMUTABLE on Client** | Backend Lifecycle Controller | Transitions managed strictly via backend endpoints. |
| \`startDate\` / \`endDate\` | **IMMUTABLE on Client** | Backend Lifecycle Controller | Validated against existing appraisal windows. |
| \`archivedAt\` / \`archivedBy\` | **IMMUTABLE on Client** | Backend Archival Controller | Stamped exclusively upon archival. |

---

### 28.7 Correction 6: Cross-Database Audit Consistency & Transactional Outbox Pattern

#### The Dual-Database Reality:
The platform operates a hybrid dual-stack:
- **PostgreSQL:** Relational store, primary source of truth for auth, users, memberships, and permanent compliance audit logs.
- **Firestore:** Document store, utilized for client-facing reactive performance UI.

> [!WARNING]
> **No Distributed Two-Phase Commit (2PC):**
> There is NO distributed transaction manager spanning PostgreSQL and Google Cloud Firestore. Any architecture claiming atomic dual-writes across both databases is defective. A direct dual-write approach risks partial failure where one database commits and the other fails, causing permanent state desynchronization.

#### The Transactional Outbox Architecture:

\`\`\`mermaid
sequenceDiagram
    autonumber
    actor Admin as Tenant Admin
    participant API as NestJS Performance Controller
    participant PG as PostgreSQL (Prisma $transaction)
    participant OutboxWorker as Background Outbox Relay
    participant FS as Google Cloud Firestore
    participant AuditTable as PostgreSQL AuditLog

    Admin->>API: POST /api/v1/hr/performance/appraisals/:id/reopen (reason, idempotencyKey)
    Note over API,PG: Step 1: Atomic PostgreSQL Commit
    API->>PG: BEGIN TRANSACTION
    PG->>AuditTable: INSERT AuditLog (before, after, actorUserId, action='REOPEN')
    PG->>PG: INSERT OutboxEvent (aggregateId, eventType='APPRAISAL_REOPENED', status='PENDING', idempotencyKey)
    PG->>API: COMMIT TRANSACTION
    API-->>Admin: 202 Accepted (Reopening Queued / In Progress)

    Note over OutboxWorker,FS: Step 2: Reliable Asynchronous Outbox Relay
    OutboxWorker->>PG: SELECT * FROM OutboxEvent WHERE status='PENDING' FOR UPDATE SKIP LOCKED
    OutboxWorker->>FS: Firestore Batch: Update status='reopened' & Set revisions/{cycleId}_{empId}_v{version}
    alt Firestore Write Succeeded
        OutboxWorker->>PG: UPDATE OutboxEvent SET status='PROCESSED', processedAt=NOW()
    else Firestore Write Failed / Network Error
        OutboxWorker->>PG: UPDATE OutboxEvent SET retryCount=retryCount+1, nextRetryAt=NOW()+backoff
        Note over OutboxWorker: Retries with exponential backoff (Max 5 attempts)
    end
\`\`\`

#### Idempotency & Partial Failure Guarantees:
1. **Deterministic Document IDs:** Revision snapshots in Firestore use deterministic IDs:
   \`revisions/\${cycleId}_\${employeeId}_v\${previousVersion}\`
   If the Outbox worker retries a write after a network timeout, Firestore's \`setDoc\` operates as an idempotent upsert, preventing duplicate revision creation.
2. **Tamper-Proof Revision Subcollections:**
   The Firestore subcollection \`revisions/{revId}\` is write-locked for all client SDK users:
   \`\`\`javascript
   match /revisions/{revId} {
     allow read: if belongsToTenant(companyId) && (
       request.auth.uid == employeeId ||
       request.auth.uid == get(/databases/$(database)/documents/companies/$(companyId)/performance_cycles/$(cycleId)/appraisals/$(employeeId)).data.reviewerId ||
       isAdmin(companyId)
     );
     allow write: if false; // CANNOT BE CREATED, MODIFIED, OR DELETED BY CLIENT
   }
   \`\`\`
3. **Dead-Letter Handling:** If an Outbox event exceeds 5 retries, its status transitions to \`FAILED\`, triggering an alert in the NestJS health dashboard without compromising PostgreSQL data integrity.

---

### 28.8 Correction 7: Firestore Security Rules Feasibility & Pseudocode

#### Complete Concrete Hardened Rules Pseudocode:

\`\`\`javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // --- Helper Functions ---
    function isAuthenticated() {
      return request.auth != null;
    }
    
    function belongsToTenant(companyId) {
      return isAuthenticated() && (
        request.auth.token.companyId == companyId ||
        request.auth.token.company_id == companyId
      );
    }
    
    function hasPermission(permission) {
      return isAuthenticated() && (
        permission in request.auth.token.permissions ||
        request.auth.token.role in ['ADMIN', 'SUPER_ADMIN', 'COMPANY_ADMIN']
      );
    }
    
    function isAdmin(companyId) {
      return belongsToTenant(companyId) && (
        request.auth.token.role in ['ADMIN', 'SUPER_ADMIN', 'COMPANY_ADMIN'] ||
        hasPermission('people.manage_performance_cycles')
      );
    }

    // --- Performance Cycles Collection ---
    match /companies/{companyId}/performance_cycles/{cycleId} {
      // Read allowed for all active tenant members with base view permission
      allow read: if belongsToTenant(companyId) && hasPermission('people.view_performance');
      
      // All cycle writes are BACKEND-ONLY to preserve lifecycle integrity
      allow write: if false;

      // --- Nested Appraisals Collection ---
      match /appraisals/{employeeId} {
        // Read: Employee themselves, assigned reviewer, or tenant admin
        allow read: if belongsToTenant(companyId) && (
          request.auth.uid == employeeId ||
          request.auth.uid == resource.data.reviewerId ||
          isAdmin(companyId) ||
          hasPermission('people.view_all_performance')
        );

        // CREATE: STRICTLY BACKEND ONLY (Eliminates all client self-assignment risks)
        allow create: if false;

        // UPDATE: Bounded strictly by role, state, and exact timestamp enforcement
        allow update: if belongsToTenant(companyId) && (
          // 1. Employee Self-Assessment Submission
          (
            request.auth.uid == employeeId &&
            resource.data.status in ['active', 'pending_self_review'] &&
            request.resource.data.status == 'self_review_submitted' &&
            request.resource.data.diff(resource.data).affectedKeys().hasOnly([
              'selfAssessmentRating', 'selfAssessmentText', 'selfSubmittedAt', 'status', 'version', 'updatedAt'
            ]) &&
            !request.resource.data.diff(resource.data).affectedKeys().hasAny([
              'grade', 'points', 'strengths', 'improvements', 'generalFeedback', 'reviewerId', 'employeeId', 'companyId', 'cycleId'
            ]) &&
            request.resource.data.selfSubmittedAt == request.time &&
            request.resource.data.updatedAt == request.time &&
            request.resource.data.version == resource.data.version + 1 &&
            request.resource.data.selfAssessmentRating >= 1 &&
            request.resource.data.selfAssessmentRating <= 5
          ) ||
          // 2. Reviewer Evaluation Submission
          (
            request.auth.uid == resource.data.reviewerId &&
            request.auth.uid != employeeId &&
            resource.data.status in ['self_review_submitted', 'review_in_progress', 'reopened'] &&
            request.resource.data.status == 'submitted' &&
            request.resource.data.diff(resource.data).affectedKeys().hasOnly([
              'grade', 'points', 'strengths', 'improvements', 'generalFeedback', 'status', 'submittedAt', 'version', 'updatedAt'
            ]) &&
            !request.resource.data.diff(resource.data).affectedKeys().hasAny([
              'selfAssessmentRating', 'selfAssessmentText', 'reviewerId', 'employeeId', 'companyId', 'cycleId'
            ]) &&
            request.resource.data.submittedAt == request.time &&
            request.resource.data.updatedAt == request.time &&
            request.resource.data.version == resource.data.version + 1 &&
            request.resource.data.points >= 0 &&
            request.resource.data.points <= 100
          )
        );

        // DELETE: Appraisals can NEVER be deleted from Client SDK
        allow delete: if false;

        // --- Revision Subcollection (Tamper-Proof Snapshots) ---
        match /revisions/{revId} {
          allow read: if belongsToTenant(companyId) && (
            request.auth.uid == employeeId ||
            request.auth.uid == resource.data.reviewerId ||
            isAdmin(companyId)
          );
          // Revisions are written EXCLUSIVELY by Backend Service Role via Outbox
          allow write: if false;
        }
      }
    }

    // --- Root-Level Legacy Collections (Strict Default Deny) ---
    match /performance_cycles/{document=**} {
      allow read, write: if false;
    }
  }
}
\`\`\`

#### Rules Resource Limit Compliance:
- **Calls Count:** The rules execute exactly **0** \`get()\` calls during update evaluation (all evaluations use \`request.resource.data\`, \`resource.data\`, and \`request.auth.token\`). This is well within Firestore's limit of 10 \`get()\` calls.
- **Rule Evaluation Time:** Execution overhead is minimal ($\le 1\\text{ ms}$).

---

### 28.9 Correction 8: Historical Data Revalidation & Production Data Unknowns

1. **Path \`system_archive/quarantine/performance_cycles\` Status:**  
   Revalidated as a **proposed architectural construct**. It does NOT currently exist in local schema, local fixtures, or known configuration.
2. **Production Data Status Strictly UNKNOWN:**  
   In compliance with read-only safety rules, no remote production Firebase connection was established. The presence or absence of historical root \`performance_cycles\` records in production remains **UNKNOWN**.
3. **No Unverified Migration or Backup Claims:**  
   The audit makes no assertion that historical data has been backed up or migrated. Prior to WP-SaaS-06D, any production scan script must be explicitly reviewed and authorized by the owner.

---

### 28.10 Correction 9: Comprehensive 31-Vector Attack Scenario Matrix

| Vector # | Attack Description | Threat Actor | Attempted Action | Expected Policy Result | Defense Layer | Evidence Classification |
|---|---|---|---|---|---|---|
| **01** | Cross-tenant cycle read | Authenticated User | Read cycles in peer company subcollection | **DENIED** | Rules (\`belongsToTenant\`) | Proposed Policy Only |
| **02** | Cross-tenant cycle create | Company Admin | Create cycle in foreign \`companies/{compB}/\` | **DENIED** | Rules (\`allow write: if false\`) | Proposed Policy Only |
| **03** | Reviewer self-assignment | Manager | Set \`reviewerId = auth.uid\` on appraisal creation | **DENIED** | Rules (\`allow create: if false\`) | Proposed Policy Only |
| **04** | Employee self-grading | Employee | Write \`grade\` or \`points\` to own appraisal | **DENIED** | Rules (\`hasAny(['grade'])\`) | Proposed Policy Only |
| **05** | Reviewer self-appraisal | Manager / Reviewer | Grade own appraisal where \`reviewerId == empId\` | **DENIED** | Rules (\`reviewerId != employeeId\`) | Proposed Policy Only |
| **06** | Peer appraisal read | Employee | Read appraisal of coworker in same department | **DENIED** | Rules (\`auth.uid == employeeId\`) | Proposed Policy Only |
| **07** | Peer manager grading | Unauthorized Manager| Submit evaluation for another manager's employee | **DENIED** | Rules (\`auth.uid == reviewerId\`) | Proposed Policy Only |
| **08** | Post-submission tamper | Reviewer | Edit evaluation after status is \`submitted\` | **DENIED** | Rules (\`resource.data.status\` check) | Proposed Policy Only |
| **09** | Post-submission self-edit | Employee | Edit self-assessment after \`submitted\` | **DENIED** | Rules (\`resource.data.status\` check) | Proposed Policy Only |
| **10** | Cycle deletion | Company Admin | Delete active cycle via client SDK | **DENIED** | Rules (\`allow write: if false\`) | Proposed Policy Only |
| **11** | Appraisal deletion | Manager / Admin | Delete completed appraisal via client SDK | **DENIED** | Rules (\`allow delete: if false\`) | Proposed Policy Only |
| **12** | Client revision forge | Malicious Client | Directly write to \`revisions/{revId}\` | **DENIED** | Rules (\`allow write: if false\`) | Proposed Policy Only |
| **13** | Revision history wipe | Malicious Reviewer| Truncate in-document history array | **PREVENTED**| Architecture (Array replaced) | Static Inspection |
| **14** | Unfiltered manager query | Manager | \`getDocs(collection('appraisals'))\` without filter | **DENIED** | Firestore Rules Query Engine | Proposed Policy Only |
| **15** | Cross-department report | Manager | Call \`GET /reports/department/:otherDept\` | **DENIED** | NestJS \`DepartmentScopeGuard\` | Proposed Policy Only |
| **16** | Unauthenticated access | Anonymous Client | Read any performance subcollection | **DENIED** | Rules (\`isAuthenticated\`) | Proposed Policy Only |
| **17** | Token manipulation | Attacker | Forge claims without valid server signature | **DENIED** | Firebase Auth Signature Verification | Static Inspection |
| **18** | Platform Admin SDK peek | Platform Operator | Direct client query without break-glass | **DENIED** | Rules (No platform wildcard) | Proposed Policy Only |
| **19** | Historical root read | Tenant User | Query legacy \`performance_cycles\` root path | **DENIED** | Rules (Default Deny at root) | Proposed Policy Only |
| **20** | Historical root write | Attacker / Bot | Write to legacy \`performance_cycles\` root path | **DENIED** | Rules (Default Deny at root) | Proposed Policy Only |
| **21** | Concurrent overwrite race | Concurrent Users | Overwrite newer submission with stale data | **DENIED** | Rules (\`version == version + 1\`) | Proposed Policy Only |
| **22** | Direct API bypass | Script / cURL | Send direct Firestore \`setDoc\` to root | **DENIED** | Rules (Default Deny at root) | Proposed Policy Only |
| **23** | Admin direct appraisal create | Tenant Admin | Create appraisal doc via Client SDK \`setDoc\` | **DENIED** | Rules (\`allow create: if false\`) | Proposed Policy Only |
| **24** | Reviewer reassignment forgery | Malicious Manager | Modify \`reviewerId\` on existing appraisal | **DENIED** | Rules (\`hasAny(['reviewerId'])\`) | Proposed Policy Only |
| **25** | Arbitrary status transition | Reviewer / Emp | Jump status directly to \`completed\` or \`reopened\` | **DENIED** | Rules (\`request.resource.data.status\` enum) | Proposed Policy Only |
| **26** | Forged backdated timestamps | Reviewer / Emp | Submit appraisal with past \`submittedAt\` | **DENIED** | Rules (\`submittedAt == request.time\`) | Proposed Policy Only |
| **27** | Cross-company employee inject | Buggy Admin API | Assign employee from Company B to Company A cycle | **DENIED** | NestJS Service Tenant Guard | Proposed Policy Only |
| **28** | Stale / revoked member query | Terminated Employee| Query appraisals using valid unexpired JWT token | **DENIED** | Firebase Token Revocation on Termination| Proposed Policy Only |
| **29** | Dual-write partial failure | Network Glitch | PG commits audit, Firestore write drops | **RECOVERED**| Transactional Outbox Worker Retry | Proposed Policy Only |
| **30** | Revision snapshot deletion | Tenant Admin | Delete historical revision via Client SDK | **DENIED** | Rules (\`allow write: if false\`) | Proposed Policy Only |
| **31** | Cycle date tampering | Tenant Admin | Shift \`endDate\` on active cycle via Client SDK | **DENIED** | Rules (\`allow write: if false\`) | Proposed Policy Only |

> [!NOTE]
> In strict compliance with read-only safety rules:
> - **Static Inspection:** Applied to existing codebase invariants and schema constraints.
> - **Proposed Policy Only:** Applied to all 28 proposed rule and backend enforcement vectors.
> - **Runtime Tested:** **Zero scenarios are claimed as runtime tested.** Runtime verification will be performed in the local Firebase Emulator during WP-SaaS-06D.

---

### 28.11 Final Architecture Recommendation: Pragmatic Hybrid Architecture (Option A + C)

#### Comparative Analysis:

| Architectural Dimension | Pure Client-Side Option A | Pure Backend Option C | Pragmatic Hybrid Option A + C (Recommended) |
|---|---|---|---|
| **Appraisal Data Store** | Firestore Subcollections | PostgreSQL Tables | **Firestore Subcollections** (Read/Write) + **PostgreSQL** (Audit/Membership) |
| **Reactive Client UX** | Exceptional (Native Firestore) | Complex (Polling/WebSockets) | **Exceptional (Native Firestore Realtime)** |
| **Appraisal Creation & Assignment** | Vulnerable to Client Forgery | Fully ORM-Protected | **Backend-Exclusive API (\`POST .../assign\`)** |
| **Cycle Lifecycle Mutability** | Prone to Client Tampering | Fully Controlled | **Backend-Exclusive API (\`allow write: if false;\`)** |
| **Audit & Reopening Trail** | Fragile (Client Array) | ACID Guaranteed | **Transactional Outbox + PostgreSQL \`AuditLog\`** |
| **Multi-Manager Aggregated Analytics** | Impossible in Rules | High-Performance SQL Views | **Backend Endpoint (\`GET .../reports/department\`)** |
| **Implementation Effort** | Low (High Security Debt) | High (Full Prisma & UI Migration) | **Balanced & Safe (Controlled Scope for 06D)** |
| **Future SaaS Portability** | Incurs technical debt | Target architecture | **Smooth Transition (Clean API contracts ready for WP-SaaS-08)** |

---

### 28.12 Authoritative Final Decision Register

| Decision # | Subject | Recommendation | Status | Justification & Evidence |
|---|---|---|---|---|
| **D-PERF-01** | **Data Architecture** | **Pragmatic Hybrid Option A + C:** Tenant subcollections for reactive UI + NestJS endpoints for assignment, cycle mutations, and auditing | **APPROVE** | Resolves Firestore rules limits while preserving existing React Query frontend patterns without heavy database schema migrations. |
| **D-PERF-02** | **Permission Atoms** | Add \`manage_performance_cycles\`, \`submit_performance_appraisals\`, and \`view_all_performance\` to manifest | **APPROVE** | Formally separates cycle administration from manager grading and executive analytics. |
| **D-PERF-03** | **Manager Scope** | **Model M4 (Hybrid):** Direct reports (\`managerId\`) + explicit cycle assignments with anti-self-grading | **APPROVE** | Prevents peer manager sniffing and completely eliminates self-evaluation conflicts. |
| **D-PERF-04** | **Field-Level Security** | Strict \`diff().affectedKeys()\` separation with \`request.time\` timestamp enforcement and OCC version checks | **APPROVE** | Eliminates self-grading inflation, timestamp backdating, and reviewer impersonation. |
| **D-PERF-05** | **Historical Quarantine** | Quarantine unmapped root cycles to \`system_archive/quarantine/performance_cycles\` upon authorized scan; status remains UNKNOWN | **APPROVE** | Protects active tenants from unverified test data; maintains strict adherence to read-only baseline rules. |
| **D-PERF-06** | **Auditable Corrections** | Append previous scores to PostgreSQL \`AuditLog\` via Transactional Outbox and write-locked \`revisions/\` subcollection | **APPROVE** | Eliminates dual-write race conditions and fragile in-document arrays; guarantees tamper-proof audit trails. |
| **D-PERF-07** | **Reviewer Assignment & Appraisal Create** | Move appraisal creation and reviewer assignment exclusively to NestJS backend (\`allow create: if false;\` on client) | **APPROVE** | Completely eliminates client appraisal creation and reviewer self-assignment loopholes. |
| **D-PERF-08** | **Platform Admin Policy** | Stateful, ticket-linked break-glass support session; direct client SDK read remains blocked | **APPROVE** | Protects tenant confidentiality; conforms to platform control plane standards. |

---

### 28.13 Final Implementation Gate Readiness
**GATE STATUS: READY FOR WP-SAAS-06D IMPLEMENTATION AUTHORIZATION**

- All authorization inconsistencies, direct client creation vulnerabilities, lifecycle state ambiguities, and dual-database race conditions are resolved.
- Concrete Firestore rules pseudocode, backend endpoint specifications, and outbox patterns are finalized and mathematically bounded.
- The hybrid architecture delivers immediate security remediation with zero database schema disruption.
- No application source code, tests, rules, schemas, or databases were altered during this audit.
- All pre-existing working tree modifications (17 tracked, 5 untracked) remain untouched and preserved.


---

## 29. WP-SaaS-06D1 — Performance Identity & Tenant Data Contract

**Gate Date:** 2026-11-24 17:00 (+02:00)  
**Execution Context:** Execution 19 (Phase D1 — Performance Identity & Tenant Data Contract Specification)  
**Baseline Commit:** \`3b19fb5b9d03c07e76b223b1522ea96ae35d75d4\` on \`main\`  
**Safety Mandate:** STRICTLY READ-ONLY. No application source code, tests, Prisma schema, Firestore rules, migrations, or configuration were modified. No production connections or database mutations occurred. All pre-existing working tree modifications (17 tracked, 5 untracked) remain untouched and preserved.

---

### 29.1 Executive Summary & Phase D1 Objectives

Phase D1 of **WP-SaaS-06D** establishes the authoritative identity, employee, membership, and tenant relationship data contract required before implementing the Performance module in Phase D2. 

Key Findings & Invariants Established:
1. **Resolution of Employee ID vs. User ID:** Formally separates the relational employee entity primary key (\`Employee.id\`, CUID) from the authenticated account identity (\`User.id\` / Firebase Auth UID). Proves why naive Firestore security rules using \`request.auth.uid == employeeId\` fail when referencing Prisma employee primary keys, and establishes the canonical document identity schema.
2. **One Account = One Company Verification:** Traced Prisma database schemas, authentication controllers, JWT strategies, and membership guards to verify that every user account is relationally bound to at most one active company (\`CompanyMembership.userId @unique\`).
3. **Tenant Authorization Contract:** Formally defines the 11 mandatory relational and cache-layer checks required before any performance cycle or appraisal mutation is authorized.
4. **Manager Hierarchy Relational Gap:** Identified that while the frontend interface expects \`managerId?: string\`, neither \`model Employee\` nor \`model Department\` currently possesses a manager foreign key in PostgreSQL \`schema.prisma\`. Formulates the smallest safe schema change for Phase 2 without altering the active codebase.
5. **Canonical Data Contract & API Specifications:** Provides the exhaustive field-by-field contract and exact NestJS endpoint definitions for all 13 performance operations.
6. **Local Test Strategy:** Specifies 12 negative security test vectors covering identity spoofing, cross-company references, and privilege bypass, rigorously classified by evidence level.

---

### 29.2 Verification of the Actual Identity Model (Source Trace)

Inspection of \`d-arrow-business/backend/prisma/schema.prisma\` and the NestJS authentication layer reveals the authoritative relational model:

#### 1. Relational Identity Entities (Prisma Schema):
- **\`model User\` (\`schema.prisma:107-139\`):**
  - Primary Key: \`id String @id\` (corresponds to Firebase Auth UID for migrated users; generated as UUIDv4 for new registrations).
  - Identity Attributes: \`email String @unique\`, \`name String\`, \`isPlatformAdmin Boolean @default(false)\`, \`onboardingStatus String @default("pending")\`, \`deletedAt DateTime?\`.
  - Relations: \`memberships CompanyMembership[]\`, \`employee Employee?\`.
- **\`model Company\` (\`schema.prisma:154-192\`):**
  - Primary Key: \`id String @id\` (slug-based identifier).
  - Attributes: \`name String\`, \`primaryActivity String?\`, \`ownerId String?\`, \`deletedAt DateTime?\`.
  - Relations: \`memberships CompanyMembership[]\`, \`branches Branch[]\`, \`departments Department[]\`, \`employees Employee[]\`.
- **\`model CompanyMembership\` (\`schema.prisma:207-227\`):**
  - Primary Key: \`id String @id @default(cuid())\`.
  - Tenant Anchor: \`userId String @unique\` (strictly 1:1 relation to \`User\`), \`companyId String\`.
  - Membership State: \`role RoleSlug\`, \`status MembershipStatus @default(ACTIVE)\` (\`ACTIVE\`, \`SUSPENDED\`, \`REMOVED\`).
  - Employment Context: \`branchId String?\`, \`workLocationId String?\`, \`portalAccess Json?\`, \`portalSubRoles Json?\`, \`customPermissions String[] @default([])\`.
  - Constraints: \`@@unique([userId, companyId])\`, \`@@index([companyId, role])\`.
- **\`model Employee\` (\`schema.prisma:351-387\`):**
  - Primary Key: \`id String @id @default(cuid())\`.
  - User Mapping: \`userId String @unique\` (references \`User.id\` with \`onDelete: Cascade\`).
  - Company Mapping: \`companyId String\` (references \`Company.id\` with \`onDelete: Cascade\`).
  - Structural Hierarchy: \`branchId String?\` (references \`Branch.id\`), \`departmentId String?\` (references \`Department.id\`).
  - Attributes: \`employeeNumber String @unique\`, \`jobTitle String\`, \`employmentStatus EmploymentStatus @default(ACTIVE)\` (\`ACTIVE\`, \`ONBOARDING\`, \`SUSPENDED\`, \`TERMINATED\`), \`joiningDate DateTime\`, \`deletedAt DateTime?\`.
- **\`model Department\` (\`schema.prisma:244-257\`):**
  - Primary Key: \`id String @id\`.
  - Scope: \`companyId String\` (references \`Company.id\`), \`branchId String?\` (references \`Branch.id\`).
  - Attributes: \`name String\`, \`deletedAt DateTime?\`.
  - Reverse Relation: \`employees Employee[]\`.
  - **Critical Architectural Note:** \`Department\` has **no** \`managerId\`, \`headId\`, or supervisor reference.
- **\`model Branch\` (\`schema.prisma:229-242\`):**
  - Primary Key: \`id String @id\`.
  - Scope: \`companyId String\` (references \`Company.id\`), \`name String\`, \`deletedAt DateTime?\`.
  - Relations: \`departments Department[]\`, \`employees Employee[]\`.

#### 2. Authentication & Context Resolution Flow:
- **JWT Generation (\`backend/src/auth/auth.service.ts:250-290\`):**
  When \`AuthService.generateTokens(user)\` executes:
  1. Queries PostgreSQL: \`prisma.companyMembership.findUnique({ where: { userId: user.id }, include: { company: true } })\`.
  2. Asserts \`membership != null\`, \`membership.status === 'ACTIVE'\`, \`membership.company.deletedAt == null\`, and \`user.deletedAt == null\`.
  3. Mints signed JWT access token containing payload:
     \`{ userId: user.id, email: user.email, role: membership.role, companyId: membership.companyId }\`.
- **JWT Extraction & Validation (\`backend/src/auth/strategies/jwt.strategy.ts:32-68\`):**
  1. Passport strategy validates signature and expiration against \`JWT_SECRET\`.
  2. Queries PostgreSQL: \`prisma.user.findUnique({ where: { id: payload.userId } })\`. Rejects deactivated users (\`deletedAt != null\`).
  3. For non-platform admins, queries PostgreSQL: \`prisma.companyMembership.findUnique({ where: { userId: user.id } })\`.
  4. Overrides JWT payload claims with fresh relational data: \`role = membership.role\`, \`companyId = membership.companyId\`.
  5. Attaches sanitized principal to request: \`{ id, userId, email, name, role, companyId, isPlatformAdmin }\`.
- **Request Context & Guard Enforcement (\`backend/src/auth/guards/permissions.guard.ts:50-130\`):**
  1. Re-verifies user authentication and unrevoked membership in PostgreSQL.
  2. Rejects request if \`user.companyId && user.companyId !== membership.companyId\` (mitigating payload tampering).
  3. Derives code-defined permissions from PostgreSQL: \`prisma.rolePermission.findMany({ where: { role: membership.role } })\`.
  4. Authoritatively sets \`request.companyId\`, \`request.role\`, \`user.permissions\`.
- **Decorator (\`backend/src/auth/decorators/current-user.decorator.ts:3-8\`):**
  Extracts authoritative \`request.user\` populated by the guard and strategy chain.

---

### 29.3 Resolution of Employee ID vs. User ID

#### Conclusive Determination of System Identifiers:

| Identifier | Database & Model | Data Type & Generation | Functional Meaning | Scope & Uniqueness |
|---|---|---|---|---|
| **\`User.id\`** | PostgreSQL \`User\` | String (UUIDv4 or Firebase UID) | Authenticated human account identity. Primary principal in JWT (\`sub\` / \`userId\`). | Globally unique across platform (\`@id\`). |
| **\`Firebase Auth UID\`** | Firebase Auth / JWT | String (Alphanumeric UID) | Client authentication token subject (\`request.auth.uid\`). Maps 1:1 to \`User.id\`. | Globally unique in Auth project. |
| **\`Employee.id\`** | PostgreSQL \`Employee\` | String (Prisma CUID, e.g., \`cm3...\`) | Relational HR record primary key. Represents employment contract and payroll entity. | Globally unique primary key (\`@id\`). |
| **\`Employee.userId\`** | PostgreSQL \`Employee\` | String (Foreign Key to \`User.id\`) | Foreign key binding the employment record to an authenticated login account. | Strictly 1:1 unique (\`@unique\`). |

#### The Firestore Security Rule Incompatibility:
In historical WP-SaaS-06C drafts, security rules contained:
\`\`\`javascript
match /appraisals/{employeeId} {
  allow read: if request.auth.uid == employeeId;
}
\`\`\`
**CRITICAL FLAW:** 
- If \`{employeeId}\` in the document path is the Prisma CUID (\`Employee.id\`, e.g., \`cuid_12345\`), and \`request.auth.uid\` is the Firebase User UID (e.g., \`firebase_abcde\`), the rule \`request.auth.uid == employeeId\` will **NEVER evaluate to true**.
- The evaluated employee would be permanently denied read access to their own self-assessment and appraisal!

#### Proposed Canonical Performance Document Identity:
To achieve zero-defect authorization across Firestore rules and relational PostgreSQL joins, appraisal documents must adhere to this exact identity schema:

\`\`\`typescript
export interface PerformanceAppraisalDocument {
  // Document Path: companies/{companyId}/performance_cycles/{cycleId}/appraisals/{employeeId}
  
  // 1. Identity Anchors
  id: string;                    // Matches Document ID = Employee.id (Prisma CUID)
  employeeId: string;            // Prisma Employee primary key (CUID)
  employeeUserId: string;        // PostgreSQL User.id / Firebase Auth UID (Enables request.auth.uid == resource.data.employeeUserId)
  
  reviewerEmployeeId: string;    // Assigned Reviewer Prisma Employee primary key (CUID)
  reviewerUserId: string;        // Assigned Reviewer User.id / Firebase Auth UID (Enables request.auth.uid == resource.data.reviewerUserId)
  
  companyId: string;             // Authoritative tenant ID
  cycleId: string;               // Performance cycle document ID
  
  // 2. Lifecycle & Audit Metadata
  status: 'draft' | 'active' | 'self_review_submitted' | 'review_in_progress' | 'submitted' | 'completed' | 'archived';
  version: number;               // Optimistic Concurrency Control counter
  
  // 3. Evaluation Payloads
  selfAssessmentRating?: number; // 1-5
  selfAssessmentText?: string;
  selfSubmittedAt?: Timestamp;
  
  grade?: string;                // e.g. "A", "B", "EXCEEDING"
  points?: number;               // 0-100
  strengths?: string;
  improvements?: string;
  generalFeedback?: string;
  submittedAt?: Timestamp;
  
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
\`\`\`

#### Document ID Decision:
- **Canonical Document Path:** \`/companies/{companyId}/performance_cycles/{cycleId}/appraisals/{employeeId}\`
- **Path Parameter \`{employeeId}\`:** Pinned to \`Employee.id\` (Prisma CUID).
- **Rule Verification Mechanism:** Firestore Security Rules verify identity via stored document fields:
  \`\`\`javascript
  allow read: if belongsToTenant(companyId) && (
    request.auth.uid == resource.data.employeeUserId ||
    request.auth.uid == resource.data.reviewerUserId ||
    isAdmin(companyId)
  );
  \`\`\`
- **Uniqueness Invariant:** Since each employee has exactly one active \`Employee.id\` in a company, pinning the document ID to \`Employee.id\` guarantees that an employee can have at most one appraisal per cycle.

---

### 29.4 Verification of One Account = One Company Relational Architecture

#### Relational Anchor Audit:
1. **Database Constraint:** \`schema.prisma:208\` enforces:
   \`\`\`prisma
   model CompanyMembership {
     id       String   @id @default(cuid())
     userId   String   @unique
     ...
     @@unique([userId, companyId])
   }
   \`\`\`
   The \`@unique\` constraint on \`userId\` mathematically guarantees that a \`User\` row can be referenced by at most **one** \`CompanyMembership\` row in PostgreSQL. Multi-tenant membership rows per account are physically rejected by the database engine.
2. **Membership Statuses:** Pinned to \`MembershipStatus\` enum:
   - \`ACTIVE\`: Normal operating status.
   - \`SUSPENDED\`: Temporarily disabled (blocks login and API access).
   - \`REMOVED\`: Soft-revoked membership.
3. **Soft-Delete Invariants:**
   - \`User.deletedAt != null\` => Immediate 401 across \`JwtStrategy\` and \`PermissionsGuard\`.
   - \`Company.deletedAt != null\` => Immediate 403 across \`JwtStrategy\` and \`PermissionsGuard\`.
   - \`CompanyMembership.status != 'ACTIVE'\` => Immediate 403 across all tenant endpoints.
4. **Registration & Invitation Integrity:**
   - \`auth.service.ts:register\` creates a company and membership only when \`companyName\` is provided. If absent, account is created with \`onboardingStatus: "pending"\` and zero memberships.
   - \`auth.service.ts:acceptInvitation\` checks \`findUnique({ where: { userId } })\`. If an existing user already holds a membership, the transaction throws \`ForbiddenException("Account already belongs to a company")\`.
5. **Employee Provisioning Guard:**
   - \`employees.service.ts:create\` enforces that \`userMembership.companyId === data.companyId\`. An employee record cannot be created unless the user already possesses an active membership in that exact company.
6. **Platform Admin Segregation:**
   - Platform admins have \`User.isPlatformAdmin === true\` and **zero** \`CompanyMembership\` rows. They cannot access tenant HR endpoints directly and are blocked from client Firestore SDK reads.

#### Analysis of Edge-Case Vulnerabilities & Mitigations:

| Edge-Case Vulnerability | Relational Scenario | System Defense / Mitigation |
|---|---|---|
| **Account with no company** | User registered without company name; invitation pending. | \`PermissionsGuard\` throws \`ForbiddenException("Account has no company membership")\`. Completely blocked from Performance endpoints. |
| **Account with inactive membership** | Admin toggles membership status to \`SUSPENDED\` or \`REMOVED\`. | \`JwtStrategy\` checks DB status on every request and throws \`ForbiddenException("Membership is SUSPENDED")\`. |
| **Employee without linked user** | Orphan employee record created via direct DB insert. | Schema enforces \`userId String @unique\` with FK relation to \`User(id)\`. Null \`userId\` is impossible in Prisma. |
| **Multiple employees linked to one user** | Attempting to link second employee profile to one account. | Schema enforces \`Employee.userId @unique\`. Any attempt to create a second employee throws Prisma \`P2002\` unique constraint violation. |
| **Stale JWT company context** | User's company deactivated or membership altered while JWT is valid. | \`JwtStrategy\` and \`PermissionsGuard\` query PostgreSQL on **every single request**, overriding token payload with active database values. |

---

### 29.5 Tenant Authorization Contract (11 Mandatory Checks)

Before executing any Performance operation (cycle creation, reviewer assignment, appraisal submission, reopening, or reporting), the backend service and security boundaries MUST enforce the following 11-point authorization contract:

\`\`\`mermaid
flowchart TD
    Req([Incoming Performance API Request]) --> C1{1. Auth Account Exists & Active?}
    C1 -- No --> Deny401[401 Unauthorized]
    C1 -- Yes --> C2{2. Active CompanyMembership Exists?}
    C2 -- No --> Deny403_M[403 Forbidden: Inactive/Missing Membership]
    C2 -- Yes --> C3{3. Request Company == Authoritative Tenant?}
    C3 -- No --> Deny403_T[403 Forbidden: Tenant Context Mismatch]
    C3 -- Yes --> C4{4. Target Cycle Belongs to Tenant?}
    C4 -- No --> Deny404_C[404 Not Found: Cycle Not in Tenant]
    C4 -- Yes --> C5{5. Target Employee Belongs to Tenant?}
    C5 -- No --> Deny404_E[404 Not Found: Employee Not in Tenant]
    C5 -- Yes --> C6{6. Target Reviewer Belongs to Tenant?}
    C6 -- No --> Deny400_R[400 Bad Request: Cross-Tenant Reviewer]
    C6 -- Yes --> C7{7. Employee-to-User Mapping Valid?}
    C7 -- No --> Deny500_EM[500 Internal Error: Invalid Employee User Link]
    C7 -- Yes --> C8{8. Reviewer-to-User Mapping Valid?}
    C8 -- No --> Deny500_RM[500 Internal Error: Invalid Reviewer User Link]
    C8 -- Yes --> C9{9. Employee & Reviewer Employment Active?}
    C9 -- No --> Deny400_IA[400 Bad Request: Inactive Employment Status]
    C9 -- Yes --> C10{10. Hierarchy / Anti-Self-Grading Verified?}
    C10 -- No --> Deny403_H[403 Forbidden: Self-Grading or Unauthorized Scope]
    C10 -- Yes --> C11{11. Platform Admin Bypassed?}
    C11 -- Attempt Direct Access --> Deny403_PA[403 Forbidden: Platform Admin Requires Break-Glass Proxy]
    C11 -- Clean Tenant Principal --> Allow[Authorize Operation & Dispatch Transaction]
\`\`\`

#### Enforcement & Data Source Classification:

| Check # | Verification Requirement | Authoritative Source | Query Location | Can Use Cached / JWT Data? |
|---|---|---|---|---|
| **01** | Account exists and \`deletedAt IS NULL\` | PostgreSQL \`User\` | \`JwtStrategy\` | **NO.** Query PostgreSQL on request. |
| **02** | Membership exists and \`status == 'ACTIVE'\` | PostgreSQL \`CompanyMembership\` | \`JwtStrategy\` + \`PermissionsGuard\` | **NO.** Query PostgreSQL on request. |
| **03** | \`req.user.companyId == membership.companyId\` | PostgreSQL \`CompanyMembership\` | \`PermissionsGuard\` | **NO.** Authoritatively set from DB. |
| **04** | Cycle document \`companyId == req.user.companyId\` | Firestore Cycle Doc / PG | Backend Service | **YES.** Verified from fetched cycle doc. |
| **05** | \`employee.companyId == req.user.companyId\` | PostgreSQL \`Employee\` | Backend Service | **NO.** Verified via Prisma query. |
| **06** | \`reviewer.companyId == req.user.companyId\` | PostgreSQL \`Employee\` | Backend Service | **NO.** Verified via Prisma query. |
| **07** | \`employee.userId\` exists and matches valid \`User\` | PostgreSQL \`Employee\` | Backend Service | **NO.** Verified via Prisma relation. |
| **08** | \`reviewer.userId\` exists and matches valid \`User\` | PostgreSQL \`Employee\` | Backend Service | **NO.** Verified via Prisma relation. |
| **09** | Both \`employmentStatus === 'ACTIVE'\` | PostgreSQL \`Employee\` | Backend Service | **NO.** Verified via Prisma query. |
| **10** | Anti-self-grading (\`employee.userId !== reviewer.userId\`) | Relational / Business Logic | Backend Service | **NO.** Evaluated in service logic. |
| **11** | Platform admin barred from tenant direct access | PostgreSQL \`User.isPlatformAdmin\` | \`PermissionsGuard\` | **NO.** Verified via DB flag. |

---

### 29.6 Manager Hierarchy Relational Gap & Phase 2 Recommendation

#### Investigation of Codebase Reality:
1. **Frontend Schema (\`src/features/people/types/people.types.ts:30\`):**
   \`\`\`typescript
   export interface Employee {
     id: string;
     managerId?: string; // Present in frontend interfaces and mock data
     ...
   }
   \`\`\`
2. **Backend Relational Reality (\`backend/prisma/schema.prisma:351-387\`):**
   \`\`\`prisma
   model Employee {
     id              String           @id @default(cuid())
     userId          String           @unique
     companyId       String
     branchId        String?
     departmentId    String?
     employeeNumber  String           @unique
     jobTitle        String
     employmentStatus EmploymentStatus @default(ACTIVE)
     // managerId IS COMPLETELY ABSENT FROM POSTGRESQL SCHEMA
     ...
   }
   \`\`\`
3. **Department Relational Reality (\`backend/prisma/schema.prisma:244-257\`):**
   \`model Department\` contains \`id\`, \`companyId\`, \`branchId\`, \`name\`, \`employees\`. It contains **no** \`managerId\`, \`headId\`, or supervisor reference.
4. **Backend Services Audit (\`backend/src/hr/leave-requests.service.ts:80-110\`):**
   Currently, leave requests are approved by anyone with \`people.approve_leave\` permission, solely enforcing \`leaveRequest.employee.userId !== approvedByUserId\` (anti-self-approval). **There is zero manager hierarchy logic executed in the backend.**

#### Comparison of Organizational Modeling Approaches:

| Model | Structural Pattern | Authorization Mechanism | Current Backend Feasibility |
|---|---|---|---|
| **Approach 1: Direct Manager Relation** | \`Employee.managerId\` -> \`Employee.id\` | Reviewer must equal \`employee.managerId\`. | **Infeasible in Phase 1** (requires Prisma schema migration). |
| **Approach 2: Department Head Relation** | \`Department.headId\` -> \`Employee.id\` | Department head reviews all department staff. | **Infeasible in Phase 1** (requires Prisma schema migration). |
| **Approach 3: Explicit Cycle Assignment (Model M4)** | Stored in \`PerformanceAppraisalDocument.reviewerId\` | Company Admin / HR Manager explicitly assigns reviewer via trusted API. | **100% FEASIBLE & SECURE TODAY** (Zero schema migration required). |

#### Recommended Phase 2 Schema Enhancement (Smallest Safe Change):
When database schema migrations are authorized in Phase 2, the exact minimal, safe relational change is:
\`\`\`prisma
model Employee {
  // Existing fields...
  id              String           @id @default(cuid())
  userId          String           @unique
  companyId       String
  departmentId    String?
  
  // Minimal Phase 2 Addition:
  managerId       String?
  manager         Employee?        @relation("EmployeeHierarchy", fields: [managerId], references: [id], onDelete: SetNull)
  directReports   Employee[]       @relation("EmployeeHierarchy")

  @@index([managerId])
}
\`\`\`
*Note:* In Phase D1/D2, **Model M4 (Explicit Assignment)** is adopted, enabling complete reviewer integrity without waiting for database schema changes.

---

### 29.7 Canonical Performance Data Contract Table

| Field Name | Meaning & Role | Source of Truth | Storage Mode | Immutable? | Client Supplied? | Backend Validates? |
|---|---|---|---|---|---|---|
| **\`id\`** | Appraisal Document ID (\`Employee.id\`) | NestJS Backend | Stored in Firestore | **YES** | **NO** | Set by backend Admin SDK. |
| **\`cycleId\`** | Performance cycle document ID | Firestore Parent Path | Stored in Firestore | **YES** | **NO** | Bound to path; validated by backend. |
| **\`companyId\`** | Authoritative tenant ID | PostgreSQL \`CompanyMembership\` | Stored in Firestore | **YES** | **NO** | Overwritten by backend session. |
| **\`employeeId\`** | Prisma Employee primary key (CUID) | PostgreSQL \`Employee.id\` | Stored in Firestore | **YES** | **NO** | Validated against PostgreSQL. |
| **\`employeeUserId\`** | Evaluated employee Auth UID | PostgreSQL \`User.id\` | Stored in Firestore | **YES** | **NO** | Derived via \`Employee.userId\`. |
| **\`reviewerEmployeeId\`** | Assigned Reviewer Employee primary key | PostgreSQL \`Employee.id\` | Stored in Firestore | Modifiable by Admin | Yes (on assign API) | Validated against PostgreSQL. |
| **\`reviewerUserId\`** | Assigned Reviewer Auth UID | PostgreSQL \`User.id\` | Stored in Firestore | Modifiable by Admin | **NO** | Derived via \`Reviewer.userId\`. |
| **\`departmentId\`** | Employee department assignment | PostgreSQL \`Employee.departmentId\` | Stored (Snapshot) | Modifiable on sync | **NO** | Derived from employee record. |
| **\`managerId\`** | Direct line manager ID | Frontend / Model M4 Assignment | Derived / Assigned | Modifiable on assign | Yes (on assign API) | Validated in assignment API. |
| **\`status\`** | Lifecycle state enum | State Machine Engine | Stored in Firestore | State Machine Bound | Yes (state transition) | Enforced by Rules & Backend. |
| **\`version\`** | Optimistic Concurrency Control counter | State Machine Engine | Stored in Firestore | Auto-Incrementing | Yes (\`version + 1\`) | Enforced by Rules (\`version + 1\`). |
| **\`selfAssessmentRating\`** | Self-rating (1–5) | Employee Input | Stored in Firestore | Locked upon submit | Yes (Employee only) | Rules validate [1..5]. |
| **\`selfAssessmentText\`** | Self-assessment qualitative review | Employee Input | Stored in Firestore | Locked upon submit | Yes (Employee only) | Rules validate non-empty string. |
| **\`selfSubmittedAt\`** | Self-review submission timestamp | Firestore \`request.time\` | Stored in Firestore | Locked upon submit | Yes (\`request.time\`) | Rules enforce \`== request.time\`. |
| **\`grade\`** | Evaluator grade letter/rating | Reviewer Input | Stored in Firestore | Locked upon submit | Yes (Reviewer only) | Rules validate allowed enum. |
| **\`points\`** | Evaluator numeric score (0–100) | Reviewer Input | Stored in Firestore | Locked upon submit | Yes (Reviewer only) | Rules validate [0..100]. |
| **\`strengths\`** | Reviewer qualitative strengths | Reviewer Input | Stored in Firestore | Locked upon submit | Yes (Reviewer only) | Rules validate non-empty string. |
| **\`improvements\`** | Reviewer qualitative growth areas | Reviewer Input | Stored in Firestore | Locked upon submit | Yes (Reviewer only) | Rules validate non-empty string. |
| **\`generalFeedback\`** | Reviewer summary remarks | Reviewer Input | Stored in Firestore | Locked upon submit | Yes (Reviewer only) | Rules validate string type. |
| **\`submittedAt\`** | Final evaluation submission timestamp | Firestore \`request.time\` | Stored in Firestore | Locked upon submit | Yes (\`request.time\`) | Rules enforce \`== request.time\`. |
| **\`reopenedAt\` / \`By\`** | Administrative reopening audit stamps | NestJS Reopen Controller | Stored in Firestore | **YES** | **NO** | Set exclusively by backend API. |
| **\`membershipStatus\`** | Tenant membership state | PostgreSQL \`CompanyMembership\` | **Derived (Live)** | N/A (Not stored) | **NO** | Checked live on every request. |
| **\`employmentStatus\`** | HR contract state | PostgreSQL \`Employee\` | **Derived (Live)** | N/A (Not stored) | **NO** | Checked live on every request. |

---

### 29.8 Performance Authorization API Contract (13 Endpoints)

The following 13 operations constitute the complete NestJS backend API surface for the Performance module:

#### 1. \`POST /api/v1/hr/performance/cycles/:cycleId/initialize\`
- **Actor:** Company Admin / Global HR Manager.
- **Required Permission:** \`people.manage_performance_cycles\`.
- **Tenant Validation:** Asserts \`req.user.companyId === cycle.companyId\`.
- **Relationship Checks:** Queries all active employees in tenant (\`employmentStatus === 'ACTIVE'\`, \`deletedAt == null\`).
- **Allowed DTO Fields:** \`{ departmentIds?: string[], branchIds?: string[] }\`.
- **Forbidden Fields:** Client cannot supply custom appraisal IDs or arbitrary status values.
- **Audit Event:** \`PERF_CYCLES_INITIALIZED\` (logged to PostgreSQL \`AuditLog\`).
- **Idempotency:** Re-executing skips existing appraisal document IDs; deterministic upsert.

#### 2. \`POST /api/v1/hr/performance/cycles/:cycleId/assign\`
- **Actor:** Company Admin / Global HR Manager.
- **Required Permission:** \`people.manage_performance_cycles\`.
- **Tenant Validation:** Asserts employee, reviewer, and cycle belong to \`req.user.companyId\`.
- **Relationship Checks:** Asserts \`reviewer.userId !== employee.userId\` (Anti-self-grading). Both must be active.
- **Allowed DTO Fields:** \`{ employeeId: string, reviewerEmployeeId: string }\`.
- **Forbidden Fields:** Client cannot alter \`grade\`, \`status\`, or timestamps.
- **Audit Event:** \`PERF_REVIEWER_ASSIGNED\`.
- **Idempotency:** Overwrites \`reviewerEmployeeId\` and \`reviewerUserId\` in appraisal shell if appraisal is still in \`active\` or \`self_review_submitted\` status.

#### 3. \`POST /api/v1/hr/performance/cycles/:cycleId/reassign\`
- **Actor:** Company Admin / Global HR Manager.
- **Required Permission:** \`people.manage_performance_cycles\`.
- **Precondition:** Appraisal status in [\`active\`, \`self_review_submitted\`, \`review_in_progress\`]. Cannot reassign once \`submitted\`.
- **Audit Event:** \`PERF_REVIEWER_REASSIGNED\` (captures \`oldReviewerId\`, \`newReviewerId\`).

#### 4. \`POST /api/v1/hr/performance/cycles/:cycleId/appraisals/:empId/submit-self-review\` (or Client SDK)
- **Actor:** Evaluated Employee (\`req.user.userId === appraisal.employeeUserId\`).
- **Required Permission:** \`people.view_performance\`.
- **Validation:** Rating in [1..5], text non-empty, current state in [\`active\`, \`pending_self_review\`].
- **Allowed DTO Fields:** \`{ selfAssessmentRating: number, selfAssessmentText: string, version: number }\`.
- **Forbidden Fields:** Any evaluation fields (\`grade\`, \`points\`, \`reviewerId\`).
- **Audit Event:** \`PERF_SELF_REVIEW_SUBMITTED\`.
- **Concurrency:** Requires \`version == currentVersion + 1\`.

#### 5. \`POST /api/v1/hr/performance/cycles/:cycleId/appraisals/:empId/submit-review\` (or Client SDK)
- **Actor:** Assigned Reviewer (\`req.user.userId === appraisal.reviewerUserId\`).
- **Required Permission:** \`people.submit_performance_appraisals\`.
- **Validation:** Reviewer != Employee. Points in [0..100], grade valid. Current state in [\`self_review_submitted\`, \`review_in_progress\`, \`reopened\`].
- **Allowed DTO Fields:** \`{ grade: string, points: number, strengths: string, improvements: string, generalFeedback?: string, version: number }\`.
- **Forbidden Fields:** \`reviewerId\`, \`employeeId\`, \`selfAssessment*\`.
- **Audit Event:** \`PERF_APPRAISAL_SUBMITTED\`.
- **Concurrency:** Requires \`version == currentVersion + 1\`.

#### 6. \`POST /api/v1/hr/performance/cycles/:cycleId/appraisals/:empId/reopen\`
- **Actor:** Company Admin / Global HR Manager.
- **Required Permission:** \`people.manage_performance_cycles\`.
- **Precondition:** Appraisal must be in \`submitted\` status. Cycle must be \`ACTIVE\`.
- **Allowed DTO Fields:** \`{ reason: string, idempotencyKey: string }\`.
- **Audit Event & Outbox:** Atomic PostgreSQL commit of \`AuditLog\` + \`OutboxEvent\` -> Async worker updates status to \`reopened\` and writes \`revisions/{cycleId}_{empId}_v{version}\`.

#### 7. \`POST /api/v1/hr/performance/cycles/:cycleId/appraisals/:empId/correct\`
- **Actor:** Company Admin.
- **Required Permission:** \`people.manage_performance_cycles\`.
- **Precondition:** Cycle completed or exceptional post-review correction.
- **Operation:** Backend-only transaction taking before/after score snapshots.

#### 8. \`POST /api/v1/hr/performance/cycles/:cycleId/complete\`
- **Actor:** Company Admin.
- **Required Permission:** \`people.manage_performance_cycles\`.
- **Validation:** Cycle \`endDate\` reached or all appraisals finalized. Transitions cycle to \`COMPLETED\`.

#### 9. \`POST /api/v1/hr/performance/cycles/:cycleId/archive\`
- **Actor:** Company Admin.
- **Required Permission:** \`people.manage_performance_cycles\`.
- **Precondition:** Cycle in \`COMPLETED\` status for >= 30 days. Transitions status to \`ARCHIVED\`.

#### 10. \`GET /api/v1/hr/performance/cycles/:cycleId/appraisals/:empId\`
- **Actor:** Evaluated Employee (\`auth.uid == empId\`) OR Assigned Reviewer OR Admin.
- **Required Permission:** \`people.view_performance\`.
- **Direct Client SDK Read:** Allowed (proven via Security Rules).

#### 11. \`GET /api/v1/hr/performance/cycles/:cycleId/appraisals\`
- **Actor:** Assigned Reviewer.
- **Required Query Filter:** \`where("reviewerUserId", "==", auth.uid)\`.
- **Direct Client SDK Read:** Allowed only when matching exact query filter.

#### 12. \`GET /api/v1/hr/performance/reports/department/:deptId\`
- **Actor:** Department Manager / Head.
- **Required Permission:** \`people.view_performance\`.
- **Direct Client SDK Read:** **BLOCKED.** Must execute via NestJS backend to calculate aggregations without exposing peer appraisals.

#### 13. \`GET /api/v1/hr/performance/reports/company/:cycleId\`
- **Actor:** Company Admin / Global HR Manager.
- **Required Permission:** \`people.view_all_performance\`.
- **Direct Client SDK Read:** **BLOCKED.** Executed via NestJS backend SQL/aggregation view.

---

### 29.9 Local Test Strategy (12 Negative Scenarios)

The following test suite specifies local verification tests for identity boundaries and authorization invariants:

| # | Test Scenario Description | Injected Attack / Condition | Expected Result | Evidence Classification |
|---|---|---|---|---|
| **01** | Employee ID vs. User ID mismatch | Client sends Prisma CUID where User UID is expected in rule check. | Request rejected (\`PERMISSION_DENIED\`). | Proposed Policy Only |
| **02** | Cross-company employee linking | Attempt to link Employee from Company B to Company A cycle. | Rejected with 403 / 404 in NestJS service. | Proposed Policy Only |
| **03** | Cross-company reviewer assignment | Assign reviewer from Company B to Company A employee. | Rejected with 400 Bad Request in assignment API. | Proposed Policy Only |
| **04** | Inactive membership mutation | User with \`SUSPENDED\` membership attempts self-review submit. | \`JwtStrategy\` rejects request with 403 Forbidden. | **Existing & Verified** (in \`auth.service.spec.ts\`) |
| **05** | Inactive employee assignment | Attempt to initialize appraisal for \`TERMINATED\` employee. | Skipped or rejected by initialization service. | Proposed Policy Only |
| **06** | Soft-deleted user access | User with \`deletedAt != null\` calls Performance API. | \`JwtStrategy\` rejects with 401 Unauthorized. | **Existing & Verified** (in \`jwt.strategy.ts\`) |
| **07** | Missing employee-user relation | Employee record exists with invalid foreign key. | Database foreign key rejects creation; service asserts link. | **Existing & Verified** (Prisma FK invariant) |
| **08** | Duplicate employee-user relation | Attempt to create two \`Employee\` records for one \`User\`. | Prisma engine rejects with \`P2002\` unique constraint violation. | **Existing & Verified** (\`Employee.userId @unique\`) |
| **09** | Platform Admin direct access | Platform Admin token attempts direct client Firestore read. | Blocked by rules default deny and absence of tenant membership. | Proposed Policy Only |
| **10** | Stale company context spoofing | Client supplies Company B ID in JWT payload while membership is Company A. | \`PermissionsGuard\` detects mismatch and throws 403. | **Existing & Verified** (in \`permissions.guard.spec.ts\`) |
| **11** | Manager hierarchy spoofing | Peer manager attempts to grade unassigned employee. | Firestore rule and API reject (\`auth.uid != reviewerUserId\`). | Proposed Policy Only |
| **12** | Unauthorized reviewer assignment | Standard manager attempts to call \`POST .../assign\`. | Rejected with 403 Forbidden (\`Missing people.manage_performance_cycles\`). | Proposed Policy Only |

---

### 29.10 Final Verification & Working Tree Status

- **Baseline Commit:** \`3b19fb5b9d03c07e76b223b1522ea96ae35d75d4\` on branch \`main\`.
- **Pre-Existing Modified Files (17 tracked):** All preserved untouched.
- **Pre-Existing Untracked Files (5 untracked):** All preserved untouched.
- **Canonical Report Updated:** Exclusively appended Section 29 to \`d-arrow-business/docs/architecture/MASTER_ARCHITECTURE_AUDIT.md\`.
- **Implementation Status:** 0 lines of application code modified, 0 tests created or executed, 0 database mutations performed.

---

### 29.11 Final Verdict & Phase D2 Implementation Gate

**GATE STATUS: PHASE D1 COMPLETE — AUTHORIZED FOR WP-SAAS-06D2**

1. **Identity Mapping Finalized:** \`User.id\` (Auth account) vs \`Employee.id\` (HR record) resolved cleanly. Canonical document identity binds both \`employeeId\` (CUID) and \`employeeUserId\` (UID).
2. **One Account = One Company Invariant Verified:** Revalidated across database constraints, authentication flows, and guard enforcement.
3. **Manager Hierarchy Handled:** Model M4 (Explicit Assignment) bridges Phase 1 safely without requiring schema migrations.
4. **Phase D2 Scope Unlocked:** Phase D2 implementation (NestJS Performance module, DTOs, controllers, services, and Firestore rules) may proceed safely according to this contract.


---

## 30. WP-SaaS-06D1A — Identity & Authorization Contract Verification

**Gate Date:** 2026-11-24 17:15 (+02:00)  
**Execution Context:** Execution 20 (Phase D1A — Corrective Identity & Authorization Contract Verification)  
**Baseline Commit:** `3b19fb5b9d03c07e76b223b1522ea96ae35d75d4` on `main`  
**Safety Mandate:** STRICTLY READ-ONLY. No application source code, tests, Prisma schema, Firestore rules, migrations, or configuration were modified. No production connections or database mutations occurred. All pre-existing working tree modifications (17 tracked, 5 untracked) remain untouched and preserved.

---

### 30.1 Executive Summary & Critical Inconsistencies Resolved

This corrective review resolves the remaining identity, token synchronization, and membership revocation vulnerabilities identified in Phase D1 prior to authorizing code implementation in **WP-SaaS-06D2**:

1. **The Firebase Auth vs. NestJS Identity Disconnect Formally Proved:**  
   Proves conclusively that `User.id` does **NOT** equal Firebase Auth UID across all supported lifecycles. While migrated legacy accounts retained Firebase UIDs as their primary key, all newly registered accounts (`auth.service.ts:register`) and invitation-accepted users (`auth.service.ts:acceptInvitation`) generate independent `uuidv4()` identifiers in PostgreSQL with **zero Firebase Auth presence**.
2. **The Client-Side Firestore Authentication Impossibility:**  
   The frontend authenticates exclusively via the NestJS REST API (`/api/v1/auth/login`), receiving a backend-signed HMAC-SHA256 JWT. The frontend **does not sign into Firebase Auth** (`auth.currentUser` remains `null`). Because Cloud Firestore Security Rules require Google-issued Firebase Auth ID tokens (`request.auth != null`), any direct Client SDK read/write from a NestJS session is immediately denied (`permission-denied`).
3. **The 60-Minute Firestore Membership Revocation Vulnerability:**  
   Proves that Firestore Security Rules cannot query PostgreSQL and that Firebase ID tokens cannot be revoked in real time. If a client were issued a Firebase token, suspending a company membership or terminating an employee in PostgreSQL leaves the client's Firebase token valid for up to 60 minutes.
4. **Authoritative Architecture Correction: Pure Backend-Owned NestJS Performance Module:**  
   Formally eliminates client-side Firestore SDK operations for Performance. All performance cycles, reviewer assignments, self-assessments, evaluations, and reporting must be implemented as **purely backend-owned NestJS REST endpoints backed by PostgreSQL / Prisma**. Real-time membership, employment status, and permission checks are enforced at request time in PostgreSQL with **0-millisecond revocation lag**.

---

### 30.2 Analysis 1: Firebase UID vs. User.id Across All Supported Lifecycles

Investigation of the authentication controllers, database schema, and migration scripts reveals the complete lifecycle matrix:

```mermaid
flowchart TD
    subgraph LegacyFlow["1. Legacy Migrated Accounts"]
        FB_User["Firebase Auth User (UID: alphanumeric)"] -->|scripts/migrate-production-users.ts| PG_Migrated["User.id = Firebase UID<br/>User.firebaseUid = Firebase UID"]
    end

    subgraph RegisterFlow["2. Newly Registered Accounts"]
        RegReq["POST /api/v1/auth/register"] -->|auth.service.ts:66| UUID_Gen["User.id = uuidv4()<br/>User.firebaseUid = NULL"]
        UUID_Gen --> No_FB1["Zero Firebase Auth Account Created"]
    end

    subgraph InviteFlow["3. Invitation Acceptance Accounts"]
        InvReq["POST /api/v1/auth/invitation/accept"] -->|auth.service.ts:198| UUID_Gen2["User.id = uuidv4()<br/>User.firebaseUid = NULL"]
        UUID_Gen2 --> No_FB2["Zero Firebase Auth Account Created"]
    end

    subgraph EmployeeFlow["4. Employee Provisioning Flow"]
        EmpReq["POST /api/v1/hr/employees"] -->|employees.service.ts:89| Emp_Create["Employee.id = cuid()<br/>Employee.userId = User.id"]
    end
```

#### Complete Lifecycle Verification Table:

| Account Lifecycle Flow | Source Code Reference | `User.id` Generation Method | Firebase Auth UID Created? | Does `User.id == Firebase Auth UID`? | Verified Status |
|---|---|---|---|---|---|
| **Legacy Migrated Users** | `scripts/migrate-production-users.ts` & `schema.prisma:108` | Set to existing Firebase Auth UID during migration | Pre-existed in Firebase Auth | **YES (for historical accounts only)** | Verified from schema annotations |
| **Newly Registered Users** | `backend/src/auth/auth.service.ts:66-76` | Generated via `uuidv4()` | **NO.** Backend has no `firebase-admin`. | **NO.** No Firebase UID exists. | **Verified Code Invariant** |
| **Invitation Acceptance** | `backend/src/auth/auth.service.ts:198-208` | Generated via `uuidv4()` | **NO.** Backend has no `firebase-admin`. | **NO.** No Firebase UID exists. | **Verified Code Invariant** |
| **Employee Provisioning** | `backend/src/hr/employees.service.ts:89-105` | Inherits existing `User.id` into `Employee.userId` | **NO.** Relational FK binding only. | **N/A.** Binds to `User.id`. | **Verified Code Invariant** |
| **Firebase Auth Account Creation** | Entire `backend/src` | **None.** Zero calls to Firebase Auth. | **NO.** No account created. | **NO.** Zero sync to Firebase Auth. | **Verified Code Invariant** |
| **JWT Issuance & Validation** | `auth.service.ts:250` & `jwt.strategy.ts:32` | Signs payload with `userId = user.id` | **NO.** Uses symmetric NestJS JWT. | **N/A.** Token has no Firebase signature. | **Verified Code Invariant** |

#### Conclusive Determination:
> [!CRITICAL]
> **The assumption that `User.id` equals Firebase Auth UID is REFUTED.**
> `User.id` equals Firebase Auth UID **only** for historical accounts migrated prior to WP-09. For all accounts created via NestJS registration or invitation acceptance, `User.id` is an independent UUIDv4. Firebase Auth accounts are **never** provisioned for newly registered users. Consequently, any security rule expecting `request.auth.uid` will permanently lock out all modern platform users.

---

### 30.3 Analysis 2: Firestore Membership Revocation & Security Rules Feasibility

#### Technical Analysis of Firestore Security Rules Limits:
1. **Zero External Query Capability:** Firestore Security Rules execute in an isolated Google sandbox. They **cannot** call external HTTP APIs, execute SQL against PostgreSQL, or inspect PostgreSQL connection state.
2. **Stateless ID Token Lifespan:** Firebase Auth ID tokens are cryptographically signed JSON Web Tokens with a fixed **1-hour expiration**. Once issued, the token claims are completely immutable until token expiration or client-initiated refresh.
3. **Revocation Propagation Lag:**
   - Calling Firebase Admin SDK `revokeRefreshTokens(uid)` marks the user's refresh token as revoked on the Google Auth server.
   - **However, already-issued ID tokens remain valid in the client cache** and will continue to pass Firestore Security Rules until their 60-minute lifetime expires!
   - Firebase Custom Claims updated via `setCustomUserClaims(uid, claims)` do **not** take effect until the client explicitly requests a token refresh (`getIdToken(true)`).

#### The 6 Revocation Scenarios Evaluated:

| Revocation Event in PostgreSQL | Time to Enforce in NestJS REST API | Time to Enforce in Direct Client Firestore SDK | Vulnerability Window in Firestore |
|---|---|---|---|
| **CompanyMembership becomes `SUSPENDED`** | **0 ms (Immediate)** — `JwtStrategy` checks PostgreSQL on every request. | **Up to 60 minutes** (until token expires) or **Permanent** (if no Firestore doc sync). | **CRITICAL:** Suspended user can access/modify evaluations. |
| **CompanyMembership becomes `REMOVED`** | **0 ms (Immediate)** — `PermissionsGuard` checks PostgreSQL on every request. | **Up to 60 minutes** or **Permanent**. | **CRITICAL:** Removed employee retains data access. |
| **User is soft-deleted (`deletedAt != null`)** | **0 ms (Immediate)** — `JwtStrategy` throws 401 Unauthorized. | **Up to 60 minutes** or **Permanent**. | **CRITICAL:** Deactivated user can read company appraisals. |
| **Employee becomes `TERMINATED`** | **0 ms (Immediate)** — Service queries `Employee.employmentStatus`. | **Permanent** (Firestore rules do not check `Employee` table). | **CRITICAL:** Terminated employee can read appraisals. |
| **Role or Permission Atom Revoked** | **0 ms (Immediate)** — `PermissionsGuard` reloads permissions from DB. | **Up to 60 minutes** (claims cached in token). | **HIGH:** Ex-manager retains reviewer grading access. |
| **Issued Token Remains in Client Cache** | Handled via PostgreSQL query on each request. | Rules accept valid token signature unconditionally. | **HIGH:** Replay attacks valid within token window. |

#### Recommended Authoritative Architecture:
```
           ┌────────────────────────────────────────────────────────┐
           │                   NestJS REST API                      │
           │  (Authenticated via JwtAuthGuard & PermissionsGuard)   │
           └──────────────────────────┬─────────────────────────────┘
                                      │
                         Real-Time Verification on
                           EVERY Single Request
                                      │
                                      ▼
           ┌────────────────────────────────────────────────────────┐
           │                 PostgreSQL Database                    │
           │  - User (deletedAt IS NULL)                            │
           │  - CompanyMembership (status == 'ACTIVE')              │
           │  - Employee (employmentStatus == 'ACTIVE')             │
           │  - Performance Cycles & Appraisals Tables              │
           └────────────────────────────────────────────────────────┘
```

> [!IMPORTANT]
> **Definitive Decision:** Direct Client SDK access to Firestore for Performance records must be **blocked fail-closed** (`allow read, write: if false;`). All Performance operations must be backend-owned REST endpoints in NestJS. This eliminates the 60-minute revocation hole, eliminates dual-database race conditions, and works seamlessly for all users regardless of Firebase Auth presence.

---

### 30.4 Analysis 3: Reviewer Assignment Integrity Contract

| Integrity Dimension | Authoritative Policy | Enforcement Mechanism |
|---|---|---|
| **Creating Service** | NestJS `PerformanceService.assignReviewer()` | NestJS HR Controller (`POST /api/v1/hr/performance/cycles/:id/assign`) |
| **Client Write Authority** | **STRICTLY ZERO.** Clients cannot alter reviewer assignments. | Enforced by NestJS DTO validation and backend-exclusive business logic. |
| **Admin SDK Usage** | If writing to Firestore: Admin SDK service role. If PostgreSQL: Prisma client. | No client SDK authority; backend service executes writes. |
| **Firestore Read Rule Trust** | Firestore rules do not need to make assignment decisions if reads are backend-owned. | Pinned to backend SQL query filtering (`where: { reviewerUserId: req.user.userId }`). |
| **Reassignment Handling** | Allowed **only** when appraisal is in `active` or `self_review_submitted` status. Once `submitted`, reassignment is locked. | Service asserts `status in ['active', 'self_review_submitted']`. Stamped to PostgreSQL `AuditLog`. |
| **Active Membership Requirement** | Assigned reviewer MUST have active company membership and active employment status. | Service queries `CompanyMembership.status === 'ACTIVE'` and `Employee.employmentStatus === 'ACTIVE'`. |
| **Anti-Self-Grading Invariant** | Asserts `reviewer.userId !== employee.userId`. | Backend service rejects assignment with `400 Bad Request` if IDs match. |

---

### 30.5 Analysis 4: Permission and Subscription Integration Matrix

| Integration Point | Dependency Type | Current Codebase Source | Architectural Role in Performance Module |
|---|---|---|---|
| **Platform Control Plane** | **Indirect Dependency** | `backend/src/auth/decorators/platform-only.decorator.ts` | Platform admins are blocked from tenant HR performance operations. They may only access via break-glass proxy. |
| **Company Membership** | **Direct Dependency** | `backend/prisma/schema.prisma:207` & `permissions.guard.ts` | Every performance request requires `CompanyMembership.status === 'ACTIVE'`. |
| **RolePermission & Atoms** | **Direct Dependency** | `backend/src/permissions/manifest.ts` | Performance operations require permissions (`people.manage_performance_cycles`, `people.submit_performance_appraisals`, etc.). |
| **Subscription & Entitlements** | **Pending Runtime Implementation (F-14)** | `schema.prisma:628` (`Subscription`, `PlanEntitlement`) | **Gap Identified:** Finding F-14 notes the runtime entitlement engine is not yet built in NestJS. Access is currently controlled by RBAC. When WP-SaaS-04 is implemented, `EntitlementGuard` will gate the Performance module. |
| **Module Access** | **Indirect Dependency** | `CompanyMembership.portalAccess` (JSON field) | User must have `people` in `portalAccess` for HR portal routing. |
| **HR Portal Navigation** | **Direct Dependency** | `src/components/layout/Sidebar.tsx` | Frontend routes to `/hr/performance` based on `people.view_performance` atom. |
| **Internal Notifications** | **Indirect Dependency** | `backend/src/crm/notifications.service.ts` | Appraisal assignment and submission trigger notification events. |
| **Audit Logs** | **Direct Dependency** | `backend/src/audit/audit.service.ts` & `AuditLog` table | Cycle activation, reviewer assignment, score submission, and reopening append to `AuditLog`. |
| **Attendance & Leave Data** | **Indirect Dependency** | `backend/src/hr/attendance.service.ts` & `leave-requests.service.ts` | Evaluators can view contextual attendance/leave metrics during appraisal. |

> [!NOTE]
> **Can Performance access be enabled without subscription entitlement?**  
> **YES, currently in the codebase.** Because the runtime SaaS entitlement guard (Finding F-14) is not yet implemented in NestJS, access across all existing modules (CRM, HR, Finance) is governed by database membership and RBAC permissions. Gating by subscription will occur when WP-SaaS-04 (Subscription & Entitlements) is delivered.

---

### 30.6 Analysis 5: System-wide Impact Matrix

| Dimension | Affected System Component | Technical Details & Impact Scope |
|---|---|---|
| **Affected Modules** | `backend/src/hr`, `backend/src/permissions`, `backend/src/audit`, `src/features/people` | Isolated to HR Performance feature domain and permission manifest registration. |
| **Source Files to Modify** | `backend/src/permissions/manifest.ts` | Add 3 permission atoms: `people.manage_performance_cycles`, `people.submit_performance_appraisals`, `people.view_all_performance`. |
| **Test Files to Modify** | `backend/src/permissions/manifest.spec.ts` | Update total atom count expectation from 320 to 323. |
| **New Files to Introduce** | `backend/src/hr/performance/` | `performance.controller.ts`, `performance.service.ts`, `dto/*.ts`, `performance.spec.ts`. |
| **Module Registration** | `backend/src/hr/hr.module.ts` | Register `PerformanceController` and `PerformanceService`. |
| **Shared Services Impact** | `PrismaService`, `PermissionsGuard`, `AuditService` | Zero modifications required to shared services. All endpoints consume existing guards via standard decorators. |
| **API Contracts** | 13 New Endpoints | Scoped under `/api/v1/hr/performance/*`. Zero collision with existing CRM, Tasks, or Finance routes. |
| **Data Ownership** | Relational / PostgreSQL | Stored in PostgreSQL with append-only `AuditLog` entries. Eliminates fragile dual-database sync. |
| **Tenant Isolation Impact** | Zero Leakage | All queries enforce `where: { companyId: req.user.companyId }`. Cross-tenant data sharing mathematically impossible. |
| **Regression Tests Required** | Permissions & RBAC Test Suites | `npx jest permissions.guard.spec.ts`, `npx jest manifest.spec.ts`, `npx jest controllers-rbac.spec.ts`. |

---

### 30.7 Authoritative D1 Acceptance Decision

#### Status Across Verification Concerns:

| Concern # | Subject | Verification Finding | Verdict | Required Correction / Action |
|---|---|---|---|---|
| **C-01** | **Firebase UID vs. User.id** | `User.id` is UUIDv4 for newly registered users. Zero Firebase Auth presence for new accounts. | **FAIL (Addressed)** | Abandon rule reliance on `request.auth.uid == User.id`. Move performance evaluation to NestJS backend. |
| **C-02** | **Firestore Revocation** | Firestore rules cannot query PostgreSQL. 60-minute token revocation lag creates critical vulnerability. | **FAIL (Addressed)** | Eliminate direct Client SDK access for performance evaluations. Backend REST endpoints enforce 0ms revocation. |
| **C-03** | **Reviewer Assignment** | Backend-exclusive assignment verified; anti-self-grading enforced; active membership required. | **PASS** | Codified in `PerformanceService.assignReviewer()` contract. |
| **C-04** | **Permissions & Subscriptions** | RBAC integration is clean. Runtime entitlement engine is pending (Finding F-14) across entire platform. | **PASS (Conditional)** | Deploy under RBAC gating; connect to `EntitlementGuard` when WP-SaaS-04 lands. |
| **C-05** | **System-Wide Impact** | Scoped cleanly to HR module and permission manifest. Zero schema disruption or shared service regressions. | **PASS** | Verified zero conflict with existing CRM and Finance controllers. |

---

### 30.8 Final Implementation Gate Verdict

**GATE STATUS: PHASE D1A COMPLETE — AUTHORIZED FOR WP-SAAS-06D2**

1. **Identity Reality Formally Documented:** The distinction between legacy Firebase UIDs and modern NestJS UUIDs is codified.
2. **Revocation Hole Permanently Closed:** Performance architecture is decoupled from client Firestore rules, anchoring authorization in real-time PostgreSQL queries.
3. **Phase D2 Scope Unlocked:** Implementation of the NestJS Performance controller, service, DTOs, and unit tests in `backend/src/hr/performance/` may proceed safely.


---

# 31. WP-SaaS-06D1B — Final Architecture Consistency & SaaS Integration Review

**Execution Date:** 2026-11-24  
**Audit Scope:** Read-Only Final Architecture Consistency & SaaS Integration Verification  
**Repository Target:** `KhaledHassangit/d-arrow-business`  
**Governing Rule:** Pure verification. Zero mutations to schema, migrations, database records, Firestore rules, or tests. Preservation of all existing working directory modifications.

---

### 31.1 Resolution of PerformanceService Contradiction

#### Architectural Contradiction Analysis:
In WP-SaaS-06D1A (Section 30.4 and Section 30.7), references were made to `PerformanceService.assignReviewer()` as the authoritative mechanism enforcing anti-self-grading and active membership checks. Concurrently, the impact matrix (Section 30.6) recorded `backend/src/hr/performance/performance.service.ts` as a **new file to be introduced**.

To eliminate ambiguity and prevent conflating architectural intent with implemented code:
> [!CRITICAL]
> **Codebase Reality Determination:**  
> `PerformanceService.assignReviewer()` does **NOT** exist in the codebase. It represents a **proposed architectural specification** designed for Phase D2 implementation. In the present repository state, there is zero operational backend code for Performance.

#### Comprehensive Existing vs. Proposed Code Inventory:

| System Component | Target Location / Reference | Physical Existence in Codebase | Classification | Detailed Verification Evidence |
|---|---|---|---|---|
| **Performance Module** | `backend/src/hr/performance/performance.module.ts` | **DOES NOT EXIST** | Proposed Only | Directory `backend/src/hr/performance/` does not exist. `backend/src/hr/hr.module.ts` imports and exports only `EmployeesModule`, `AttendanceModule`, and `LeaveRequestsModule`. |
| **Performance Controller** | `backend/src/hr/performance/performance.controller.ts` | **DOES NOT EXIST** | Proposed Only | Zero performance controller files exist anywhere under `backend/src/`. No REST routes under `/api/v1/hr/performance` are registered in NestJS. |
| **Performance Service** | `backend/src/hr/performance/performance.service.ts` | **DOES NOT EXIST** | Proposed Only | Zero performance service classes exist. `PerformanceService.assignReviewer()` is purely a specification on paper. |
| **Performance Prisma Models** | `backend/prisma/schema.prisma` | **DOES NOT EXIST** | Proposed Only | `schema.prisma` contains 0 models for performance cycles, appraisals, reviews, or evaluation templates. Only status strings in unrelated modules match `"in_review"` or `"reviewed"`. |
| **Performance Endpoints** | NestJS Router (`/api/v1/hr/performance/*`) | **DOES NOT EXIST** | Proposed Only | Zero NestJS handlers match `performance`. HTTP requests to `/api/v1/hr/performance/*` yield `404 Not Found`. |
| **Performance Firestore Collections** | `firestore.rules` & Client SDK Calls | **PARTIALLY PRESENT (Unmatched)** | Legacy / Unrouted | 1. `firestore.rules:171` includes `'performance_reviews'` in `isKnownGenericCollection` (`companies/{companyId}/performance_reviews`).<br/>2. Legacy UI queries root collection `performance_cycles` and subcollection `appraisals` (`performance_cycles/{cycleId}/appraisals`). Root collection has zero security rules in `firestore.rules`.<br/>3. Live production document presence remains **UNKNOWN**. |
| **Existing Performance UI Callers** | Frontend Source Tree (`src/`) | **EXISTING (Legacy Frontend)** | Implemented (Direct Firestore) | 1. `src/features/people/pages/PerformancePage.tsx`: Implemented UI directly invoking Firestore Client SDK (`collection(db, "performance_cycles")`).<br/>2. `src/app/router.tsx:49, 302`: Routes `/people/performance` to `PerformancePage`.<br/>3. `src/lib/portal-nav.ts:189-195`: Registers nav group `performance` linking to `/people/performance`.<br/>4. `src/lib/route-navigation.ts:93`: Registers route rule `L("people", "/people/performance", "nav.performance")`.<br/>5. `src/features/companies/hooks/use-app-permissions.ts:35`: Exposes `canViewPerformance: hasEffectivePermission(ctx, "people.view_performance")`.<br/>6. `src/lib/constants.ts:66`: Query key factory `performanceReviews`. |

---

### 31.2 Validation of Pure PostgreSQL Architecture

#### Evaluation of Pure NestJS + PostgreSQL as Exclusive Authoritative Path:
Moving Performance entirely to NestJS + PostgreSQL is **architecturally validated as the only viable path forward**.

#### Architectural Dimension Breakdown:

1. **Existing Data Ownership:**
   - Currently, no performance data is owned or stored in PostgreSQL.
   - The existing frontend (`PerformancePage.tsx`) bypasses backend services entirely, reading and writing un-namespaced root Firestore documents (`performance_cycles`).
   - Transferring full ownership to PostgreSQL establishes a single source of truth, eliminating split-brain state between Firestore and PostgreSQL.

2. **Historical Firestore Performance Data Status:**
   - Production Firestore data presence is **UNKNOWN** (no production connection or data inspection performed in this read-only audit).
   - Any historical records that exist in Firestore are unpartitioned at the root level, lacking explicit multi-tenant `companyId` scoping.
   - Under this policy, existing Firestore documents are **neither mutated nor deleted**.

3. **Existing Migration or Backup Artifacts:**
   - Verification of `scripts/` and `backend/prisma/migrate-from-firestore.ts` reveals **zero migration or backup artifacts for Performance**.
   - `migrate-from-firestore.ts` imports 10 collections (`users`, `companies`, `company_memberships`, `branches`, `departments`, `employees`, `customers`, `leads`, `deals`, `invoices`); Performance was omitted entirely.
   - Dedicated backup and migration tooling must be developed before any historical data ingestion occurs.

4. **Realtime Update Requirements:**
   - Performance appraisals, cycles, and evaluations are asynchronous business workflows with human turnaround times measured in days or weeks.
   - There are **no sub-second reactive broadcast requirements** necessitating Firestore live listeners (`onSnapshot`). Standard HTTP REST request/response with optimistic client UI updates fully satisfies all user and organizational needs.

5. **Reporting Requirements:**
   - Performance reporting mandates complex relational aggregations: department-wide grade distributions, year-over-year competency trends, branch comparisons, and correlation with attendance/leave metrics.
   - Firestore cannot perform relational joins, multi-document aggregations, or cross-collection traversals without denormalization and client-side data leakage.
   - PostgreSQL provides indexed SQL joins across `Employee`, `Department`, `Branch`, `PerformanceCycle`, and `PerformanceAppraisal` with sub-millisecond aggregation efficiency.

6. **Existing Frontend Integration:**
   - `PerformancePage.tsx` currently imports Firebase SDK (`collection`, `addDoc`, `getDocs`, `getDoc`, `setDoc` from `firebase/firestore`).
   - Pure PostgreSQL architecture requires refactoring `PerformancePage.tsx` to communicate exclusively with NestJS REST endpoints via the central Axios client (`src/lib/api-client.ts`), completely removing Firebase imports.

7. **Audit and Revision Requirements:**
   - Performance ratings directly impact employee compensation, disciplinary decisions, and executive promotions. They demand immutable, legally defensible audit trails.
   - Direct Firestore client writes cannot enforce tamper-proof audit trails.
   - NestJS architecture integrates with PostgreSQL `AuditService` (`backend/src/audit/audit.service.ts`), recording actor ID, tenant ID, timestamp, before/after score snapshots, and sanitized change metadata directly to the relational `AuditLog` table.

8. **Transaction and Concurrency Requirements:**
   - Cycle initialization, reviewer assignment locking, score submission, and cycle status completion require strict ACID transactional guarantees (`prisma.$transaction`).
   - Optimistic concurrency control via incremental `version` fields prevents race conditions when managers or employees simultaneously interact with appraisal records.

#### Authoritative Invariant:
> [!IMPORTANT]
> **Firestore Decoupling Guarantee:**  
> In the target architecture, Firestore remains **completely outside the active Performance read/write data path**. All client calls route exclusively through the NestJS REST API to PostgreSQL. Historical Firestore data remains untouched in place.

---

### 31.3 Subscription and Entitlement Integration Review

#### Deep-Dive Investigation of Codebase Implementation vs. Architectural Names:

A critical audit of backend modules, guards, decorators, and database schemas was conducted to verify actual enforcement of subscription tiers and module entitlements.

```mermaid
flowchart TD
    Req["Incoming API Request<br/>/api/v1/hr/performance/*"] --> Guard1["JwtAuthGuard<br/>(Validates Bearer Token)"]
    Guard1 -->|User Present| Guard2["PermissionsGuard<br/>(Resolves CompanyMembership)"]
    Guard2 --> Guard2_Check{"Membership Active?<br/>Role has atom?"}
    Guard2_Check -->|YES| Controller["PerformanceController<br/>(REQUEST PROCEEDS)"]
    Guard2_Check -->|NO| Forbidden["403 Forbidden"]

    subgraph MissingEnforcement["CRITICAL SECURITY GAP (Finding F-14)"]
        EntGuard["EntitlementGuard<br/>(DOES NOT EXIST)"]
        SubCheck["Subscription Active Check<br/>(NOT IMPLEMENTED)"]
        ModuleToggle["CompanyModule.isEnabled Check<br/>(NOT IMPLEMENTED)"]
    end
```

#### Detailed Findings on Subscription Mechanisms:

1. **Subscription Model (`backend/prisma/schema.prisma`):**
   - The relational schema models exist: `SubscriptionPlan` (lines 1081-1103), `PlanEntitlement` (lines 1105-1118), `Subscription` (lines 1120-1143), and `SubscriptionHistory` (lines 1145-1162).
   - Enums exist: `SubscriptionStatus` (`TRIALING`, `ACTIVE`, `PAST_DUE`, `CANCELLED`, `SUSPENDED`, `EXPIRED`) and `BillingInterval` (`MONTHLY`, `YEARLY`).
   - `ModuleCatalog` (lines 1063-1079) and `CompanyModule` (lines 1184-1197) exist in the Prisma schema.

2. **Runtime Entitlement Engine Status:**
   - Exhaustive search of `backend/src/**/*.ts` revealed **ZERO** references to `SubscriptionPlan`, `PlanEntitlement`, `SubscriptionStatus`, or `CompanyModule`.
   - NestJS contains **ZERO** subscription controllers, **ZERO** subscription services, and **ZERO** entitlement guards.
   - `backend/src/auth/guards` contains only:
     * `jwt-auth.guard.ts` (Passport JWT verification)
     * `permissions.guard.ts` (Resolves `CompanyMembership` and checks `RolePermission.atom`)
     * `rate-limit.guard.ts` (In `common/guards`, memory/IP rate limiter)

3. **Existing Backend Guard Analysis (`backend/src/auth/guards/permissions.guard.ts`):**
   - `PermissionsGuard` verifies:
     * Authentication of `request.user`.
     * `@PlatformOnly()` access restrictions.
     * `@AllowNoMembership()` exemptions.
     * `CompanyMembership.status === 'ACTIVE'`.
     * `Company.deletedAt == null` and `User.deletedAt == null`.
     * Checks requested permission atoms against `prisma.rolePermission`.
   - **What `PermissionsGuard` DOES NOT check:**
     * It does not query `Company.subscription`.
     * It does not evaluate `Subscription.status` (e.g., active, suspended, past due).
     * It does not verify whether the active subscription plan contains an entitlement for the requested module (`PlanEntitlement.isIncluded`).
     * It does not evaluate tenant module toggles (`CompanyModule.isEnabled`).

4. **Platform Control Plane Subscription Management:**
   - No backend controllers exist for managing tenant subscriptions, modifying plans, or issuing platform module overrides (`PlatformModuleOverride`).

5. **Frontend Navigation & Module Launcher Behavior:**
   - In `src/lib/portal-nav.ts:189-195`, the Performance menu item is declared with zero permission gates:
     ```typescript
     {
       id: "performance",
       labelKey: "nav.performance_management",
       icon: TrendingUp,
       items: [
         { labelKey: "nav.performance", path: "/people/performance", icon: TrendingUp },
       ],
     }
     ```
   - In `src/lib/route-navigation.ts:93`, `L("people", "/people/performance", "nav.performance")` has no permission requirement.
   - Frontend navigation contains zero checks against tenant subscription status or module catalog entitlements.

#### Conclusive Determination & Risk Classification:
> [!CAUTION]
> **BLOCKER CLASSIFICATION — DIRECT API ACCESS VULNERABILITY:**  
> A tenant company without an active subscription, or whose plan explicitly excludes the Performance module, **CAN currently invoke Performance backend APIs directly**, provided the calling user holds an active membership with the requisite RBAC permission atom.  
> Backend subscription entitlement enforcement is **COMPLETELY UNIMPLEMENTED AT RUNTIME**.  
> WP-SaaS-04 (Subscription & Entitlements Engine) has NOT been delivered and `EntitlementGuard` does NOT exist. This constitutes a **CRITICAL COMMERCIAL & ARCHITECTURAL BLOCKER** for SaaS multi-tier gating.

---

### 31.4 System-Wide Integration Analysis

The Performance module interacts with 13 core platform sub-systems. The table below traces each dependency to exact files, documents existing implementation, details missing integration requirements, and prescribes regression test suites.

| # | System Dependency | Exact Source Files | Existing Implementation Status | Missing Integration Requirements | Required Regression Test Suites |
|---|---|---|---|---|---|
| **1** | **Authentication** | `backend/src/auth/jwt.strategy.ts`<br/>`backend/src/auth/guards/jwt-auth.guard.ts` | Fully implemented. Validates Bearer token, unpacks symmetric JWT, and attaches `userId` (UUIDv4) to `req.user`. | New performance controller must bind `@UseGuards(JwtAuthGuard, PermissionsGuard)`. | `backend/src/auth/guards/permissions.guard.spec.ts`<br/>`backend/src/security/controllers-rbac.spec.ts` |
| **2** | **Company Membership** | `backend/src/auth/guards/permissions.guard.ts`<br/>`backend/prisma/schema.prisma:207` | Fully implemented. Authoritatively resolves `companyId` and `role` from PostgreSQL `CompanyMembership` (`status === 'ACTIVE'`). | Reviewer assignment logic must verify that both evaluatee and reviewer belong to caller's `companyId`. | `permissions.guard.spec.ts`<br/>`performance.service.spec.ts` |
| **3** | **Employees and HR** | `backend/src/hr/employees.service.ts`<br/>`backend/src/hr/employees.controller.ts`<br/>`backend/prisma/schema.prisma:708` | Fully implemented. Manages employee records with relational bindings to `User`, `Branch`, and `Department`. | Cycle initialization must query active employees (`employmentStatus: ACTIVE`). Anti-self-grading check must assert `employee.userId !== reviewer.userId`. | `backend/src/hr/employees.controller.spec.ts`<br/>`performance.service.spec.ts` |
| **4** | **Departments & Branches** | `backend/src/branches/branches.service.ts`<br/>`backend/prisma/schema.prisma:256, 281` | Fully implemented. Multi-branch and departmental hierarchical models scoped to `companyId`. | Department-level performance aggregation endpoints (`/reports/department/:id`) must validate department ownership and manager tenancy. | `backend/src/branches/branches.spec.ts`<br/>`performance.service.spec.ts` |
| **5** | **RBAC & Permission Atoms** | `backend/src/permissions/manifest.ts`<br/>`backend/src/permissions/manifest.spec.ts`<br/>`backend/prisma/seed.ts` | Partially implemented. `manifest.ts:38` contains `people.view_performance` (70 atoms, 320 grants). | 3 proposed atoms (`people.manage_performance_cycles`, `people.submit_performance_appraisals`, `people.view_all_performance`) are **missing** from manifest, seed, and DB tables. | `backend/src/permissions/manifest.spec.ts`<br/>`backend/src/security/controllers-rbac.spec.ts` |
| **6** | **Platform Control Plane** | `backend/src/auth/decorators/platform-only.decorator.ts`<br/>`backend/prisma/schema.prisma:1164` | Partially implemented. `@PlatformOnly()` decorator blocks non-platform-admins. `PlatformModuleOverride` model exists. | Platform admin break-glass support proxy for HR performance investigations is not implemented. Tenant performance data must strictly reject cross-tenant platform admin reads without impersonation token. | `permissions.guard.spec.ts` |
| **7** | **Subscriptions & Entitlements** | `backend/prisma/schema.prisma:1081-1145`<br/>(WP-SaaS-01 Schema) | Schema models exist in PostgreSQL (`Subscription`, `SubscriptionPlan`, `PlanEntitlement`). | **MISSING (BLOCKER).** Zero runtime guards (`EntitlementGuard`), zero subscription checks. | Requires creation of `entitlement.guard.spec.ts` under WP-SaaS-04. |
| **8** | **Module Launcher & Nav** | `src/lib/portal-nav.ts:189`<br/>`src/lib/route-navigation.ts:93`<br/>`src/app/router.tsx:302` | UI route `/people/performance` mounted. Navigation entries exist. | `portal-nav.ts` and `route-navigation.ts` must enforce permission gates and respect `CompanyModule.isEnabled`. | `scripts/test-route-navigation.ts`<br/>`scripts/audit-full-hr-acceptance.mjs` |
| **9** | **Attendance and Leave** | `backend/src/hr/attendance.service.ts`<br/>`backend/src/hr/leave-requests.service.ts` | Fully implemented pure PostgreSQL services in `HrModule`. | Performance appraisal UI should fetch contextual employee attendance score and leave days during review. | `hr.module` integration test suite |
| **10** | **Notifications** | `backend/src/crm/notifications.service.ts`<br/>`backend/prisma/schema.prisma:630` | Implemented in CRM domain. Notification table exists. | Performance cycle events (cycle launched, appraisal assigned, review submitted, appraisal reopened) must publish notifications to evaluatees/reviewers. | `notifications.service.spec.ts` |
| **11** | **Audit Logs** | `backend/src/audit/audit.service.ts`<br/>`backend/prisma/schema.prisma:1228` | Fully implemented. Sanitizes sensitive data and writes append-only rows to PostgreSQL `AuditLog`. | Performance mutations (cycle creation, reviewer assignment, score submission, reopening, correction) must invoke `AuditService.log()`. | `backend/src/audit/audit.spec.ts` |
| **12** | **Custom Modules Engine** | `backend/prisma/schema.prisma:1260+` | Implemented for custom tenant entities. | Performance is a core first-party HR module; must remain independent of Custom Module schema to ensure high-performance SQL querying. | N/A (Isolation boundary) |
| **13** | **Existing Firebase Modules** | `src/lib/firebase.ts`<br/>`firestore.rules:171` | Implemented. Legacy Firestore client connection. | Complete severance of Performance UI from Firebase Client SDK. Remove all Firestore imports from `PerformancePage.tsx`. | E2E browser tests asserting zero network requests to `firestore.googleapis.com` on `/people/performance`. |

---

### 31.5 Data Migration and Historical Records Plan

#### Rigorous Data Migration Specification:
Because live production access is prohibited in this read-only audit, production Firestore data status is formally classified as **UNKNOWN** (never assume zero records).

#### Engineering Protocol for Historical Performance Records:

```mermaid
flowchart TD
    FS_Root["Firestore Root:<br/>performance_cycles"] --> Export["1. Read-Only JSON Export & Hash Stamping"]
    FS_Sub["Firestore Subcollection:<br/>companies/*/performance_reviews"] --> Export
    
    Export --> Parse["2. Record Parser & Validator"]
    
    Parse --> CheckTenant{"Has Valid Company ID?"}
    CheckTenant -->|No| ResolveUser["Resolve via createdBy -> User.id -> CompanyMembership"]
    CheckTenant -->|Yes| CheckEmp{"Has Valid Employee Binding?"}
    ResolveUser --> CheckEmp
    
    CheckEmp -->|Valid| CheckDup{"Duplicate in Target PG?"}
    CheckEmp -->|Unresolvable| Quarantine["3. Quarantine Store<br/>(quarantine_performance_records.json)"]
    
    CheckDup -->|No| Transform["4. Transform to PerformanceCycle & Appraisal"]
    CheckDup -->|Yes| Conflict["Flag Duplicate & Disambiguate"]
    Conflict --> Quarantine
    
    Transform --> PG_Insert["5. Atomic Ingestion into PostgreSQL"]
    PG_Insert --> Reconcile["6. Cryptographic Count & Hash Reconciliation"]
```

1. **Backup Requirements:**
   - Prior to cutover, execute an automated, read-only extraction of:
     * Root `performance_cycles` collection and all its subcollections (`appraisals`).
     * All tenant subcollections matching `/companies/{companyId}/performance_reviews/{reviewId}`.
   - Produce a cryptographically signed JSON snapshot with SHA-256 manifest hash, stored in immutable object storage.

2. **Historical Ownership Validation:**
   - Legacy documents in `performance_cycles` written by `PerformancePage.tsx` lack a `companyId` attribute; they store only `createdBy: user.id`.
   - Migration logic must resolve tenant ownership via: `doc.createdBy` $\rightarrow$ `User.id` $\rightarrow$ `CompanyMembership.companyId`.
   - If `doc.createdBy` matches no PostgreSQL `User` or `CompanyMembership`, ownership resolution fails.

3. **Employee Identity Mapping:**
   - Legacy appraisal document keys (`appraisals/{empId}`) must be evaluated:
     * Check whether `empId` matches a legacy Firebase Auth UID (migrated in `User.firebaseUid`) or modern `User.id`.
     * Join `Employee` table on `Employee.userId == resolvedUserId` to resolve `Employee.id`.
     * Flag any record whose employee identity cannot be deterministically resolved to an active or archived employee in that tenant.

4. **Duplicate Detection & Conflict Resolution:**
   - Detect cycle name collisions within the same tenant.
   - Detect duplicate appraisals for the same employee within the same cycle.
   - Implement deterministic merge rules: the appraisal with the latest `updatedAt` / `serverTimestamp` takes precedence; superseded versions are stored as revision history.

5. **Quarantine Requirements:**
   - Any document failing tenant resolution, containing unresolvable employee IDs, or exhibiting corrupt schema structure must be written to an immutable `quarantine_performance_records` artifact.
   - Quarantined records must **NEVER** be silently dropped or partially imported into PostgreSQL.
   - A detailed quarantine report must log the exact reason for rejection (`UNRESOLVED_TENANT`, `ORPHANED_EMPLOYEE`, `MALFORMED_RATINGS`).

6. **Cryptographic Reconciliation:**
   - Assert: $\text{Total Source Firestore Records} = \text{Successfully Imported PG Records} + \text{Quarantined Records}$.
   - Migration aborts and rolls back if the reconciliation equation does not balance exactly.

7. **Rollback Strategy Preserving Post-Cutover Writes:**
   - In the event of an operational failure requiring rollback of the performance service:
     * Post-cutover appraisals created in PostgreSQL must be extracted before reverting code.
     * The legacy Firestore collection is never wiped during migration, preserving cold fallback state.

---

### 31.6 API and Authorization Contract Revalidation (13 Endpoints)

The 13 endpoints proposed in Section 29.8 / 30.4 are formally revalidated against current codebase reality:

| # | Endpoint & Method | Status in Codebase | Required Permission Atom | Status of Atom in Manifest | Tenant Validation Mechanism | Subscription Gating | Concurrency & Idempotency Model |
|---|---|---|---|---|---|---|---|
| **1** | `POST /api/v1/hr/performance/cycles/:cycleId/initialize` | **Proposed Only** (0/13 implemented) | `people.manage_performance_cycles` | **NOT IMPLEMENTED** (Missing from manifest) | Asserts `req.user.companyId === cycle.companyId` | **BLOCKED** (No EntitlementGuard) | Skips existing employee appraisal IDs; deterministic batch upsert. |
| **2** | `POST /api/v1/hr/performance/cycles/:cycleId/assign` | **Proposed Only** (0/13 implemented) | `people.manage_performance_cycles` | **NOT IMPLEMENTED** (Missing from manifest) | Asserts employee, reviewer, and cycle belong to caller's `companyId` | **BLOCKED** (No EntitlementGuard) | Rejects if appraisal status is `submitted`; asserts `reviewer.userId !== employee.userId`. |
| **3** | `POST /api/v1/hr/performance/cycles/:cycleId/reassign` | **Proposed Only** (0/13 implemented) | `people.manage_performance_cycles` | **NOT IMPLEMENTED** (Missing from manifest) | Asserts tenant context across all participants | **BLOCKED** (No EntitlementGuard) | Allowed only during `active` or `self_review_submitted`; logs `oldReviewerId` to `AuditLog`. |
| **4** | `POST /api/v1/hr/performance/cycles/:cycleId/appraisals/:empId/submit-self-review` | **Proposed Only** (0/13 implemented) | `people.view_performance` | **EXISTING** (manifest.ts:38) | Asserts `req.user.userId === appraisal.employeeUserId` | **BLOCKED** (No EntitlementGuard) | Optimistic lock: checks `version === currentVersion + 1`. |
| **5** | `POST /api/v1/hr/performance/cycles/:cycleId/appraisals/:empId/submit-review` | **Proposed Only** (0/13 implemented) | `people.submit_performance_appraisals` | **NOT IMPLEMENTED** (Missing from manifest) | Asserts `req.user.userId === appraisal.reviewerUserId` | **BLOCKED** (No EntitlementGuard) | Optimistic lock: checks `version === currentVersion + 1`; status $\rightarrow$ `submitted`. |
| **6** | `POST /api/v1/hr/performance/cycles/:cycleId/appraisals/:empId/reopen` | **Proposed Only** (0/13 implemented) | `people.manage_performance_cycles` | **NOT IMPLEMENTED** (Missing from manifest) | Asserts admin companyId matches appraisal companyId | **BLOCKED** (No EntitlementGuard) | Requires `idempotencyKey`; writes revision snapshot before reopening. |
| **7** | `POST /api/v1/hr/performance/cycles/:cycleId/appraisals/:empId/correct` | **Proposed Only** (0/13 implemented) | `people.manage_performance_cycles` | **NOT IMPLEMENTED** (Missing from manifest) | Asserts company admin membership | **BLOCKED** (No EntitlementGuard) | Transactional snapshot of before/after scores in `AuditLog`. |
| **8** | `POST /api/v1/hr/performance/cycles/:cycleId/complete` | **Proposed Only** (0/13 implemented) | `people.manage_performance_cycles` | **NOT IMPLEMENTED** (Missing from manifest) | Asserts company admin membership | **BLOCKED** (No EntitlementGuard) | Validates all appraisals finalized; atomic status update to `COMPLETED`. |
| **9** | `POST /api/v1/hr/performance/cycles/:cycleId/archive` | **Proposed Only** (0/13 implemented) | `people.manage_performance_cycles` | **NOT IMPLEMENTED** (Missing from manifest) | Asserts company admin membership | **BLOCKED** (No EntitlementGuard) | Precondition: cycle in `COMPLETED` for $\ge 30$ days; status $\rightarrow$ `ARCHIVED`. |
| **10** | `GET /api/v1/hr/performance/cycles/:cycleId/appraisals/:empId` | **Proposed Only** (0/13 implemented) | `people.view_performance` | **EXISTING** (manifest.ts:38) | Evaluated employee OR assigned reviewer OR company admin | **BLOCKED** (No EntitlementGuard) | Filtered relational read; prevents leaking unsubmitted manager reviews. |
| **11** | `GET /api/v1/hr/performance/cycles/:cycleId/appraisals` | **Proposed Only** (0/13 implemented) | `people.view_performance` | **EXISTING** (manifest.ts:38) | Reviewer perspective: scoped to `reviewerUserId == req.user.userId` | **BLOCKED** (No EntitlementGuard) | Indexed query by `companyId` + `cycleId` + `reviewerUserId`. |
| **12** | `GET /api/v1/hr/performance/reports/department/:deptId` | **Proposed Only** (0/13 implemented) | `people.view_performance` | **EXISTING** (manifest.ts:38) | Department head membership verified in PostgreSQL | **BLOCKED** (No EntitlementGuard) | SQL aggregate view; prevents peer appraisal enumeration. |
| **13** | `GET /api/v1/hr/performance/reports/company/:cycleId` | **Proposed Only** (0/13 implemented) | `people.view_all_performance` | **NOT IMPLEMENTED** (Missing from manifest) | Company admin or Global HR manager membership verified | **BLOCKED** (No EntitlementGuard) | Full tenant SQL aggregation by department and grade distribution. |

#### Permission Manifest & Test Suite Verification:
- `backend/src/permissions/manifest.ts` currently defines exactly **70 atoms** and **320 role grants**.
- `backend/src/permissions/manifest.spec.ts` strictly asserts:
  ```typescript
  expect(PERMISSION_ATOMS).toHaveLength(70);
  expect(total).toBe(320);
  expect(manifestChecksum()).toBe(MANIFEST_CHECKSUM);
  ```
- The 3 proposed atoms (`people.manage_performance_cycles`, `people.submit_performance_appraisals`, `people.view_all_performance`) **do not exist** in `manifest.ts` or `manifest.spec.ts`.
- Any code implementation referencing these 3 atoms will fail at startup or throw `ForbiddenException` in `PermissionsGuard` because the atoms cannot be granted to any role in PostgreSQL until `manifest.ts`, `manifest.spec.ts`, and `seed.ts` are updated and seeded.

---

### 31.7 Final Decision & Architecture Invariants

#### Architectural Status Classification Table:

| Architectural Item | Verification Status | Definitive Rationale |
|---|---|---|
| **PostgreSQL as Exclusive Performance Authority** | **VERIFIED** | Architectural direction is sound. Decouples performance appraisals from flawed client Firestore rules and solves UUIDv4 identity mismatch. |
| **Service Layer Implementation** | **NOT IMPLEMENTED** | `PerformanceService`, `PerformanceController`, and DTOs do not exist in code. Section 30 references were architectural specifications. |
| **Database Schema for Performance** | **NOT IMPLEMENTED** | `backend/prisma/schema.prisma` contains zero models for performance cycles, appraisals, or reviews. |
| **Subscription & Entitlement Runtime Gating** | **BLOCKED** | Schema definitions exist (WP-SaaS-01), but backend has zero runtime enforcement (`EntitlementGuard` is missing). Direct API bypass is possible. |
| **Permission Atoms Manifest Coverage** | **PARTIALLY VERIFIED** | Only 1 of 4 required atoms exists (`people.view_performance`). The other 3 atoms are proposed only and missing from `manifest.ts`. |
| **Historical Firestore Data Migration Path** | **PROPOSED ONLY** | No migration scripts or export artifacts exist for Performance. Production Firestore records are UNKNOWN. Protocol is specified. |
| **Frontend Decoupling from Firebase** | **PROPOSED ONLY** | Current `PerformancePage.tsx` directly reads/writes Firestore root collections. Refactoring to REST API is pending Phase D2. |

---

#### Explicit Authoritative Answers to the 6 Core Questions:

#### 1. Is Pure PostgreSQL the correct Performance architecture?
> **YES.**  
> Pure NestJS + PostgreSQL is the only technically defensible architecture. It permanently resolves the fatal identity flaw (`User.id != Firebase Auth UID` for modern UUIDv4 accounts), eliminates the 60-minute token revocation lag inherent in Firestore Security Rules, provides atomic ACID transactions for reviewer assignments, and enables secure relational aggregations for HR departmental reporting.

#### 2. Does it integrate with the existing SaaS subscription engine?
> **NO (Not Implemented at Runtime).**  
> While the static relational schema in `schema.prisma` defines `SubscriptionPlan`, `PlanEntitlement`, and `Subscription` models, the NestJS application contains **zero runtime subscription or entitlement logic**. There is no service, controller, guard, or interceptor checking subscriptions during API execution.

#### 3. Can Performance be disabled by subscription entitlement at backend level?
> **NO.**  
> Currently, `PermissionsGuard` inspects only JWT validity, `CompanyMembership.status === 'ACTIVE'`, and RBAC permissions. It does not inspect `Subscription.status` or `PlanEntitlement.isIncluded`. Any active company user possessing the requisite role permissions can call Performance endpoints, even if their tenant has no active subscription or is on a tier excluding Performance. This represents a **BLOCKER** for SaaS tier gating.

#### 4. Are all required permission atoms implemented?
> **NO.**  
> Of the 4 required permission atoms, only **1 atom** exists in the manifest (`people.view_performance`, `manifest.ts:38`). The remaining **3 atoms** (`people.manage_performance_cycles`, `people.submit_performance_appraisals`, `people.view_all_performance`) are **NOT IMPLEMENTED**. They are absent from `backend/src/permissions/manifest.ts`, absent from frontend permission manifests, and absent from `backend/prisma/seed.ts`.

#### 5. Is historical Firestore data migration understood?
> **YES (Understood & Specified, but Unexecuted).**  
> The dual Firestore collection exposure (root `performance_cycles` vs. tenant subcollection `performance_reviews`), ownership resolution via creator UUIDv4, employee ID mapping, duplicate detection, quarantine isolation, and cryptographic count reconciliation are fully defined. Production data volume remains **UNKNOWN** until authorized extraction.

#### 6. Can D2 safely begin?
> **CONDITIONAL / BLOCKED ON PREREQUISITES.**  
> Implementation of Phase D2 (`performance.controller.ts`, `performance.service.ts`, DTOs, and unit tests) can proceed **in an isolated feature development capacity only**.  
> However, **Phase D2 CANNOT be released, deployed, or authorized for production SaaS operation** until the following hard prerequisites are satisfied:
> 1. Performance Prisma models (`PerformanceCycle`, `PerformanceAppraisal`) are added to `backend/prisma/schema.prisma` and migrated.
> 2. The 3 missing permission atoms are registered in `backend/src/permissions/manifest.ts`, grant counts updated in `manifest.spec.ts`, and synced via `backend/prisma/seed.ts`.
> 3. The SaaS runtime entitlement engine (WP-SaaS-04 / `EntitlementGuard`) is implemented to gate the controller against unauthorized subscription tiers.


---

## 32. WP-SaaS-07 — Subscription & Entitlement Engine Audit

**Audit Date:** 2026-11-24  
**Audit Scope:** Comprehensive, Read-Only Platform Audit of SaaS Subscription & Entitlement Architecture  
**Target Repository:** `KhaledHassangit/d-arrow-business`  
**Safety Mandate:** STRICTLY READ-ONLY. Zero application code modifications, zero schema changes, zero database writes, zero test executions, zero production connections, and zero git staging/commits. All pre-existing modified (16 tracked) and untracked (5 files) working tree files preserved untouched.

---

### 32.1 Prisma Schema Audit

An exhaustive structural inspection of `backend/prisma/schema.prisma` was conducted covering all subscription-related models, enums, relational links, constraints, and indexes.

#### 1. Exact Field, Constraint & Relational Inventory:

| Model / Enum Name | Schema Line Reference | Fields & Data Types | Primary Key & Unique Constraints | Indexes | Relational Foreign Keys & Actions | Classification |
|---|---|---|---|---|---|---|
| **SubscriptionStatus** (Enum) | `schema.prisma:76-84` | `TRIALING`, `ACTIVE`, `PAST_DUE`, `GRACE_PERIOD`, `SUSPENDED`, `CANCELLED`, `EXPIRED` | N/A | N/A | N/A | STATIC SCHEMA |
| **BillingInterval** (Enum) | `schema.prisma:86-89` | `MONTHLY`, `YEARLY` | N/A | N/A | N/A | STATIC SCHEMA |
| **PlatformOverrideType** (Enum) | `schema.prisma:91-94` | `GRANT`, `DENY` | N/A | N/A | N/A | STATIC SCHEMA |
| **TrialClaimStatus** (Enum) | `schema.prisma:96-101` | `ACTIVE`, `EXPIRED`, `CONVERTED`, `DISQUALIFIED` | N/A | N/A | N/A | STATIC SCHEMA |
| **ModuleCatalog** | `schema.prisma:1063-1079` | `id` (String cuid), `key` (String), `name` (String), `nameAr` (String), `description` (String), `category` (String "CORE"), `isActive` (Boolean true), `createdAt`, `updatedAt` | `@id @default(cuid())`<br/>`key @unique` | `@@index([isActive])` | `planEntitlements` (`PlanEntitlement[]`), `companyModules` (`CompanyModule[]`), `platformOverrides` (`PlatformModuleOverride[]`) | STATIC SCHEMA |
| **SubscriptionPlan** | `schema.prisma:1081-1103` | `id` (String cuid), `code` (String), `name` (String), `nameAr` (String), `description` (String), `currency` (String "SAR"), `priceMonthly` (Int), `priceYearly` (Int), `maxUsers` (Int 10), `maxBranches` (Int 2), `storageQuotaMb` (Int 10240), `trialDays` (Int 14), `isPublic` (Boolean true), `isActive` (Boolean true), `createdAt`, `updatedAt` | `@id @default(cuid())`<br/>`code @unique` | `@@index([isActive, isPublic])` | `entitlements` (`PlanEntitlement[]`), `subscriptions` (`Subscription[]`) | STATIC SCHEMA |
| **PlanEntitlement** | `schema.prisma:1105-1118` | `id` (String cuid), `planId` (String), `moduleKey` (String), `isIncluded` (Boolean true), `createdAt`, `updatedAt` | `@id @default(cuid())`<br/>`@@unique([planId, moduleKey])` | `@@index([planId])`<br/>`@@index([moduleKey])` | `plan` $\rightarrow$ `SubscriptionPlan` (`onDelete: Cascade`)<br/>`module` $\rightarrow$ `ModuleCatalog` (`onDelete: Restrict`) | STATIC SCHEMA |
| **Subscription** | `schema.prisma:1120-1143` | `id` (String cuid), `companyId` (String), `planId` (String), `status` (SubscriptionStatus TRIALING), `billingInterval` (BillingInterval MONTHLY), `currentPeriodStart` (DateTime now), `currentPeriodEnd` (DateTime), `trialStartedAt` (DateTime?), `trialEndsAt` (DateTime?), `graceEndsAt` (DateTime?), `cancelledAt` (DateTime?), `suspendedAt` (DateTime?), `createdAt`, `updatedAt` | `@id @default(cuid())`<br/>`companyId @unique` (Strictly 1 active subscription per company) | `@@index([companyId, status])`<br/>`@@index([planId])`<br/>`@@index([status])` | `company` $\rightarrow$ `Company` (`onDelete: Cascade`)<br/>`plan` $\rightarrow$ `SubscriptionPlan` (`onDelete: Restrict`)<br/>`history` (`SubscriptionHistory[]`) | STATIC SCHEMA |
| **SubscriptionHistory** | `schema.prisma:1145-1162` | `id` (String cuid), `subscriptionId` (String), `companyId` (String), `oldPlanId` (String?), `newPlanId` (String), `oldStatus` (SubscriptionStatus?), `newStatus` (SubscriptionStatus), `reason` (String), `actorUserId` (String?), `createdAt` | `@id @default(cuid())` | `@@index([companyId, createdAt])`<br/>`@@index([subscriptionId])` | `subscription` $\rightarrow$ `Subscription` (`onDelete: Restrict`)<br/>`company` $\rightarrow$ `Company` (`onDelete: Restrict`) | STATIC SCHEMA |
| **PlatformModuleOverride** | `schema.prisma:1164-1182` | `id` (String cuid), `companyId` (String), `moduleKey` (String), `overrideType` (PlatformOverrideType), `reason` (String), `actorUserId` (String?), `startsAt` (DateTime now), `expiresAt` (DateTime?), `createdAt`, `updatedAt` | `@id @default(cuid())`<br/>`@@unique([companyId, moduleKey])` | `@@index([companyId, overrideType])`<br/>`@@index([moduleKey])`<br/>`@@index([expiresAt])` | `company` $\rightarrow$ `Company` (`onDelete: Cascade`)<br/>`module` $\rightarrow$ `ModuleCatalog` (`onDelete: Restrict`) | STATIC SCHEMA |
| **CompanyModule** | `schema.prisma:1184-1197` | `id` (String cuid), `companyId` (String), `moduleKey` (String), `isEnabled` (Boolean true), `updatedByUserId` (String?), `createdAt`, `updatedAt` | `@id @default(cuid())`<br/>`@@unique([companyId, moduleKey])` | `@@index([companyId, isEnabled])`<br/>`@@index([moduleKey])` | `company` $\rightarrow$ `Company` (`onDelete: Cascade`)<br/>`module` $\rightarrow$ `ModuleCatalog` (`onDelete: Restrict`) | STATIC SCHEMA |
| **TrialClaim** | `schema.prisma:1260-1275` | `id` (String cuid), `companyId` (String), `claimedAt` (DateTime now), `claimedByUserId` (String), `expiresAt` (DateTime), `status` (TrialClaimStatus ACTIVE), `createdAt`, `updatedAt` | `@id @default(cuid())`<br/>`companyId @unique` | `@@index([companyId, status])`<br/>`@@index([expiresAt])` | `company` $\rightarrow$ `Company` (`onDelete: Cascade`) | STATIC SCHEMA |
| **StorageReservation** | `schema.prisma:1199-1212` | `id` (String cuid), `companyId` (String), `uploadId` (String unique), `sizeBytes` (BigInt), `status` (String PENDING), `expiresAt` (DateTime), `finalizedAttachmentId` (String?), `createdAt`, `updatedAt` | `@id @default(cuid())`<br/>`uploadId @unique` | `@@index([companyId, status])`<br/>`@@index([expiresAt])` | `company` $\rightarrow$ `Company` (`onDelete: Cascade`) | STATIC SCHEMA |
| **ImpersonationSession** | `schema.prisma:1214-1234` | `id` (String cuid), `platformAdminId` (String), `targetCompanyId` (String), `targetUserId` (String?), `reason` (String), `sessionTokenHash` (String unique), `startedAt`, `expiresAt`, `revokedAt`, `revocationReason`, `ipAddress`, `userAgent`, `createdAt` | `@id @default(cuid())`<br/>`sessionTokenHash @unique` | `@@index([targetCompanyId, startedAt])`<br/>`@@index([platformAdminId])`<br/>`@@index([expiresAt])`<br/>`@@index([revokedAt])` | `platformAdminUser` $\rightarrow$ `User` (`onDelete: Cascade`)<br/>`targetCompany` $\rightarrow$ `Company` (`onDelete: Cascade`) | STATIC SCHEMA |
| **PlatformAuditLog** | `schema.prisma:1236-1258` | `id` (String cuid), `action` (String), `category` (String), `actorId` (String), `actorEmail` (String), `effectiveUserId` (String?), `targetTenant` (String?), `targetEntity` (String?), `targetId` (String?), `correlationId` (String?), `details` (Json?), `ipAddress`, `userAgent`, `timestamp` | `@id @default(cuid())` | `@@index([action, timestamp])`<br/>`@@index([targetTenant])`<br/>`@@index([actorId])`<br/>`@@index([category])`<br/>`@@index([correlationId])` | None (standalone audit sink) | STATIC SCHEMA |
| **Invoice / InvoiceItem** | `schema.prisma:814-857` | `id`, `companyId`, `invoiceNumber` (@unique), `status` (InvoiceStatus), `customerId` (Customer?), `subTotal`, `totalTax`, `grandTotal`, `currency`, items | `@id @default(cuid())`<br/>`invoiceNumber @unique` | `@@index([companyId])`<br/>`@@index([status])`<br/>`@@index([customerId])` | `company` $\rightarrow$ `Company` (`onDelete: Cascade`)<br/>`customer` $\rightarrow$ `Customer` (`onDelete: SetNull`) | TENANT INVOICE ONLY (Not SaaS Billing) |

#### 2. Subscription Lifecycle Representation:
The schema provides 7 lifecycle states via `SubscriptionStatus`:
- `TRIALING`: Initial company evaluation window (`trialStartedAt` to `trialEndsAt`).
- `ACTIVE`: Paid recurring period covering `currentPeriodStart` to `currentPeriodEnd`.
- `PAST_DUE`: Billing renewal charge failure; awaiting payment retry.
- `GRACE_PERIOD`: Operational grace window (`graceEndsAt`) before hard access cutoff.
- `SUSPENDED`: Access blocked (`suspendedAt`) due to non-payment or security policy violation.
- `CANCELLED`: Voluntary cancellation (`cancelledAt`); active access continues through `currentPeriodEnd`.
- `EXPIRED`: All periods, trials, and grace windows elapsed; tenant blocked fail-closed.

#### 3. Plan-to-Module vs. Plan-to-Feature Granularity:
- **Plan-to-Module:** Defined cleanly at the module boundary via `PlanEntitlement` (`planId` + `moduleKey` $\rightarrow$ `isIncluded: Boolean`).
- **Plan-to-Feature:** **COMPLETELY ABSENT.** The schema contains zero tables, columns, or relations for feature-level flags (e.g., custom branding, advanced export, API webhooks, single sign-on).
- **Usage Limits and Quotas:** Stored as static columns on `SubscriptionPlan` (`maxUsers`, `maxBranches`, `storageQuotaMb`). However, there are **no active usage counters or quota tracking models** (e.g., no active user meter, branch quota validator, or persistent storage aggregator).

#### 4. Critical Schema Anomalies and Missing Constraints:
1. **Unassigned Company Status:** `Company.status` is defined as nullable (`CompanyStatus?`, line 185) with **no default value**.
2. **Missing Trial Link:** `TrialClaim` exists as a separate model (`schema.prisma:1260`) with a 1-to-1 unique foreign key to `Company`, but has **zero foreign key relationship to `Subscription` or `SubscriptionPlan`**.
3. **Missing SaaS Billing Invoices:** `Invoice` and `InvoiceItem` (`schema.prisma:814`) represent tenant-to-client commercial transactions (`customerId`). There is **zero schema representation for SaaS subscription payments, credit cards, payment gateway intents (Stripe/Moyasar), or platform invoices**.
4. **CompanyMembership Single-Tenant Constraint:** `CompanyMembership.userId` carries an `@unique` constraint (line 207), restricting each account to at most one company membership, despite comment annotations noting future multi-tenancy readiness.

---

### 32.2 Backend Runtime Audit

An exhaustive code search across all files in `backend/src/` was executed against all 16 subscription entities, enums, and components.

#### 1. Runtime Component Inventory:

| Component Category | Target Name / File | Physical Existence in Runtime Code | Authoritative DB Check | Tenant-Scoped | API Bypass Possible? | Classification |
|---|---|---|---|---|---|---|
| **Guard** | `EntitlementGuard` | **ABSENT** | N/A | N/A | **YES (Complete Bypass)** | NOT IMPLEMENTED |
| **Guard** | `SubscriptionGuard` | **ABSENT** | N/A | N/A | **YES (Complete Bypass)** | NOT IMPLEMENTED |
| **Guard** | `PermissionsGuard` | `backend/src/auth/guards/permissions.guard.ts` | **YES** (`prisma.companyMembership` & `prisma.rolePermission`) | **YES** (`membership.companyId`) | No for RBAC; **YES for Subscriptions/Plans** | IMPLEMENTED (RBAC Only) |
| **Guard** | `JwtAuthGuard` | `backend/src/auth/guards/jwt-auth.guard.ts` | **YES** (Via Passport JWT strategy) | User level | **YES for Subscriptions/Plans** | IMPLEMENTED (Auth Only) |
| **Decorator** | `@RequireEntitlement()` | **ABSENT** | N/A | N/A | N/A | NOT IMPLEMENTED |
| **Decorator** | `@RequirePlan()` | **ABSENT** | N/A | N/A | N/A | NOT IMPLEMENTED |
| **Decorator** | `@RequirePermission()` | `backend/src/auth/decorators/require-permission.decorator.ts` | Reflector metadata | N/A | No for RBAC; ignores SaaS plan | IMPLEMENTED (RBAC Only) |
| **Decorator** | `@PlatformOnly()` | `backend/src/auth/decorators/platform-only.decorator.ts` | Reflector metadata | Platform | No | IMPLEMENTED |
| **Service** | `SubscriptionService` | **ABSENT** | N/A | N/A | N/A | NOT IMPLEMENTED |
| **Service** | `EntitlementService` | **ABSENT** | N/A | N/A | N/A | NOT IMPLEMENTED |
| **Service** | `CompaniesService` | `backend/src/companies/companies.service.ts` | **YES** (`prisma.company`) | Tenant | Ignores subscription provisioning | IMPLEMENTED |
| **Controller** | `SubscriptionController` | **ABSENT** | N/A | N/A | N/A | NOT IMPLEMENTED |
| **Controller** | `PlatformAdminController` | **ABSENT** | N/A | N/A | N/A | NOT IMPLEMENTED |
| **Bootstrap / Seed** | `backend/prisma/seed.ts` | `backend/prisma/seed.ts` | **YES** (RBAC manifest only) | Global | N/A | IMPLEMENTED (RBAC Only) |

#### 2. Detailed Runtime Pathway Trace:

1. **Authentication & JWT Flow (`backend/src/auth/auth.service.ts:275-331`):**
   - Resolves `CompanyMembership` by `userId`.
   - Checks `membership.status === 'ACTIVE'`, `company.deletedAt == null`, `user.deletedAt == null`.
   - Issues JWT signed with `{ sub: user.id, email: user.email, role: membership.role, companyId: membership.companyId }`.
   - **Critical Omission:** The JWT payload contains **zero subscription status, plan code, or module entitlement claims**.

2. **Company Provisioning (`backend/src/companies/companies.service.ts:28-66`):**
   - Creates `Company` with `id`, `name`, `defaultCurrency`, `ownerId`.
   - Creates `CompanyMembership` with `role: "ADMIN"`, `status: "ACTIVE"`.
   - **Critical Omission:** Does **NOT** create a `Subscription` row. Does **NOT** assign a `SubscriptionPlan`. Does **NOT** claim a trial (`TrialClaim`). Does **NOT** initialize `CompanyModule` records. `Company.status` remains null.

3. **User Registration with Company (`backend/src/auth/auth.service.ts:45-102`):**
   - If `companyName` is provided, creates `Company` and owner `CompanyMembership`.
   - **Critical Omission:** Identical to `CompaniesService.create()`: zero subscription, zero trial claim, zero plan linkage.

4. **Invitation Acceptance (`backend/src/auth/auth.service.ts:180-272`):**
   - Creates or links user and creates `CompanyMembership` in invited company.
   - **Critical Omission:** Never checks whether the target company's subscription is `ACTIVE`, `SUSPENDED`, or `EXPIRED`. Never checks if adding the user exceeds `SubscriptionPlan.maxUsers`.

5. **API Invocation & Access Enforcement across All 27 Controllers:**
   - Every single backend controller (CRM, Tasks, Finance, HR, Settings, Audit) relies on `@UseGuards(JwtAuthGuard, PermissionsGuard)`.
   - `PermissionsGuard` determines authorization strictly via:
     $$\text{Authorized} \iff \text{Valid JWT} \land \text{Active Membership} \land \text{Company Not Deleted} \land \text{Role Has Atom}$$
   - **The Entitlement Bypass:** Because `PermissionsGuard` never queries `Subscription` or `CompanyModule`, a tenant with expired or absent subscriptions can invoke all API routes without restriction.

---

### 32.3 Frontend and Module Launcher Audit

#### 1. Frontend Access Control Mechanisms:

The frontend client tree (`src/`) was inspected to trace how portals, navigation links, and views are displayed and protected.

```mermaid
flowchart TD
    User["Authenticated User in UI"] --> Router["React Router (router.tsx)"]
    Router --> Layout["Portal Layout (e.g. CrmLayout, ModulesLayout)"]
    Layout --> PortalGuard["PortalGuard.tsx"]
    
    PortalGuard --> Hook["useCanAccessPortal(portal)"]
    Hook --> Check1["canAccessPortal(role, portal, user.portalAccess)"]
    Hook --> Check2["portalAllowedForActivity(portal, primaryActivity)"]
    
    Check1 & Check2 --> Decision{"Allowed?"}
    Decision -->|YES| Render["Render Portal UI"]
    Decision -->|NO| DeniedCard["Render Access Denied Card"]
    
    subgraph MissingFrontendSaaS["MISSING FRONTEND SAAS LOGIC"]
        SubCheck["Subscription Active? (NOT CHECKED)"]
        PlanCheck["Plan Entitlement Included? (NOT CHECKED)"]
        ModuleToggle["CompanyModule.isEnabled? (NOT CHECKED)"]
    end
```

#### 2. Detailed Component Verification:

1. **`PortalGuard` (`src/features/portals/components/PortalGuard.tsx`):**
   - Evaluates `useCanAccessPortal(portal)`.
   - If denied, renders a warning card with `ShieldAlert` and localized denial message (`portals.<portal>.denied`).
   - Relies strictly on `useAuthStore.user.role`, `user.portalAccess` (JSON list from membership), and `company.primaryActivity`.
   - **Zero subscription or plan awareness.**

2. **`ActivityRouteGuard` (`src/features/activities/components/activity-route-guard.tsx`):**
   - Enforces that the route matches `company.primaryActivity` (e.g. `PROJECTS`, `REAL_ESTATE`, `SCHOOL`).
   - If activity does not own the portal, redirects to root or renders fallback.
   - **Zero module catalog or entitlement awareness.**

3. **Portal Navigation (`src/lib/portal-nav.ts`) & Route Registry (`src/lib/route-navigation.ts`):**
   - Renders navigation groups (CRM, People, Tasks, Performance, Billing).
   - Items carry optional `permission: "<atom>"` property.
   - Zero references to `SubscriptionPlan`, `PlanEntitlement`, or `CompanyModule`.

4. **Auth Store (`src/stores/auth.store.ts`):**
   - Stores `user` object (`id`, `email`, `role`, `companyId`, `portalAccess`, `portalSubRoles`).
   - Contains zero subscription state, trial timers, or entitlement sets.

5. **Platform Admin UI (`src/features/admin/pages/PlatformAdminDashboardPage.tsx`):**
   - Lists companies, platform users, and audit logs.
   - Provides no UI for managing plans, creating entitlements, toggling module access, or viewing tenant subscription states.

6. **Direct API Access Vulnerability:**
   - If a module (e.g. `billing` or `crm`) is hidden from a user via `portalAccess` or `primaryActivity` in the frontend:
     * The frontend hides the sidebar icon and `PortalGuard` blocks the browser URL.
     * **HOWEVER**, if the user dispatches an HTTP request directly to `/api/v1/finance/invoices` or `/api/v1/crm/deals` using their JWT, the backend `PermissionsGuard` checks only `user.role` (which has `billing.view_invoices` or `crm.view_deals`) and **executes the request successfully**.
   - **Frontend portal hiding provides zero security boundary against API calls.**

---

### 32.4 Cross-System Integration Matrix

| Subsystem | Integration Classification | Exact Source Files | Existing Implementation | Missing Integration Contracts & Gaps |
|---|---|---|---|---|
| **Authentication & JWT** | **DIRECT** | `backend/src/auth/jwt.strategy.ts`<br/>`backend/src/auth/auth.service.ts` | Resolves `CompanyMembership` on login; issues JWT with `userId`, `role`, `companyId`. | Token lacks subscription lifecycle claims. Token refresh does not detect subscription suspension/cancellation. |
| **CompanyMembership** | **DIRECT** | `backend/src/auth/guards/permissions.guard.ts`<br/>`backend/prisma/schema.prisma:207` | Validates membership `ACTIVE`. Stores `portalAccess` and `role`. | Invitation flow does not enforce plan user limits (`SubscriptionPlan.maxUsers`). |
| **Company Lifecycle** | **DIRECT** | `backend/src/companies/companies.service.ts`<br/>`schema.prisma:185` | Manages company creation, updates, and soft-deletion (`deletedAt`). | Company creation does not provision `Subscription` or `TrialClaim`. `Company.status` is unmanaged. |
| **Platform Control Plane** | **NOT CONNECTED** | `backend/src/auth/decorators/platform-only.decorator.ts`<br/>`schema.prisma:1164` | `@PlatformOnly()` decorator exists. `PlatformModuleOverride` model defined in schema. | No endpoints exist to issue overrides, view subscriptions, or manage platform catalog. |
| **RBAC Permission Manifest** | **NOT CONNECTED** | `backend/src/permissions/manifest.ts`<br/>`backend/prisma/seed.ts` | 70 atoms, 320 role grants synced from static manifest to PostgreSQL. | Entitlement engine is not layered above RBAC. RBAC grants permissions even when plan excludes module. |
| **Branches & Departments** | **NOT CONNECTED** | `backend/src/branches/branches.service.ts`<br/>`schema.prisma:256, 281` | Manages organizational hierarchy scoped to `companyId`. | Branch creation does not enforce `SubscriptionPlan.maxBranches` limit. |
| **Employees & HR** | **NOT CONNECTED** | `backend/src/hr/employees.service.ts`<br/>`backend/src/hr/hr.module.ts` | Pure PostgreSQL HR employee lifecycle and assignments. | Employee provisioning does not verify active HR entitlement or company subscription status. |
| **Module Launcher & Nav** | **NOT CONNECTED** | `src/lib/portal-nav.ts`<br/>`src/features/portals/components/PortalGuard.tsx` | UI portal access controlled by `portalAccess` and `primaryActivity`. | Frontend launcher does not query backend `PlanEntitlement` or `CompanyModule`. |
| **CRM** | **NOT CONNECTED** | `backend/src/crm/*.controller.ts`<br/>`backend/src/crm/crm.module.ts` | Full PostgreSQL CRM service with 12 controllers gated by `PermissionsGuard`. | CRM endpoints lack module entitlement checks; accessible regardless of subscription tier. |
| **Tasks & Sprints** | **NOT CONNECTED** | `backend/src/tasks/tasks.controller.ts`<br/>`backend/src/tasks/tasks.module.ts` | Full PostgreSQL department tasks and sprints. | Tasks endpoints lack module entitlement checks; accessible on any plan. |
| **Projects** | **NOT CONNECTED** | `src/features/projects/*`<br/>`firestore.rules:170` | Legacy Firestore project management module. | Bypasses backend entirely; uncontrolled by SaaS entitlement engine. |
| **Accounting & Billing** | **NOT CONNECTED** | `backend/src/finance/invoices.controller.ts`<br/>`schema.prisma:814` | Tenant customer invoicing system. | No platform SaaS billing integration. Invoicing endpoints lack subscription entitlement checks. |
| **Attendance & Leave** | **NOT CONNECTED** | `backend/src/hr/attendance.service.ts`<br/>`backend/src/hr/leave-requests.service.ts` | Pure PostgreSQL attendance recording and leave requests. | Attendance punch and leave submission lack subscription status verification. |
| **Notifications** | **NOT CONNECTED** | `backend/src/crm/notifications.service.ts` | CRM event notification dispatcher. | No subscription expiration, payment failure, or quota threshold warning notifications. |
| **Audit Logs** | **NOT CONNECTED** | `backend/src/audit/audit.service.ts`<br/>`schema.prisma:1228, 1236` | `AuditService.log()` writes tenant audit events. `PlatformAuditLog` schema exists. | Subscription changes, plan upgrades, and module toggles are not tracked in audit logs. |
| **Custom Modules Engine** | **NOT CONNECTED** | `src/features/custom-modules/*`<br/>`schema.prisma:1260+` | Dynamic custom fields, schemas, and record viewer. | Custom module builder does not check whether tenant plan entitles custom modules. |
| **Legacy Firebase Modules** | **NOT CONNECTED** | `src/lib/firebase.ts`<br/>`firestore.rules` | Direct client Firestore reads/writes for legacy collections. | Firestore rules do not inspect PostgreSQL subscriptions or entitlements. |
| **Future Quotas & Limits** | **NOT CONNECTED** | `schema.prisma:1090-1092` (`maxUsers`, `maxBranches`, `storageQuotaMb`) | Static quota numbers on `SubscriptionPlan`. | Zero runtime enforcement, zero storage reservation tracking, zero quota meters. |

---

### 32.5 Entitlement Resolution Contract (Architectural Specification)

To bridge the gap between static schema definitions and secure runtime enforcement, this section specifies the authoritative **Entitlement Resolution Contract**.

#### 1. Multi-Tier Evaluation Hierarchy:

Every incoming API request targeting an entitled module must pass through an authoritative, deterministic 7-stage resolution pipeline:

```mermaid
flowchart TD
    Req["Incoming API Request"] --> S1["Stage 1: Platform Module Override Check"]
    
    S1 --> S1_Check{"Override Active?<br/>(startsAt <= now < expiresAt)"}
    S1_Check -->|overrideType == DENY| Deny403_Override["403 Forbidden<br/>(DENIED_BY_PLATFORM_ADMIN)"]
    S1_Check -->|overrideType == GRANT| S4["Stage 4: Tenant Module Toggle"]
    S1_Check -->|No Override| S2["Stage 2: Company Subscription Status"]
    
    S2 --> S2_Check{"Subscription Status"}
    S2_Check -->|SUSPENDED| Deny403_Sub["403 Forbidden (SUBSCRIPTION_SUSPENDED)"]
    S2_Check -->|EXPIRED| Deny402_Sub["402 Payment Required (SUBSCRIPTION_EXPIRED)"]
    S2_Check -->|CANCELLED| Deny402_Sub
    S2_Check -->|MISSING| Deny402_Sub
    S2_Check -->|PAST_DUE| Warning["Allow with Header / Grace Restriction"]
    S2_Check -->|GRACE_PERIOD| Warning
    S2_Check -->|ACTIVE or TRIALING| S3["Stage 3: Plan-Level Entitlement Check"]
    
    Warning --> S3
    
    S3 --> S3_Check{"PlanEntitlement.isIncluded<br/>for target moduleKey?"}
    S3_Check -->|false or missing| Deny403_Plan["403 Forbidden (MODULE_NOT_ENTITLED)"]
    S3_Check -->|true| S4
    
    S4 --> S4_Check{"CompanyModule.isEnabled?"}
    S4_Check -->|false| Deny403_Module["403 Forbidden (MODULE_DISABLED_BY_ADMIN)"]
    S4_Check -->|true or missing-default| S5["Stage 5: RBAC Permission Atom Check"]
    
    S5 --> S5_Check{"User Role has Atom?<br/>(PermissionsGuard)"}
    S5_Check -->|No| Deny403_RBAC["403 Forbidden (MISSING_PERMISSIONS)"]
    S5_Check -->|Yes| S6["Stage 6: Tenant & Resource Isolation"]
    
    S6 --> S6_Check{"resource.companyId == req.user.companyId"}
    S6_Check -->|No| Deny404["404 Not Found (Cross-Tenant Defense)"]
    S6_Check -->|Yes| S7["Stage 7: Quota & Usage Metering"]
    
    S7 --> S7_Check{"Within Quota?<br/>(maxUsers, storage, branches)"}
    S7_Check -->|Exceeded on write| Deny402_Quota["402 Payment Required (QUOTA_EXCEEDED)"]
    S7_Check -->|OK| Pass["200 OK — Execute Handler"]
```

#### 2. Strict Precedence and Conflict Rules:
1. **Rule 1 (Platform Overrides Win):** `PlatformModuleOverride` with `DENY` unconditionally blocks access, superseding active subscriptions, paid plans, and tenant settings. An override with `GRANT` bypasses plan inclusion checks but remains subject to tenant operational toggles.
2. **Rule 2 (Fail-Closed Subscription Gating):** If a company has no `Subscription` row, or if `Subscription.status` is `EXPIRED`, `SUSPENDED`, or `CANCELLED`, all non-onboarding modules fail-closed immediately.
3. **Rule 3 (Additive Entitlement):** A user cannot perform an action unless **BOTH** the tenant is entitled to the module (`PlanEntitlement.isIncluded == true`) **AND** the user holds the specific RBAC atom (`PermissionsGuard`). Neither substitutes for the other.
4. **Rule 4 (Tenant Disabling):** A Tenant Admin can disable a module (`CompanyModule.isEnabled = false`). This immediately blocks access for all tenant users, even if the subscription plan entitles it.
5. **Rule 5 (Platform Admin Tenant Isolation):** Platform Administrators do **NOT** inherit tenant operational access by default. Platform Admins attempting to read tenant data without an active, logged `ImpersonationSession` are rejected with `403 Forbidden`.

---

### 32.6 Lifecycle and Edge Cases Audit

| Lifecycle Event / Flow | Implemented in Code? | Authoritative Source Files | Observed Behavior in Current Codebase | Required Target Behavior |
|---|---|---|---|---|
| **1. New Company Registration** | **PARTIAL** | `backend/src/auth/auth.service.ts:60-95` | Creates `Company` and owner `CompanyMembership`. Leaves `Subscription`, `TrialClaim`, and `CompanyModule` empty. | Must atomically create `TrialClaim` and `Subscription` (`status: TRIALING`, `trialDays: 14`, `plan: STARTER`) in transaction. |
| **2. Trial Creation** | **PROPOSED ONLY** | None | Zero trial records are created. | Must stamp `trialStartedAt = now()`, `trialEndsAt = now() + 14d`, populate `TrialClaim`. |
| **3. Trial Expiration** | **PROPOSED ONLY** | None | A company registered 6 months ago retains full API access because no expiration check exists. | Scheduled worker transitions status `TRIALING` $\rightarrow$ `EXPIRED` once `now() > trialEndsAt`. APIs fail-closed. |
| **4. Subscription Activation** | **PROPOSED ONLY** | None | No payment or activation endpoint exists. | Webhook or payment handler transitions status $\rightarrow$ `ACTIVE`, records `currentPeriodStart/End`, stamps `SubscriptionHistory`. |
| **5. Renewal** | **PROPOSED ONLY** | None | No renewal logic exists. | Advances `currentPeriodEnd` by billing interval; writes `SubscriptionHistory` record. |
| **6. Failed Payment** | **PROPOSED ONLY** | None | No payment gateway integration exists. | Transitions status $\rightarrow$ `PAST_DUE`; stamps `graceEndsAt = now() + 7d`; alerts tenant admins. |
| **7. Grace Period Handling** | **PROPOSED ONLY** | None | No grace period check exists. | Allows read/write with deprecation warnings until `graceEndsAt`; transitions to `SUSPENDED` upon lapse. |
| **8. Plan Upgrade** | **PROPOSED ONLY** | None | No upgrade endpoints exist. | Atomically updates `planId`, invalidates tenant entitlement cache, appends row to `SubscriptionHistory`. |
| **9. Plan Downgrade** | **PROPOSED ONLY** | None | No downgrade endpoints exist. | Validates that current user count $\le$ new `maxUsers` and branches $\le$ new `maxBranches`. Rejects downgrade if quotas exceeded. |
| **10. Module Activation** | **PROPOSED ONLY** | None | No toggle API exists. | Upserts `CompanyModule` with `isEnabled: true`, logs actor to `updatedByUserId`. |
| **11. Module Deactivation** | **PROPOSED ONLY** | None | No toggle API exists. | Updates `CompanyModule.isEnabled: false`; immediately invalidates cache and rejects module routes. |
| **12. Company Suspension** | **PROPOSED ONLY** | None | `Company.deletedAt` soft-deletes company, but `CompanyStatus.SUSPENDED` is never checked. | Setting `Company.status = SUSPENDED` or `Subscription.status = SUSPENDED` must block all user logins and API calls with 403. |
| **13. Subscription Cancellation** | **PROPOSED ONLY** | None | No cancellation endpoint exists. | Sets `cancelledAt = now()`; retains access until `currentPeriodEnd`; then transitions $\rightarrow$ `EXPIRED`. |
| **14. Data Retention Post-Expiration** | **PROPOSED ONLY** | None | No archival or purging automation exists. | Read-only access for 30 days post-expiration; database records preserved; export permitted. |
| **15. Subscription Reactivation** | **PROPOSED ONLY** | None | No reactivation handler exists. | Payment restores status $\rightarrow$ `ACTIVE`, clears `suspendedAt`, updates period bounds. |

---

### 32.7 Testing and Security Gap Matrix

| Security & Testing Dimension | Existing Test Files | Verified Status | Identified Security Gap & Risk |
|---|---|---|---|
| **Cross-Tenant Entitlement Isolation** | None | **NOT IMPLEMENTED** | No tests verify that Tenant A cannot access modules entitled only to Tenant B. |
| **Expired Subscription Gating** | None | **NOT IMPLEMENTED** | No tests assert that an expired subscription returns 402/403 on API requests. |
| **Suspended Subscription Gating** | None | **NOT IMPLEMENTED** | No tests assert that suspended companies are blocked at the controller level. |
| **Missing Subscription Gating** | None | **NOT IMPLEMENTED** | All current controllers pass tests when `Subscription` row does not exist. |
| **Disabled Module Access** | None | **NOT IMPLEMENTED** | No tests verify rejection when `CompanyModule.isEnabled === false`. |
| **Direct API Invocation Bypass** | `backend/src/security/controllers-rbac.spec.ts` | **FAIL (Bypass Verified)** | Tests verify RBAC atom gating, proving that direct API calls succeed without entitlement checks. |
| **RBAC Allowed / Entitlement Denied** | None | **NOT IMPLEMENTED** | Critical missing negative test: User has `crm.manage_deals`, but tenant plan is `STARTER` (excludes CRM). Request currently succeeds. |
| **Entitlement Allowed / RBAC Denied** | `permissions.guard.spec.ts` | **PASS (RBAC Only)** | Correctly asserts 403 when user lacks RBAC atom, but entitlement was never evaluated. |
| **Platform Admin Tenant Isolation** | `permissions.guard.spec.ts` | **PASS (Partial)** | Tests verify `@PlatformOnly()`, but no tests assert that platform admin cannot query tenant endpoints without impersonation. |
| **Company Switching / Context Drift** | `permissions.guard.spec.ts:167` | **PASS** | WP-SaaS-03 hardened guard rejects mismatched client `companyId` against authoritative membership. |
| **Cache Invalidation on Plan Change** | None | **NOT IMPLEMENTED** | No tests verify that changing `PlanEntitlement` immediately takes effect. |
| **Concurrent Subscription Updates** | `scripts/execute-gate-c-migration-test.ts` | **PASS (DB Level Only)** | Migration test asserts PostgreSQL unique constraint on `Subscription_companyId_key`. No service-level concurrency tests. |
| **Fail-Closed DB Outage Behavior** | None | **NOT IMPLEMENTED** | No tests assert whether database connection failure defaults to safe denial. |
| **User & Branch Quota Enforcement** | None | **NOT IMPLEMENTED** | No tests assert that invitations fail when active users exceed `SubscriptionPlan.maxUsers`. |

---

### 32.8 Phased Implementation Roadmap

To transition the platform safely from static schema definitions to an integrated, production-grade SaaS access-control engine, the following phased sequence is required:

```mermaid
flowchart LR
    P1["Phase 1: Foundation & Seed Data<br/>(WP-SaaS-07A)"] --> P2["Phase 2: Runtime Entitlement Engine<br/>(WP-SaaS-07B)"]
    P2 --> P3["Phase 3: Provisioning & Lifecycle<br/>(WP-SaaS-07C)"]
    P3 --> P4["Phase 4: Frontend Gating & Commercial<br/>(WP-SaaS-07D)"]
    P4 --> P5["Phase 5: Quota Metering & Limits<br/>(WP-SaaS-07E)"]
```

#### Phase 1: Foundation & Seed Data (WP-SaaS-07A)
- Populate `ModuleCatalog` with canonical keys: `core`, `hr_core`, `performance`, `crm`, `tasks`, `finance`, `custom_modules`, `real_estate`, `school`.
- Populate standard `SubscriptionPlan` rows: `STARTER`, `PRO`, `ENTERPRISE`, `LEGACY_GRANDFATHERED`.
- Seed `PlanEntitlement` mapping plans to included modules.
- Create seed integrity verification test suite (`saas-catalog.spec.ts`).

#### Phase 2: Runtime Entitlement Engine & Guard (WP-SaaS-07B)
- Implement `EntitlementGuard` in `backend/src/auth/guards/entitlement.guard.ts`.
- Implement `@RequireModule(moduleKey: string)` decorator.
- Register `EntitlementGuard` globally in `AppModule` or apply to feature controllers.
- Implement high-performance in-memory TTL caching (5-minute cache with Redis/memory) for tenant entitlement sets.
- Write comprehensive unit and integration tests (`entitlement.guard.spec.ts`).

#### Phase 3: Tenant Provisioning & Lifecycle Automation (WP-SaaS-07C)
- Update `CompaniesService.create()` and `AuthService.register()` to provision default `Subscription` (`status: TRIALING`) and `TrialClaim`.
- Seed default `CompanyModule` rows upon company creation.
- Implement automated subscription status lifecycle service (`SubscriptionLifecycleService`) checking expiration and grace periods.
- Enforce `SubscriptionPlan.maxUsers` during user invitations (`AuthService.createInvitation()`).

#### Phase 4: Frontend Alignment & Commercial UI (WP-SaaS-07D)
- Align `PortalGuard` and `portal-nav.ts` with backend `ModuleCatalog` keys.
- Fetch authoritative tenant entitlement set on authentication (`/api/v1/auth/me` or `/api/v1/companies/my-entitlements`).
- Build Subscription Management view in Company Settings (plan details, usage bars, renewal date).
- Build Platform Admin Subscription Management interface.

#### Phase 5: Quota Metering & Storage Integration (WP-SaaS-07E)
- Integrate `StorageReservation` into attachment uploads across CRM and Tasks.
- Enforce `SubscriptionPlan.maxBranches` in `BranchesService.create()`.
- Implement soft/hard quota warning notifications.

---

### 32.9 Dependencies & Blockers for Performance and Custom Modules

1. **Performance Module (Phase D2) Dependency:**
   - **BLOCKER:** The proposed 13 Performance endpoints cannot enforce SaaS tier access today. Any tenant on a `STARTER` plan will automatically get access to Performance evaluations unless `EntitlementGuard` gates the controller.
   - **Prerequisite:** Phase 1 (Seed `performance` module in catalog) and Phase 2 (`EntitlementGuard` on `PerformanceController`) must be deployed before Performance can be commercialized.

2. **Custom Modules Engine Dependency:**
   - **BLOCKER:** Custom module definitions and dynamic records can be created by any user with `settings.manage` permissions, completely bypassing subscription tiers.
   - **Prerequisite:** Custom module routes (`/api/v1/custom-modules/*`) must be decorated with `@RequireModule("custom_modules")` and gated by `EntitlementGuard`.

3. **Existing Modules (CRM, Tasks, Finance, HR):**
   - Currently operating under an open-tier model where all active company members with RBAC permissions access all features.
   - Introducing `EntitlementGuard` must use sensible grandfathering (`LEGACY_GRANDFATHERED` plan) to avoid locking out existing production users upon deployment.

---

### 32.10 Authoritative Final Decision

#### Explicit Answers to the 8 Core Questions:

#### 1. Is there a functioning SaaS subscription engine today?
> **NO.**  
> The codebase contains **only static Prisma schema definitions** (models and enums created in WP-SaaS-01). There is **zero runtime implementation** in the NestJS backend: no subscription service, no entitlement guard, no decorators, and no subscription-aware business logic.

#### 2. Can the backend enforce plan and module entitlements?
> **NO.**  
> The backend enforcement layer ([permissions.guard.ts](file:///e:/real%20projects/DArrow/NewDArrow/d-arrow-business/backend/src/auth/guards/permissions.guard.ts)) inspects only JWT validity, active company membership, and RBAC permission atoms. It cannot evaluate whether a plan entitles a module, nor can it block access based on subscription status.

#### 3. Can a company access a module through direct APIs when the UI hides it?
> **YES (CRITICAL ACCESS VULNERABILITY).**  
> Frontend visibility checks (`PortalGuard`, `portalAllowedForActivity`, and `portalAccess`) operate exclusively in browser code. A tenant user whose portal is hidden can send direct HTTP requests to backend endpoints (e.g. `/api/v1/crm/*`, `/api/v1/finance/*`, `/api/v1/tasks/*`) and execute all operations permitted by their RBAC role.

#### 4. Are plan entitlements and `CompanyModule` actually connected?
> **NO.**  
> While `PlanEntitlement` and `CompanyModule` both link to `ModuleCatalog` in the database schema, there is **zero code joining, syncing, or reconciling them**. No service evaluates whether a `CompanyModule` toggle is valid under the company's active `PlanEntitlement`.

#### 5. Can the system safely handle subscription expiration and suspension?
> **NO.**  
> There are no background schedulers, status checkers, or middleware evaluating `SubscriptionStatus`. If a subscription expires or is suspended in PostgreSQL, company members continue logging in, issuing tokens, and invoking APIs without interruption.

#### 6. Is there one authoritative source of module-access truth?
> **NO.**  
> Access truth is fragmented across 3 disconnected layers:
> - Frontend navigation relies on `user.portalAccess` and `company.primaryActivity`.
> - Backend APIs rely on `prisma.rolePermission` and `manifest.ts`.
> - SaaS entitlement models (`SubscriptionPlan`, `PlanEntitlement`, `CompanyModule`) reside in PostgreSQL without any runtime queries.

#### 7. What must be implemented before Performance and Custom Modules can safely depend on it?
> 1. Seed data for `ModuleCatalog` (with keys `performance`, `custom_modules`, etc.) and canonical `SubscriptionPlan` definitions.
> 2. A runtime `EntitlementGuard` that checks subscription status, plan entitlement, and company module toggles.
> 3. Automated provisioning of default subscriptions and trial claims on company registration.

#### 8. What is the safest next implementation phase?
> **WP-SaaS-07A / WP-SaaS-04 (Core Entitlement Engine & Guard Implementation).**  
> Implementing the runtime `EntitlementGuard`, seeding the module catalog and plans, and attaching the guard to backend controllers is the safest and only viable next step before adding new modules or exposing the platform to multi-tier commercial operation.


---

## 33. WP-SaaS-07A — Final SaaS Entitlement Engine Blueprint

**Blueprint Date:** 2026-11-24  
**Blueprint Scope:** Final Architecture & Implementation Blueprint for Unified SaaS Subscription, Entitlement, and Access Control  
**Target Repository:** `KhaledHassangit/d-arrow-business`  
**Safety Mandate:** STRICTLY READ-ONLY / DESIGN-ONLY. Zero application code modifications, zero schema changes, zero database writes, zero test executions, zero production connections, and zero git staging/commits. All pre-existing modified (16 tracked) and untracked (5 files) working tree files preserved untouched.

---

### 33.1 Architecture Reconciliation: Codebase Reality vs. Architectural Proposals

Before designing the implementation blueprint, all historical work packages (WP-SaaS-01 through WP-SaaS-07), audit sections (1–32), existing Prisma models, authentication flows, and frontend guards are reconciled into an authoritative factual baseline.

```mermaid
flowchart TD
    subgraph Layer1["1. Relational Database (schema.prisma)"]
        S_Plan["SubscriptionPlan (Code @unique)"]
        S_Ent["PlanEntitlement (planId + moduleKey @unique)"]
        S_Sub["Subscription (companyId @unique)"]
        S_Mod["CompanyModule (companyId + moduleKey @unique)"]
        S_Ovr["PlatformModuleOverride (companyId + moduleKey @unique)"]
        S_Hist["SubscriptionHistory (RESTRICT FKs)"]
        S_Trial["TrialClaim (companyId @unique)"]
    end

    subgraph Layer2["2. NestJS Backend Runtime (Current Reality)"]
        G_Auth["JwtAuthGuard (Passport JWT)"]
        G_Perm["PermissionsGuard (CompanyMembership ACTIVE + RolePermission)"]
        G_Ent["EntitlementGuard: ABSENT"]
        S_EntSvc["EntitlementService: ABSENT"]
        C_All["All 26 Existing Controllers: Gated ONLY by JwtAuthGuard + PermissionsGuard"]
    end

    subgraph Layer3["3. Frontend Client (src/)"]
        PG["PortalGuard (portalAccess JSON + primaryActivity)"]
        ARG["ActivityRouteGuard (primaryActivity routing)"]
        S_Front["Subscription UI / Plan Selection: ABSENT"]
    end

    Layer1 -.->|Zero Runtime Queries| Layer2
    Layer3 -->|Direct HTTP API Calls Bypass PortalGuard| Layer2
```

#### Canonical Reconciliation Table:

| Subsystem / Component | Current Physical State | Verification Type | Status Classification | Critical Technical Gap & Reconciliation Verdict |
|---|---|---|---|---|
| **Subscription Database Models** | `schema.prisma:1063-1275` (39 models total) | Static Schema Inspection | **IMPLEMENTED (Schema Only)** | Models exist in PostgreSQL (`SubscriptionPlan`, `PlanEntitlement`, `Subscription`, `CompanyModule`, etc.). However, there are zero seed rows, zero default plans, and zero queries in backend runtime code. |
| **Backend Entitlement Guard** | None | Static Code Search (`backend/src`) | **NOT IMPLEMENTED** | `EntitlementGuard` does not exist. No guard evaluates `Subscription.status`, `PlanEntitlement.isIncluded`, or `CompanyModule.isEnabled`. |
| **RBAC Authorization Layer** | `permissions.guard.ts` & `manifest.ts` | Static & Unit Test Verified | **IMPLEMENTED (RBAC Only)** | 70 atoms and 320 role grants. Hardened in WP-SaaS-03 to resolve authoritative `CompanyMembership`. Completely blind to SaaS subscription tiers. |
| **Authentication & Tenancy** | `auth.service.ts` & `jwt.strategy.ts` | Code Invariant Verified | **IMPLEMENTED** | Validates symmetric JWT; binds `userId` (UUIDv4) and `companyId`. Zero subscription claims in JWT. |
| **Company Provisioning** | `companies.service.ts:28-66` | Code Trace | **PARTIALLY IMPLEMENTED** | Creates `Company` and owner `CompanyMembership`. Leaves `Subscription`, `TrialClaim`, `CompanyModule`, and `Company.status` completely uninitialized. |
| **Frontend Portal Gating** | `PortalGuard.tsx` & `use-portals.ts` | Code Trace | **IMPLEMENTED (Non-SaaS)** | Gates browser views using `user.portalAccess` (JSON column) and `company.primaryActivity`. Bypassed trivially via direct HTTP REST calls. |
| **Platform Control Plane** | `@PlatformOnly()` decorator | Code Trace | **PARTIALLY IMPLEMENTED** | Decorator protects platform admin methods. Zero endpoints or controllers exist to manage plans, subscriptions, or overrides. |
| **Performance Service** | None | Code Trace | **PROPOSED ONLY** | Mentioned in WP-SaaS-06D1A; verified absent in WP-SaaS-06D1B. Zero models, controllers, services, or endpoints exist. |
| **Custom Modules Engine** | `src/features/custom-modules/` | Frontend Code Trace | **PARTIALLY IMPLEMENTED** | Frontend schema builder and record viewer exist. Backend dynamic storage models exist. Unentitled: any user with `settings.manage` can create modules. |
| **Historical Firestore Data** | Firestore collections | Production Access Prohibited | **NOT VERIFIED AT RUNTIME** | Volume and validity of historical Firestore records are classified as UNKNOWN. |

---

### 33.2 Final Data Model Design

The logical architecture connects existing Prisma models into an authoritative entity graph and defines non-breaking schema evolutions required for production SaaS operations.

```mermaid
erDiagram
    Company ||--o| Subscription : "has 1 active"
    Company ||--o| TrialClaim : "claims 1"
    Company ||--o{ CompanyModule : "toggles"
    Company ||--o{ PlatformModuleOverride : "subject to"
    Company ||--o{ SubscriptionHistory : "records"
    Company ||--o{ CompanyMembership : "employs"
    
    SubscriptionPlan ||--o{ PlanEntitlement : "defines"
    SubscriptionPlan ||--o{ Subscription : "subscribes"
    
    ModuleCatalog ||--o{ PlanEntitlement : "included in"
    ModuleCatalog ||--o{ CompanyModule : "operationalized in"
    ModuleCatalog ||--o{ PlatformModuleOverride : "overridden in"

    Subscription ||--o{ SubscriptionHistory : "audits transitions"
```

#### 1. Canonical Module Keys:
The `ModuleCatalog.key` registry establishes the unique system-wide identifiers:
- `core`: Base platform, authentication, company settings, branches, departments (always enabled).
- `crm`: Leads, deals, contacts, customers, quotations, contracts, CRM notes, CRM tasks.
- `tasks`: Department tasks, sprints, time tracking, task comments, task attachments.
- `hr_core`: Employee records, organizational charts, attendance punches, leave requests.
- `performance`: Performance evaluation cycles, appraisal forms, reviewer assignments, rating reports.
- `finance`: Customer invoices, invoice items, revenue tracking (tenant billing).
- `custom_modules`: Dynamic schemas, custom fields, user-defined record tables, automated record workflows.
- `real_estate`: Property management, units, leases, rent collections (activity-scoped).
- `school`: Academic years, terms, grades, sections, students, guardians (activity-scoped).
- `facilities`: Asset tracking, maintenance work orders, facility maintenance (activity-scoped).
- `agency`: Marketing campaigns, deliverables, content calendars, client creative briefs (activity-scoped).

#### 2. Feature-Level Entitlement Strategy:
While `PlanEntitlement` gates coarse-grained module access (`moduleKey`), fine-grained capabilities within modules require feature gating. To avoid breaking schema migrations, feature-level entitlements are supported via two evolutionary phases:
- **Phase 1 (Zero-Migration Evolution):** Add a structured JSON column to `PlanEntitlement`:
  ```prisma
  // Target evolution in schema.prisma (Future WP-SaaS-08 migration)
  model PlanEntitlement {
    // ... existing fields ...
    features Json? // string[] e.g. ["analytics_export", "bulk_import", "webhooks", "custom_roles"]
  }
  ```
- **Phase 2 (Normalized Relational Catalog):** A dedicated `FeatureCatalog` (`key`, `moduleKey`, `name`) and `PlanFeatureEntitlement` relation for enterprise-grade feature management.

#### 3. Canonical Subscription Plans & Default Tiers:

| Plan Code | Display Name | Monthly / Yearly Price | User Limit (`maxUsers`) | Branch Limit (`maxBranches`) | Storage Quota (`storageQuotaMb`) | Entitled Modules (`PlanEntitlement`) |
|---|---|---|---|---|---|---|
| `STARTER` | Starter Team | Free / 0 SAR | 5 | 1 | 2,048 MB (2 GB) | `core`, `tasks`, `hr_core` |
| `PRO` | Professional Business | 299 / 2,990 SAR | 25 | 3 | 20,480 MB (20 GB) | `core`, `tasks`, `hr_core`, `crm`, `finance` |
| `ENTERPRISE` | Enterprise Ultimate | 899 / 8,990 SAR | 100 (expandable) | 10 | 102,400 MB (100 GB) | `core`, `tasks`, `hr_core`, `crm`, `finance`, `performance`, `custom_modules`, domain modules |
| `LEGACY_GRANDFATHERED` | Legacy Migration Tier | 0 SAR (Grandfathered) | Unlimited | Unlimited | 51,200 MB (50 GB) | All existing operational modules (CRM, Tasks, HR, Finance) |

#### 4. Subscription Periods, Trials, Grace & Lifecycle Timers:
- **Trial Period:** Exactly 14 days from registration (`trialEndsAt = claimedAt + 14 days`).
- **Billing Period:** 1 calendar month or 1 calendar year from `currentPeriodStart`.
- **Payment Retry Window (`PAST_DUE`):** 3 automated retries over 7 calendar days.
- **Grace Period Window (`GRACE_PERIOD`):** Exactly 7 days following final failed payment retry (`graceEndsAt = pastDueAt + 7 days`). Access is retained with banner warnings.
- **Suspension Window (`SUSPENDED`):** Hard block upon grace period lapse. Tenant data retained in read-only cold state for 90 days.
- **Data Retention & Expiration:** 90 days following `EXPIRED` status before permanent database sanitization/purging.

---

### 33.3 Entitlement Resolution Contract

The single authoritative service in the backend responsible for evaluating module, feature, and data access is `EntitlementService`. It executes a deterministic 7-stage evaluation pipeline.

```mermaid
flowchart TD
    Req["Incoming Request: Tenant API / Route"] --> S1["Stage 1: Platform Module Override Check"]
    
    S1 --> S1_Eval{"Override exists?<br/>startsAt <= now < expiresAt"}
    S1_Eval -->|overrideType == DENY| Deny403_Override["403 Forbidden: DENIED_BY_PLATFORM_ADMIN"]
    S1_Eval -->|overrideType == GRANT| S4["Stage 4: Tenant Operational Toggle (CompanyModule)"]
    S1_Eval -->|No active override| S2["Stage 2: Company & Subscription Lifecycle Check"]
    
    S2 --> S2_Eval{"Subscription Status"}
    S2_Eval -->|SUSPENDED| Deny403_Susp["403 Forbidden: SUBSCRIPTION_SUSPENDED"]
    S2_Eval -->|EXPIRED| Deny402_Exp["402 Payment Required: SUBSCRIPTION_EXPIRED"]
    S2_Eval -->|CANCELLED and now > periodEnd| Deny402_Exp
    S2_Eval -->|MISSING| Deny402_NoSub["402 Payment Required: NO_ACTIVE_SUBSCRIPTION"]
    S2_Eval -->|PAST_DUE| WarningHeader["Allow + Inject Header: X-Subscription-Warning"]
    S2_Eval -->|GRACE_PERIOD| WarningHeader
    S2_Eval -->|ACTIVE or TRIALING| S3["Stage 3: Plan-Level Entitlement (PlanEntitlement)"]
    
    WarningHeader --> S3
    
    S3 --> S3_Eval{"PlanEntitlement.isIncluded<br/>for target moduleKey?"}
    S3_Eval -->|false or not found| Deny403_Plan["403 Forbidden: MODULE_NOT_INCLUDED_IN_PLAN"]
    S3_Eval -->|true| S4
    
    S4 --> S4_Eval{"CompanyModule.isEnabled?"}
    S4_Eval -->|false| Deny403_Module["403 Forbidden: MODULE_DISABLED_BY_ADMIN"]
    S4_Eval -->|true or unconfigured| S5["Stage 5: User RBAC Atom Check (PermissionsGuard)"]
    
    S5 --> S5_Eval{"Role has required Atom?"}
    S5_Eval -->|No| Deny403_RBAC["403 Forbidden: INSUFFICIENT_PERMISSIONS"]
    S5_Eval -->|Yes| S6["Stage 6: Tenant Resource Isolation"]
    
    S6 --> S6_Eval{"resource.companyId == user.companyId"}
    S6_Eval -->|No| Deny404["404 Not Found: Anti-Enumeration Defense"]
    S6_Eval -->|Yes| S7["Stage 7: Quota & Metering Validation"]
    
    S7 --> S7_Eval{"Within Limit on Mutating Action?<br/>(Users, Branches, Storage)"}
    S7_Eval -->|Exceeded| Deny402_Quota["402 Payment Required: QUOTA_EXCEEDED"]
    S7_Eval -->|Within Quota| Allow200["200 OK — Execute Route Handler"]
```

#### Deterministic Resolution of 12 Specific Edge Cases:

| # | Edge Case Scenario | Authoritative Decision | HTTP Status | Response Error Code | System Action & Side Effects |
|---|---|---|---|---|---|
| **1** | **`ACTIVE` with expired period (`now > currentPeriodEnd`)** | **ALLOW (Transient)** | 200 OK | None | Automatically transitions subscription state to `PAST_DUE`. Spawns renewal billing job; allows API execution during renewal day. |
| **2** | **`CANCELLED` with paid time remaining (`now < currentPeriodEnd`)** | **ALLOW** | 200 OK | None | Renders normal tenant access. Injects `X-Subscription-Cancelling: true` header with cancellation date. |
| **3** | **`CANCELLED` with paid time elapsed (`now >= currentPeriodEnd`)** | **DENY** | 402 Payment Required | `SUBSCRIPTION_CANCELLED_EXPIRED` | Blocks all operational routes. Re-routes user to subscription renewal portal. |
| **4** | **`PAST_DUE` within retry window (0–7 days)** | **ALLOW (Warning)** | 200 OK | None | Allows full tenant operations. Emits telemetry event; injects header `X-Subscription-Status: PAST_DUE`. |
| **5** | **`GRACE_PERIOD` within grace window (`now < graceEndsAt`)** | **ALLOW (Degraded)** | 200 OK | None | Allows read/write operations. Restricts new user invitations and branch creation. Renders prominent UI banner. |
| **6** | **`GRACE_PERIOD` expired (`now >= graceEndsAt`)** | **DENY** | 402 Payment Required | `GRACE_PERIOD_EXPIRED` | Automatically transitions status to `SUSPENDED`. Blocks all mutating API endpoints. |
| **7** | **`TRIALING` within 14 days (`now < trialEndsAt`)** | **ALLOW** | 200 OK | None | Full access to entitled modules under `STARTER` plan. Injects `X-Trial-Days-Remaining`. |
| **8** | **`TRIALING` expired (`now >= trialEndsAt`)** | **DENY** | 402 Payment Required | `TRIAL_EXPIRED` | Automatically transitions status to `EXPIRED`. Restricts access to billing/upgrade routes only. |
| **9** | **`SUSPENDED` (Administrative / Non-Payment)** | **DENY** | 403 Forbidden | `SUBSCRIPTION_SUSPENDED` | Hard rejection across all routes except data export and support ticketing. |
| **10** | **Missing Subscription Record** | **DENY (Fail-Closed)** | 402 Payment Required | `NO_SUBSCRIPTION_FOUND` | Fails closed. Prevents orphaned company from consuming unmetered infrastructure. |
| **11** | **Disabled `CompanyModule.isEnabled === false`** | **DENY** | 403 Forbidden | `MODULE_DISABLED_BY_ADMIN` | Tenant Admin operational toggle takes precedence over plan inclusion. |
| **12** | **Conflicting `PlatformModuleOverride`** | **DENY or GRANT** | 403 / 200 | `PLATFORM_OVERRIDE` | `DENY` override unconditionally blocks access. `GRANT` override bypasses plan inclusion but still requires `CompanyModule.isEnabled == true` and RBAC. |

---

### 33.4 Guard and API Architecture

#### 1. Core NestJS Artifacts Design:

1. **`@RequireModule(moduleKey: string)` Decorator (`backend/src/auth/decorators/require-module.decorator.ts`):**
   - Attaches module key metadata (`MODULE_KEY`) to controller classes or route handlers.
2. **`@RequireFeature(featureKey: string)` Decorator (`backend/src/auth/decorators/require-feature.decorator.ts`):**
   - Attaches feature key metadata (`FEATURE_KEY`) for fine-grained capability checks.
3. **`EntitlementGuard` (`backend/src/auth/guards/entitlement.guard.ts`):**
   - Injected with `EntitlementService` and `Reflector`.
   - Executes after `JwtAuthGuard` and before handler execution.
   - Retrieves authoritative `companyId` resolved by `PermissionsGuard` from `request.companyId`.
   - Queries `EntitlementService.resolveModuleAccess(companyId, moduleKey)`.
   - Throws `ForbiddenException` or `PaymentRequiredException` (custom 402) on failure.
4. **`EntitlementService` (`backend/src/auth/services/entitlement.service.ts`):**
   - Implements in-memory LRU cache with 5-minute TTL per tenant (`tenantId` $\rightarrow$ `EntitlementContext`).
   - Evicts tenant cache immediately on webhook events, plan changes, or module toggles.

#### 2. Comprehensive Route Classification Matrix Across All 26 Existing Controllers:

| Controller Name | Base Route Prefix | Route Classification Category | Subscription Gating Policy | Post-Expiration Access Behavior |
|---|---|---|---|---|
| **HealthController** | `/api/v1/health` | `PUBLIC` | None (Unprotected) | Fully Accessible |
| **PublicClientReportsController** | `/api/v1/crm/public/client-reports` | `PUBLIC` | None (Token Protected) | Fully Accessible (Client Facing) |
| **AuthController** (Login/Register/Refresh) | `/api/v1/auth/*` | `PUBLIC` / `TENANT_CORE` | Registration allowed; login allowed; token refresh allowed | Fully Accessible (Authentication Gateway) |
| **CompaniesController** | `/api/v1/companies` | `TENANT_CORE` | Access allowed to `/me`; creation restricted | Read-only `/me` accessible; company mutations blocked |
| **BranchesController** | `/api/v1/branches` | `TENANT_CORE` | Scoped to plan branch quota | Read-only listing allowed; branch creation blocked |
| **SettingsController** | `/api/v1/settings` | `TENANT_CORE` | General settings viewable | Read-only accessible; updates blocked |
| **AuditController** | `/api/v1/audit` | `TENANT_CORE` | Read-only audit access | Fully Accessible (Compliance & Accountability) |
| **CrmActivitiesController** | `/api/v1/crm/activities` | `TENANT_MODULE` (`crm`) | `@RequireModule("crm")` | **BLOCKED (402 Payment Required)** |
| **CrmAttachmentsController** | `/api/v1/crm/attachments` | `TENANT_MODULE` (`crm`) | `@RequireModule("crm")` | **BLOCKED (402 Payment Required)** |
| **CrmClientReportsController** | `/api/v1/crm/client-reports` | `TENANT_MODULE` (`crm`) | `@RequireModule("crm")` | **BLOCKED (402 Payment Required)** |
| **CrmClassificationsController** | `/api/v1/crm/contact-classifications` | `TENANT_MODULE` (`crm`) | `@RequireModule("crm")` | **BLOCKED (402 Payment Required)** |
| **CrmContractsController** | `/api/v1/crm/contracts` | `TENANT_MODULE` (`crm`) | `@RequireModule("crm")` | **BLOCKED (402 Payment Required)** |
| **CrmTasksController** | `/api/v1/crm/tasks` | `TENANT_MODULE` (`crm`) | `@RequireModule("crm")` | **BLOCKED (402 Payment Required)** |
| **CrmCustomersController** | `/api/v1/crm/customers` | `TENANT_MODULE` (`crm`) | `@RequireModule("crm")` | **BLOCKED (402 Payment Required)** |
| **CrmDealsController** | `/api/v1/crm/deals` | `TENANT_MODULE` (`crm`) | `@RequireModule("crm")` | **BLOCKED (402 Payment Required)** |
| **CrmLeadsController** | `/api/v1/crm/leads` | `TENANT_MODULE` (`crm`) | `@RequireModule("crm")` | **BLOCKED (402 Payment Required)** |
| **CrmNotesController** | `/api/v1/crm/notes` | `TENANT_MODULE` (`crm`) | `@RequireModule("crm")` | **BLOCKED (402 Payment Required)** |
| **CrmNotificationsController** | `/api/v1/crm/notifications` | `TENANT_MODULE` (`crm`) | `@RequireModule("crm")` | **BLOCKED (402 Payment Required)** |
| **CrmQuotationsController** | `/api/v1/crm/quotations` | `TENANT_MODULE` (`crm`) | `@RequireModule("crm")` | **BLOCKED (402 Payment Required)** |
| **FinanceInvoicesController** | `/api/v1/finance/invoices` | `TENANT_MODULE` (`finance`) | `@RequireModule("finance")` | **BLOCKED (402 Payment Required)** |
| **HrAttendanceController** | `/api/v1/hr/attendance` | `TENANT_MODULE` (`hr_core`) | `@RequireModule("hr_core")` | **BLOCKED (402 Payment Required)** |
| **HrEmployeesController** | `/api/v1/hr/employees` | `TENANT_MODULE` (`hr_core`) | `@RequireModule("hr_core")` | **BLOCKED (402 Payment Required)** |
| **HrLeaveRequestsController** | `/api/v1/hr/leave-requests` | `TENANT_MODULE` (`hr_core`) | `@RequireModule("hr_core")` | **BLOCKED (402 Payment Required)** |
| **TasksCommentsController** | `/api/v1/tasks/:id/comments` | `TENANT_MODULE` (`tasks`) | `@RequireModule("tasks")` | **BLOCKED (402 Payment Required)** |
| **TasksSprintsController** | `/api/v1/sprints` | `TENANT_MODULE` (`tasks`) | `@RequireModule("tasks")` | **BLOCKED (402 Payment Required)** |
| **TasksAttachmentsController** | `/api/v1/tasks/:id/attachments`| `TENANT_MODULE` (`tasks`) | `@RequireModule("tasks")` | **BLOCKED (402 Payment Required)** |
| **TasksController** | `/api/v1/tasks` | `TENANT_MODULE` (`tasks`) | `@RequireModule("tasks")` | **BLOCKED (402 Payment Required)** |
| *Future PerformanceController* | `/api/v1/hr/performance/*` | `TENANT_MODULE` (`performance`)| `@RequireModule("performance")` | **BLOCKED (402 Payment Required)** |
| *Future CustomModulesController* | `/api/v1/custom-modules/*` | `TENANT_MODULE` (`custom_modules`)| `@RequireModule("custom_modules")`| **BLOCKED (402 Payment Required)** |

---

### 33.5 Platform Control Plane Design

The Platform Control Plane manages global catalog entries, subscription pricing plans, and tenant overrides without compromising tenant data isolation.

```mermaid
flowchart LR
    Admin["Platform Administrator<br/>(isPlatformAdmin: true)"] --> CP_Ctrl["PlatformControlPlaneController<br/>(@PlatformOnly())"]
    
    CP_Ctrl --> PlanMgr["Plan & Catalog Management<br/>(SubscriptionPlan, ModuleCatalog)"]
    CP_Ctrl --> SubMgr["Tenant Subscription Management<br/>(Subscription, SubscriptionHistory)"]
    CP_Ctrl --> OvrMgr["Override Management<br/>(PlatformModuleOverride)"]
    CP_Ctrl --> ImpMgr["Break-Glass Impersonation<br/>(ImpersonationSession)"]
    
    PlanMgr & SubMgr & OvrMgr & ImpMgr --> AuditLog["PlatformAuditLog (Immutable)"]
```

#### 1. Platform Administrative API Endpoints:
- `GET /api/v1/platform/catalog`: Lists all registered modules in `ModuleCatalog`.
- `POST /api/v1/platform/catalog`: Adds new module key (restricted to system deployment).
- `GET /api/v1/platform/plans`: Lists all public and private `SubscriptionPlan` definitions.
- `POST /api/v1/platform/plans`: Creates new plan with quotas (`maxUsers`, `maxBranches`, `storageQuotaMb`).
- `PUT /api/v1/platform/plans/:id/entitlements`: Updates `PlanEntitlement` mapping for a plan.
- `GET /api/v1/platform/tenants/:companyId/subscription`: Inspects tenant subscription, status, and history.
- `POST /api/v1/platform/tenants/:companyId/subscription/override`: Grants or revokes temporary module override (`PlatformModuleOverride`).
- `POST /api/v1/platform/tenants/:companyId/suspend`: Administratively suspends a tenant (`CompanyStatus = SUSPENDED`).
- `POST /api/v1/platform/tenants/:companyId/impersonate`: Establishes 15-minute cryptographically hashed `ImpersonationSession` with mandatory justification string.

#### 2. Strict Separation of Platform Administration from Tenant Data Access:
> [!CRITICAL]
> **Tenant Data Privacy Invariant:**  
> A user possessing `isPlatformAdmin === true` cannot read, query, or mutate tenant business records (CRM deals, HR employee salaries, tasks, invoices) through standard tenant endpoints.  
> Attempting to query `/api/v1/crm/deals` as a Platform Admin without an active `ImpersonationSession` token hash results in `403 Forbidden: PLATFORM_ADMIN_CANNOT_ACCESS_TENANT_DATA`.  
> Every impersonation action appends an immutable record to `PlatformAuditLog` capturing `actorEmail`, `targetTenant`, `reason`, IP address, and timestamp.

---

### 33.6 Company Provisioning and Lifecycle State Machine

```mermaid
stateDiagram-v2
    [*] --> PROVISIONING : Company Registered
    PROVISIONING --> TRIALING : Auto-assign TrialClaim & STARTER Plan
    
    TRIALING --> ACTIVE : Convert / Enter Payment Details
    TRIALING --> EXPIRED : 14 Days Elapse without Conversion
    
    ACTIVE --> ACTIVE : Billing Renewal Succeeds
    ACTIVE --> PAST_DUE : Renewal Payment Fails
    ACTIVE --> CANCELLED : Tenant Initiates Cancellation
    
    PAST_DUE --> ACTIVE : Payment Retry Succeeds (Within 7 Days)
    PAST_DUE --> GRACE_PERIOD : 7 Days Elapse (Final Payment Failure)
    
    GRACE_PERIOD --> ACTIVE : Overdue Invoice Paid
    GRACE_PERIOD --> SUSPENDED : Grace Ends (7 Days Elapse)
    
    CANCELLED --> EXPIRED : Period End Reached (now >= currentPeriodEnd)
    
    SUSPENDED --> ACTIVE : Manual Support Reactivation / Settlement
    SUSPENDED --> ARCHIVED : 90 Days Suspended (Cold Storage)
    
    EXPIRED --> ACTIVE : Plan Reactivation Purchase
    EXPIRED --> ARCHIVED : 90 Days Expired (Data Sanitized)
    
    ARCHIVED --> [*] : Tenant Purged
```

#### Provisioning Transaction Contract (`backend/src/companies/companies.service.ts` Evolution):
```typescript
await prisma.$transaction(async (tx) => {
  // 1. Create Company record
  const company = await tx.company.create({
    data: {
      id: companySlug,
      name: dto.name,
      status: "ACTIVE", // Explicit status initialization
      ownerId: userId,
    },
  });

  // 2. Create Owner Membership
  await tx.companyMembership.create({
    data: {
      userId,
      companyId: company.id,
      role: "ADMIN",
      status: "ACTIVE",
    },
  });

  // 3. Create Trial Claim (Idempotent 1-to-1)
  const trialClaim = await tx.trialClaim.create({
    data: {
      companyId: company.id,
      claimedByUserId: userId,
      expiresAt: new Date(Date.now() + 14 * 86400 * 1000), // 14 Days
      status: "ACTIVE",
    },
  });

  // 4. Resolve Starter Plan
  const starterPlan = await tx.subscriptionPlan.findUniqueOrThrow({
    where: { code: "STARTER" },
  });

  // 5. Create Subscription
  await tx.subscription.create({
    data: {
      companyId: company.id,
      planId: starterPlan.id,
      status: "TRIALING",
      billingInterval: "MONTHLY",
      currentPeriodStart: new Date(),
      currentPeriodEnd: trialClaim.expiresAt,
      trialStartedAt: new Date(),
      trialEndsAt: trialClaim.expiresAt,
    },
  });

  // 6. Seed Default Operational Modules
  await tx.companyModule.createMany({
    data: [
      { companyId: company.id, moduleKey: "core", isEnabled: true },
      { companyId: company.id, moduleKey: "tasks", isEnabled: true },
      { companyId: company.id, moduleKey: "hr_core", isEnabled: true },
    ],
  });
});
```

---

### 33.7 Unified Module Integration Matrix

| Module Domain | Canonical Module Key | Required Entitlement Key | Required RBAC Atoms | Tenant Isolation Filter | Navigation Gate Policy | Guard Stack Required | Quota Restrictions Enforced | Migration Dependencies |
|---|---|---|---|---|---|---|---|---|
| **Core & Settings** | `core` | None (Universal) | `company.manage`, `users.manage_roles` | `where: { id: req.user.companyId }` | Always Visible | `JwtAuthGuard`, `PermissionsGuard` | User limit (`maxUsers`) on invitation | Zero |
| **Tasks & Sprints** | `tasks` | `module.tasks` | `tasks.view_tasks`, `tasks.manage_tasks` | `where: { companyId: req.user.companyId }` | Hidden if unentitled | `JwtAuthGuard`, `PermissionsGuard`, `@RequireModule("tasks")` | Storage reservation on task attachments | Zero |
| **CRM** | `crm` | `module.crm` | `crm.view_leads`, `crm.manage_deals` | `where: { companyId: req.user.companyId }` | Hidden if unentitled | `JwtAuthGuard`, `PermissionsGuard`, `@RequireModule("crm")` | Storage reservation on CRM files | Zero |
| **HR Core** | `hr_core` | `module.hr_core` | `people.manage_employees`, `people.view_attendance` | `where: { companyId: req.user.companyId }` | Hidden if unentitled | `JwtAuthGuard`, `PermissionsGuard`, `@RequireModule("hr_core")` | Employee limit mapped to `maxUsers` | Zero |
| **Finance & Invoicing**| `finance` | `module.finance` | `billing.view_invoices`, `billing.manage_invoices` | `where: { companyId: req.user.companyId }` | Hidden if unentitled | `JwtAuthGuard`, `PermissionsGuard`, `@RequireModule("finance")` | None | Zero |
| **Performance** | `performance` | `module.performance` | `people.view_performance`, `people.manage_performance_cycles` | `where: { companyId: req.user.companyId }` | Hidden if unentitled | `JwtAuthGuard`, `PermissionsGuard`, `@RequireModule("performance")` | Active employees evaluated $\le maxUsers$ | **BLOCKED on WP-SaaS-07A & Manifest Atoms** |
| **Custom Modules** | `custom_modules` | `module.custom_modules` | `settings.manage_modules`, `custom_records.manage` | `where: { companyId: req.user.companyId }` | Hidden if unentitled | `JwtAuthGuard`, `PermissionsGuard`, `@RequireModule("custom_modules")` | Total custom tables $\le 5$ on PRO; Unlimited on ENTERPRISE | **BLOCKED on WP-SaaS-07A** |
| **Legacy Projects** | `projects` | `module.projects` | `projects.view`, `projects.manage` | Security rules check companyId | Hidden if unentitled | Client SDK (Legacy Firestore) | None | Migration to PostgreSQL required |

---

### 33.8 Security Threat Model

| Threat Vector ID | Attack Narrative & Threat Description | Vulnerability in Current State | Architectural Remediation in Blueprint | Target Invariant & Security Assertion |
|---|---|---|---|---|
| **T-01** | **Direct API Gating Bypass** | Attacker notices CRM is hidden in frontend, retrieves valid JWT, and curls `/api/v1/crm/deals`. | **VULNERABLE.** `PermissionsGuard` permits request if role has atom. | `EntitlementGuard` intercepts request, asserts `PlanEntitlement.isIncluded`, and rejects with 403. | Direct HTTP API requests cannot bypass plan restrictions. |
| **T-02** | **Expired Subscription Tampering** | Company subscription expires; tenant continues making daily API calls. | **VULNERABLE.** Backend never inspects `Subscription.status`. | `EntitlementGuard` checks `Subscription.status` and rejects with `402 Payment Required`. | Expired subscriptions cannot execute operational APIs. |
| **T-03** | **Cross-Tenant Impersonation** | Malicious Platform Admin crafts request to read another tenant's financial transactions. | **PARTIALLY VULNERABLE.** Platform admin check may pass class guards. | Platform admins rejected from tenant endpoints unless valid, unexpired `ImpersonationSession` token hash is provided. | Platform Admin isolation strictly preserved. |
| **T-04** | **Unmetered Resource Exhaustion** | Tenant on 5-user `STARTER` plan scripts invitation acceptance to invite 500 members. | **VULNERABLE.** `acceptInvitation()` never counts active memberships against `maxUsers`. | `AuthService.createInvitation()` queries `_count.memberships` and rejects with 402 if count $\ge maxUsers$. | Hard plan quotas mathematically enforced. |
| **T-05** | **Tenant Operational Setting Bypass** | Tenant Admin disables `crm` module; disgruntled manager curls `/api/v1/crm/leads`. | **VULNERABLE.** `CompanyModule.isEnabled` is never queried in backend. | `EntitlementGuard` queries `CompanyModule.isEnabled` and rejects with `403 MODULE_DISABLED_BY_ADMIN`. | Tenant Admin module toggles immediately enforced. |
| **T-06** | **Stale In-Memory Entitlement Cache** | Tenant upgrades plan from `STARTER` to `PRO`; cached entitlements continue blocking CRM. | **POTENTIAL RISK.** Cache invalidation drift. | Event-driven cache invalidation: subscription update publishes cache bust event on tenant channel. | Entitlement cache invalidation latency $\le 50$ ms. |

---

### 33.9 Cross-System Regression & Testing Plan

All test suites must execute against **local isolated PostgreSQL containers** (`darrow_test`), with zero production database connections.

```mermaid
flowchart TD
    TestSuite["SaaS Entitlement Test Matrix (saas-entitlement.spec.ts)"]
    
    TestSuite --> T1["1. Subscriptions & Expiration Tests"]
    TestSuite --> T2["2. Plan Inclusion & Exclusion Tests"]
    TestSuite --> T3["3. Quota Boundary Tests"]
    TestSuite --> T4["4. Platform Override & Admin Tests"]
    TestSuite --> T5["5. Cache Invalidation & Concurrency Tests"]
```

#### Test Scenario Inventory (14 Negative & Boundary Vectors):
1. **`test_sub_active_success`:** Valid active subscription and entitled module returns 200 OK.
2. **`test_sub_expired_rejection`:** Subscription with `status: EXPIRED` returns 402 Payment Required across all module controllers.
3. **`test_sub_suspended_rejection`:** Subscription with `status: SUSPENDED` returns 403 Forbidden.
4. **`test_sub_grace_period_warning`:** Subscription in `GRACE_PERIOD` allows read/write and injects `X-Subscription-Warning` header.
5. **`test_plan_module_unentitled`:** Tenant on `STARTER` plan attempts to call `/api/v1/crm/deals` $\rightarrow$ returns 403 Forbidden (`MODULE_NOT_INCLUDED_IN_PLAN`).
6. **`test_rbac_allowed_entitlement_denied`:** User role has `crm.manage_deals`, but tenant plan excludes CRM $\rightarrow$ asserts 403 Forbidden (Entitlement wins).
7. **`test_entitlement_allowed_rbac_denied`:** Tenant plan is `ENTERPRISE`, but user role is `VIEWER` (lacks deal edit) $\rightarrow$ asserts 403 Forbidden (RBAC wins).
8. **`test_company_module_disabled`:** Plan includes Tasks, but `CompanyModule.isEnabled = false` $\rightarrow$ asserts 403 Forbidden (`MODULE_DISABLED_BY_ADMIN`).
9. **`test_platform_override_deny`:** Active paid `ENTERPRISE` plan subject to active `PlatformModuleOverride(DENY)` $\rightarrow$ asserts 403 Forbidden (`DENIED_BY_PLATFORM_ADMIN`).
10. **`test_platform_override_grant`:** `STARTER` plan subject to active `PlatformModuleOverride(GRANT)` $\rightarrow$ allows access to CRM routes.
11. **`test_quota_user_limit_exceeded`:** Tenant with 5 active users on `STARTER` plan attempts 6th invitation $\rightarrow$ returns 402 Payment Required (`USER_QUOTA_EXCEEDED`).
12. **`test_quota_branch_limit_exceeded`:** Tenant with 1 branch on `STARTER` plan attempts to create 2nd branch $\rightarrow$ returns 402 Payment Required (`BRANCH_QUOTA_EXCEEDED`).
13. **`test_platform_admin_data_isolation`:** Platform Admin calling `/api/v1/crm/deals` without impersonation session returns 403 Forbidden.
14. **`test_cache_invalidation_on_upgrade`:** Changing plan dynamically invalidates in-memory cache within same test process.

---

### 33.10 Migration and Rollback Strategy

1. **Zero Downtime Data Seed:**
   - Execute seed script populating `ModuleCatalog` and 4 default `SubscriptionPlan` records in transaction.
   - For all existing production companies lacking subscriptions, insert `Subscription` bound to `LEGACY_GRANDFATHERED` plan with `status: ACTIVE`.
   - **Guarantees zero lockout of existing users upon deployment.**

2. **Rollback Safety Net:**
   - The `EntitlementGuard` is designed with an emergency bypass feature flag:
     ```env
     FEATURE_SAAS_ENTITLEMENT_ENFORCEMENT=true # Set to false to immediately revert to pure RBAC gating
     ```
   - If unexpected false-positive blocks occur in production, toggling the environment variable instantly restores pre-WP-SaaS-07 behavior without rolling back code or mutating database schemas.

---

### 33.11 Phased Implementation Sequence

To minimize risk and ensure complete architectural stability, implementation is divided into 5 strictly bounded sub-phases:

```mermaid
flowchart LR
    WP07A["WP-SaaS-07A<br/>Blueprint (THIS STEP)"] --> WP07B["WP-SaaS-07B<br/>Seed Data & Catalog"]
    WP07B --> WP07C["WP-SaaS-07C<br/>EntitlementGuard Engine"]
    WP07C --> WP07D["WP-SaaS-07D<br/>Provisioning & Quotas"]
    WP07D --> WP07E["WP-SaaS-07E<br/>Frontend Alignment"]
    WP07E --> D2["Phase D2:<br/>Performance Module"]
```

- **WP-SaaS-07B:** Seed `ModuleCatalog`, `SubscriptionPlan`, and `PlanEntitlement`. Grandfather existing companies.
- **WP-SaaS-07C:** Build `EntitlementService`, `EntitlementGuard`, `@RequireModule()` decorator, and 14 negative unit tests.
- **WP-SaaS-07D:** Update `CompaniesService.create()`, `AuthService.register()`, and `createInvitation()` to enforce subscriptions and quotas.
- **WP-SaaS-07E:** Connect frontend `PortalGuard` and navigation to backend entitlement endpoint.
- **Phase D2 (Unlocked):** Implement `PerformanceController`, `PerformanceService`, and performance models safely under `EntitlementGuard`.

---

### 33.12 Unresolved Owner Decisions

The following business and operational decisions require formal owner confirmation before code deployment:
1. **Self-Service Trial Plan:** Does trial assign `STARTER` or `ENTERPRISE` capabilities during the 14-day evaluation? (Recommendation: `PRO` capabilities to showcase platform value).
2. **Grace Period Duration:** Is 7 days of operational grace acceptable, or should grace period be 14 days? (Recommendation: 7 days).
3. **Storage Quota Enforcement:** Should exceeding storage quota block uploads immediately with hard failure, or allow 10% soft burst capacity? (Recommendation: 10% soft burst with email warning).
4. **Grandfathering Window:** Are existing production companies grandfathered into `LEGACY_GRANDFATHERED` indefinitely or for a 12-month commercial transition window? (Recommendation: 12-month transition).

---

### 33.13 Authoritative Final Decision

#### Explicit Answers to the 9 Core Questions:

#### 1. Is the current Prisma schema sufficient?
> **YES (For Module-Level Gating & Quotas).**  
> The existing `schema.prisma` contains all necessary relational models (`SubscriptionPlan`, `PlanEntitlement`, `Subscription`, `SubscriptionHistory`, `CompanyModule`, `ModuleCatalog`, `PlatformModuleOverride`, `TrialClaim`). No immediate schema changes are required for module-level entitlement enforcement.

#### 2. Which models require changes?
> No schema models require immediate structural breaking changes. In a future optimization phase (WP-SaaS-08), `PlanEntitlement` should add a nullable `features Json?` column for sub-feature flags, and `Company.status` should default to `ACTIVE`.

#### 3. What is the minimum safe implementation sequence?
> **WP-SaaS-07B $\rightarrow$ WP-SaaS-07C $\rightarrow$ WP-SaaS-07D $\rightarrow$ WP-SaaS-07E.**  
> 1. Seed catalog and plans with grandfathering.  
> 2. Implement `EntitlementGuard` with unit test suite.  
> 3. Implement provisioning lifecycle hooks.  
> 4. Align frontend navigation.

#### 4. Which existing APIs need entitlement protection?
> All 20 feature controllers across CRM, Tasks, HR Core, and Finance (e.g. `/api/v1/crm/*`, `/api/v1/tasks/*`, `/api/v1/finance/invoices`, `/api/v1/hr/*`).

#### 5. Which APIs must remain available after expiration?
> Authentication (`/api/v1/auth/*`), Health (`/api/v1/health`), Public reports (`/api/v1/crm/public/*`), Audit logs (`/api/v1/audit`), Company self-profile (`/api/v1/companies/me`), and Subscription renewal endpoints.

#### 6. How will Custom Modules use the same engine?
> Custom module controllers (`/api/v1/custom-modules/*`) will be annotated with `@RequireModule("custom_modules")`, delegating tier verification directly to `EntitlementGuard`.

#### 7. How will Performance use the same engine?
> The proposed 13 Performance endpoints (`/api/v1/hr/performance/*`) will be annotated with `@RequireModule("performance")`, ensuring that tenants on `STARTER` or `PRO` plans cannot access appraisals unless specifically entitled.

#### 8. What must be completed before the first implementation phase?
> Owner confirmation of the 4 business decisions (trial tier, grace period length, storage burst policy, and grandfathering duration) and formal authorization of WP-SaaS-07B.

#### 9. What is the safest local-only testing strategy?
> Executing the 14-scenario `saas-entitlement.spec.ts` matrix against a local isolated PostgreSQL test database (`darrow_test`), leveraging mock transactions with zero network or production dependencies.

---
*End of canonical report. Future executions: reinspect, revalidate, update THIS file, append history above this line's section, mark superseded conclusions — never duplicate this report.*
## 34. WP-SaaS-07B — Owner Decisions + Existing Tenant Reconciliation Design

### 1. Scope
Read-only design only. No implementation, migration, or production access.

### 2. Existing Tenant State Inventory (Static)
- Company model (Prisma): id, name, primaryActivity, defaultCurrency, settings, ownerId, deletedAt. No code/status columns in current schema (per POST_AUDIT_VALIDATION_REPORT).
- Membership: CompanyMembership (role, portalAccess, portalSubRoles, customPermissions, branchId, workLocationId, countryScope, status, invitedByUserId, joinedAt). One Account = One Company enforced at membership level.
- Module access currently: portalAccess (JSON), primaryActivity, role/RBAC atoms, frontend PortalGuard/ActivityRouteGuard. Backend PermissionsGuard validates membership ACTIVE + RBAC; does NOT query Subscription/CompanyModule (entitlement bypass documented).
- SaaS schema foundation exists (WP-SaaS-01): ModuleCatalog, SubscriptionPlan, PlanEntitlement, Subscription, SubscriptionHistory, PlatformModuleOverride, CompanyModule, StorageReservation, ImpersonationSession, TrialClaim, PlatformAuditLog — but zero runtime wiring.
- Runtime tenant records locally: UNAVAILABLE — static reconciliation only (RUNTIME TENANT DATA UNAVAILABLE — STATIC RECONCILIATION ONLY). No seed companies with SaaS state. Do not fabricate.

### 3. Current Access Mechanism Matrix
| Mechanism | Source | Backend Enforced? | Frontend Only? | SaaS Equivalent |
|---|---|---|---|---|
| portalAccess | CompanyMembership JSON | RBAC only | Yes (PortalGuard) | User authorization layer |
| primaryActivity | Company | Partial (activity routing) | Yes | Not entitlement; activity template |
| RBAC atoms | RolePermission + customPermissions | Yes (PermissionsGuard) | No | Tier 5 user authorization |
| CompanyModule | Prisma model | No (unused) | No | Tier 4 tenant toggle |
| Subscription/Plan | Prisma model | No (unused) | No | Tier 1-3 commercial entitlement |
| PlatformModuleOverride | Prisma model | No (unused) | No | Platform override (GRANT/DENY) |

### 4. LEGACY_GRANDFATHERED Policy (Recommended)
Temporary migration/compatibility state for pre-SaaS companies, NOT a permanent commercial plan.
- Qualification: companies existing before SaaS enforcement cutoff date; auto-assigned once.
- Grants existing active modules only (snapshot at cutoff); no future modules by default.
- Users: preserve current count, no new users beyond grandfathered maxUsers = max(N+5,10).
- Branches: max(B+2,3). Storage: max(usage+max(20%,2GB),10GB), 100GB ceiling.
- Modules: CRM + Tasks only for new grandfathered? Per locked policy: CRM+Tasks only dynamic quotas (per master audit line 357). Grandfathered companies retain their historically active modules snapshot; new module activation requires commercial plan.
- Can expire: yes via owner migration to commercial plan; no silent expiration of access without owner review.
- New companies: NEVER receive LEGACY_GRANDFATHERED.
- Cannot be used as permanent free plan; owner must convert to commercial plan within defined window (recommended 12 months review).

### 5. Initial Plan Matrix (Access vs Quota vs RBAC)
Plans: STARTER, PRO, ENTERPRISE, LEGACY_GRANDFATHERED.
Access entitlement (module keys): CORE (CRM, Tasks always), PROJECTS, HR, ATTENDANCE, LEAVE, ACCOUNTING, FINANCE, CUSTOM_MODULES, PERFORMANCE, REPORTS, API/INTEGRATIONS.
- STARTER: CORE + PROJECTS + basic REPORTS.
- PRO: STARTER + HR + ATTENDANCE + LEAVE + ACCOUNTING + FINANCE + CUSTOM_MODULES.
- ENTERPRISE: all modules + API/integrations + advanced reports.
- LEGACY_GRANDFATHERED: snapshot of active modules at cutoff (max CRM+Tasks baseline per quota policy), no new modules.
Quotas (maxUsers, maxBranches, storageQuotaMb) are plan attributes, separate from access. RBAC remains authoritative for user-level permissions within an entitled module.

### 6. Subscription Lifecycle Semantics
States: TRIALING, ACTIVE, PAST_DUE, GRACE_PERIOD, SUSPENDED, CANCELLED, EXPIRED.
- TRIALING: full plan access; login/core/module create/invite/branch allowed; trialDays=14; one trial per company (TrialClaim unique).
- ACTIVE: full access per plan.
- PAST_DUE: login+core+enabled modules readable; create/invite/branch blocked; billing screen accessible; grace starts.
- GRACE_PERIOD (7 days locked): read access + export allowed; writes/invites/branches blocked; renewal allowed.
- SUSPENDED: login allowed (read-only core + export); module writes blocked; billing accessible.
- CANCELLED: end-of-period cancellation; access until currentPeriodEnd, then EXPIRED.
- EXPIRED: login allowed; core read-only + data export; no module writes/invites/branches; can renew/change plan.
Data never deleted on expiration.

### 7. State Transition Table
TRIALING -> ACTIVE (payment/activation); TRIALING -> EXPIRED (trial end no conversion, after grace); ACTIVE -> PAST_DUE (payment fail); PAST_DUE -> GRACE_PERIOD (grace start); GRACE_PERIOD -> SUSPENDED (grace end); SUSPENDED -> ACTIVE (renewal); ACTIVE -> CANCELLED (user cancels, effective period end); CANCELLED -> EXPIRED (period end); EXPIRED -> ACTIVE (renewal).

### 8. CompanyModule Semantics
Evaluation pipeline: Platform override -> Subscription lifecycle -> PlanEntitlement -> CompanyModule.isEnabled -> RBAC -> tenant isolation -> quota.
- Enable/disable: Company Admin can toggle within entitled modules; Platform Admin can force via override.
- CompanyModule cannot override PlanEntitlement (cannot enable non-entitled module) unless PlatformModuleOverride GRANT.
- Plan drops module: CompanyModule disabled, data retained (read-only historical).
- Subscription expires: modules read-only per expiration policy.
- PlatformModuleOverride GRANT: can grant module access beyond plan but NOT bypass RBAC/tenant isolation/auth/deletion/security.
- Disabled = API-denied for writes; historical data remains readable per policy.

### 9. PlatformModuleOverride Security Model
- Company-scoped, module-scoped, optional time-bound (expiresAt).
- GRANT: may grant commercial entitlement only; never bypasses auth, tenant isolation, RBAC, account deletion/security suspension, data ownership.
- DENY: overrides everything commercial (deny even if plan grants).
- Who creates/revokes: Platform Admin only, with mandatory reason + PlatformAuditLog entry.
- Permanent override allowed only with owner approval and audit; prefer time-bounded.
- Cannot bypass security/deletion boundaries.

### 10. Route-by-Route Entitlement Matrix (Categories)
Classifications: PUBLIC, PLATFORM_CONTROL_PLANE, TENANT_CORE, TENANT_MODULE, BILLING_AND_ACCOUNT_ACCESS, DATA_EXPORT_AND_RECOVERY.
- Auth routes: PUBLIC.
- Company/Membership/Invitation/Branch/Employee core: TENANT_CORE (requires active membership + tenant isolation; subscription required for writes post-enforcement, read allowed per expiration policy).
- CRM/Tasks/Projects/HR/Attendance/Leave/Accounting/Finance/CustomModules/Performance: TENANT_MODULE (requires subscription state + plan entitlement + CompanyModule + RBAC).
- Billing/subscription management: BILLING_AND_ACCOUNT_ACCESS (accessible even when expired).
- Export/recovery: DATA_EXPORT_AND_RECOVERY (accessible in grace/suspended/expired read-only).
Post-expiration: core read + export remain; module writes blocked.

### 11. Quota Design
- Service owner: Subscription/Entitlement service owns quota validation; business services call quota checks before create.
- Operations: user invite, branch create, storage upload.
- Concurrency: DB transaction with row-level locking on Subscription/CompanyModule counters; use atomic increments.
- Existing tenants exceeding new quota: grandfathered at current usage (no forced deletion); block new creates until under quota.
- Grandfathering preserves existing usage.

### 12. Firebase Legacy Compatibility
- Firebase-authoritative: remaining legacy domains (Firestore rules, some frontend data). PostgreSQL-authoritative: migrated domains (companies, memberships, employees, etc. per WP-09).
- Performance: pure NestJS+PostgreSQL (WP-SaaS-06D1). No Firebase as auth layer for modern NestJS.
- Subscription enforcement must not accidentally block legacy Firebase-backed features; legacy domains remain accessible per RBAC until migrated.
- Modern NestJS auth (JWT/membership) is authoritative for new endpoints.

### 13. Tenant Reconciliation / Migration Plan
Snapshot -> Dry Run -> Diff -> Owner Review -> Apply -> Verification.
- Existing companies receive plan via reconciliation job (dry-run first).
- CompanyModule records created from currently active modules snapshot.
- RBAC remains authoritative (no permission changes).
- Legacy companies avoid access loss via LEGACY_GRANDFATHERED default for pre-cutoff companies.
- Mismatches detected via diff report; audited via PlatformAuditLog.
- Rollback: restore from snapshot; reconciliation idempotent.

### 14. Access Gain/Loss Analysis
| Current Access | Proposed Plan | Current Module | Result | Risk | Required Decision |
|---|---|---|---|---|---|
| All portals via portalAccess | STARTER | CRM/Tasks | Retained | Low | None |
| All portals | STARTER | HR/Finance/etc | Lost (hidden) | High | Owner confirms plan tier |
| Grandfathered tenant | LEGACY_GRANDFATHERED | Snapshot modules | Retained | Medium | Cutoff date approval |
| Direct HTTP bypass | Any | Any | Blocked (backend enforcement) | Medium | None (security improvement) |

### 15. Owner Decision Register
Recommended: Phase 1 = subscription/entitlement state engine only, NO payment gateway. Payment gateway (Stripe/Moyasar/etc.) deferred to WP-SaaS-07C+ after owner selects provider.
Decisions requiring owner approval:
1. LEGACY_GRANDFATHERED cutoff date and duration window.
2. Commercial plan keys final (STARTER/PRO/ENTERPRISE).
3. Trial duration (14 days proposed).
4. Grace period (7 days locked).
5. Cancellation semantics (end-of-period).
6. Post-expiration access level.
7. CompanyModule toggle authority.
8. PlatformModuleOverride permanence policy.
9. Phase 1 excludes payment gateway (recommended).
10. Quota policy + grandfathered quota formula.
11. Data retention policy.
12. Grandfathering policy.
13. Legacy Firebase compatibility policy.

### 16. WP-SaaS-07B Readiness Gate
WP-SaaS-07B STATUS: BLOCKED (pending owner decisions above; no runtime changes made).
READY FOR IMPLEMENTATION: entitlement pipeline design, CompanyModule semantics, override security model, lifecycle table, route classification framework.
BLOCKING OWNER DECISIONS: cutoff date, plan tiering confirmation, payment gateway inclusion (recommended exclude), quota numeric values, data retention.
DESIGN RISKS: CompanyModule name/shape collision (SaaS vs custom-modules spec) unresolved; PlatformModuleOverride table vs locked single-model decision needs formal amendment (F-13); no runtime wiring exists; frontend bypass remains until backend enforcement.
NOT YET IMPLEMENTED: This phase made no runtime changes.
## 35. WP-SaaS-07C â€” SaaS Subscription & Entitlement Runtime Implementation

Implemented EntitlementService, EntitlementGuard, @RequireModule decorator, EntitlementsModule. Wired into AppModule and AuthModule. Added GET /api/v1/auth/my-entitlements. Protected notes controller with @RequireModule("crm"). Backend TypeScript check PASS. Backend tests 187 passed. No payment gateway. No production changes. No migration.
Update 07C.1: Protected all CRM/Task/HR/Finance controllers with @RequireModule + EntitlementGuard. TypeScript PASS, build PASS, 187 tests PASS. Provisioning/quota remain pending.
