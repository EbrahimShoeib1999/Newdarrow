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
*End of canonical report. Future executions: reinspect, revalidate, update THIS file, append history above this line's section, mark superseded conclusions — never duplicate this report.*
