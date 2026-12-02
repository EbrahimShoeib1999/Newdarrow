# D-Arrow — Frontend Zero-Firebase Migration

**Date:** 2026-12-02
**Branch:** `main` (ahead of `origin/main` by 1 commit `e1b5400`). **No commit / no push.**
**Status:** Build/typecheck unblocked + first core module migrated. Full Firebase elimination is a multi-phase effort; remaining work is marked **BLOCKED / Pending** with exact files.

> Priority applied: system stability and data integrity over a cosmetic zero Firebase grep count. No Firebase data was deleted, no destructive DB operation performed.
>
> **Update 2026-12-02 (Phase 2):** Backend **users API** added (`/users` CRUD, tenant-scoped, RBAC, audit; users e2e 6/6). Frontend **notifications**, **document-approval**, and **use-users** migrated to NestJS. Runtime Firebase imports 89 → 82. Build/typecheck PASS. See `docs/architecture/CORE-FIREBASE-MIGRATION-PHASE-2.md`.

---

## 1. Original 168-reference inventory (classified)

The earlier "168 matches" included comments, docs, and type-only usages. The **runtime** Firebase surface is **91 import statements across ~45 files** (grep `from "firebase/..." | "@/lib/firebase"`). Classified:

### Core (in scope) — runtime Firebase
| Feature | Files | Firebase API | Purpose |
|---|---|---|---|
| Init | `src/lib/firebase.ts` | app/auth/firestore/storage/analytics + emulators | `initializeApp` — root of all runtime usage |
| HR | `people/api/people.service.ts`, `work-schedule.service.ts`, `daily-reports.service.ts`, `attendance-notifications.service.ts`, `pages/PerformancePage.tsx`, `stores/attendance.store.ts`, `types/*.ts` | firestore | employees, attendance, schedules, daily reports, performance |
| Finance | `billing/api/billing.service.ts`, `generic-document.service.ts`, `invoice-share.service.ts` | firestore + storage | invoices, generic docs, shared invoice PDF upload |
| Projects | `projects/api/projects.service.ts`, `project-settings.service.ts` | firestore | projects, settings |
| Notifications | `notifications/api/notifications.service.ts`, `document-approval-notifications.ts` | firestore | notification feed, approvals |
| Users | `users/api/users.service.ts`, `hooks/use-users.ts` | firestore | role/portal/status/delete, roster |
| Companies | `companies/api/pricing.service.ts`, `invites.service.ts` | firestore | pricing, invites |
| Auth | `auth/api/otp.service.ts`, `invitation-onboarding.ts`, `pages/profile-page.tsx` | firestore + auth | OTP, onboarding, password reauth |
| Audit | `admin/api/audit-log.service.ts` | firestore | **MIGRATED this task** (record → NestJS) |
| Seed | `lib/seed-firestore.ts`, `admin/pages/SeedPage.tsx` | firestore | dev seed utility |

### Out of scope (optional modules) — runtime Firebase
`chat/*` (4), `school/*` (1), `real-estate/*` (4), `agency/*` (1), `custom-modules/*` (1), `automation/*` (3), `accounting/*` (2), `facilities/*` (1), `meetings/*` (1), `assistant/*` (1), `dataconnect-generated/*` (2). These are **not** to be implemented now; they remain isolated pending a product decision.

### Non-runtime (not counted as dependency)
Comments in `image-utils.ts`, `activity-routes.ts`, `rem-rules.ts`, `work-schedule-rules.ts`, `campaign-rules.ts`, `module-engine.ts`, `automation-predicates.ts`, `invite-delivery.ts`, `post-login.ts`, `reset-password-page.tsx`, `ai-provider.ts`, `timestamp.ts`, `invoice.ts`, `custom-module.types.ts`, `real-estate.types.ts`, `marketing.types.ts`, `attachment-thumbnail.tsx`.

---

## 2. References removed
- `src/features/admin/api/audit-log.service.ts` — removed `firebase/firestore` + `@/lib/firebase` imports (2 import lines). `record()` now `POST /audit`.

## 3. References migrated
- **Audit** (`audit-log.service.ts`): `record()` → NestJS `POST /audit` (backend derives companyId/actorUserId from token, applies redaction, persists to PostgreSQL). `listRecent()` already used `/platform/audit`.
- **Tasks notifications** (`task-notifications.service.ts`): removed duplicate/unused imports; already uses `apiClient` for in-app notifications (NestJS) — only EmailJS (external, not Firebase) remains.

## 4. References confirmed legacy / non-runtime
- All comment/type-only matches listed in §1 (non-runtime).
- `dataconnect-generated/*` — generated SDK scaffolding, not imported by app runtime (verify before deletion).

## 5. Module-by-module migration status
| Module | Status | Blocker |
|---|---|---|
| Auth (login/refresh/logout/me) | COMPLETE (already NestJS) | — |
| Audit | **COMPLETE (this task)** | — |
| Tasks (in-app notifications) | COMPLETE (NestJS) | — |
| Users | Pending | Needs backend endpoints: update role, portal access, status, delete, unassigned list/assign |
| Companies (pricing/invites) | Pending | Needs pricing + invite backend endpoints |
| HR (people/attendance/schedules/reports) | Pending | Large surface; needs multiple backend endpoints + realtime strategy |
| Finance (billing/invoices/share) | Pending | Needs storage migration for invoice-share + billing endpoints |
| Projects | Pending | Backend Projects API exists (this repo); frontend service rewrite needed |
| Notifications | Pending | Needs tenant Notification feed (backend PARTIAL) |
| Storage (billing/people) | Pending | Move to StorageService |
| Optional modules | Out of scope | Deferred |

## 6. NestJS APIs used / created
- Used: `POST /audit`, `GET /platform/audit`, `/auth/*`, `/platform/users`, `/crm/notifications/*`.
- Created (previous task): `/projects/*` (full Projects API).
- Still required (not created): users role/portal/status/delete, pricing, invites, tenant notifications feed, billing/people endpoints.

## 7. Storage migration
- CRM/Tasks/Projects attachments already use `StorageService` (no Firebase).
- Billing `invoice-share.service.ts` still uploads to Firebase Storage → Pending (needs backend share endpoint + StorageService).

## 8. Authentication migration
- Login/register/refresh/logout/me already NestJS (`auth.service.ts` via `apiClient`).
- Remaining Firebase auth: `otp.service.ts` (Firestore OTP), `profile-page.tsx` (Firebase reauth), `invitation-onboarding.ts` (Firestore) → Pending.

## 9. Notifications / realtime
- No Firestore `onSnapshot` in core after audit migration except HR/people attendance store + notifications feed (Pending).
- Strategy: REST + TanStack Query invalidation; add NestJS WebSocket only if genuine realtime is required.

## 10. Frontend build/typecheck before & after
| | Before | After |
|---|---|---|
| `tsc -b` | **FAIL — 56 errors** (platform + tasks) | **PASS (exit 0)** |
| `npm run build` | FAIL (tsc gate) | **PASS** (built in 1m18s) |

Fixes: added `destructive` Badge variant alias; removed 56 unused imports/type-only issues; fixed `PlatformCard` (i18next children vs framer-motion typing → plain elements, API preserved); fixed `PlatformHeader`/`PlatformLayout` (AnimatePresence/Separator/sidebarCollapsed); fixed `company-detail-page` (`PlatformAuditEntry` fields `targetId`/`timestamp`); fixed `companies-page` (Input size, Select onValueChange); fixed `users-page` (heroui Select `textValue` + single map child); fixed `task-notifications.service.ts` duplicate import.

## 11. Backend / frontend tests
- Backend: unit 203/203; E2E (individual) all pass incl. projects 8/8 (see CORE-BACKEND audit).
- Frontend: typecheck + build green. No new frontend unit tests added (existing scripts are emulator-based, out of scope).

## 12. Browser E2E evidence
- **Not run** — BLOCKED. Playwright browser run against the live NestJS stack was not executed in this session; no browser claim is made.

## 13. Firebase dependency scan results
- `package.json` still lists `firebase@^12.12.1` (dep), `firebase-admin`, `@firebase/rules-unit-testing` (devDeps).
- Build output still emits `vendor-firebase-*.js` (404 kB) → Firebase is still a runtime dependency.
- Backend: zero Firebase deps.

## 14. Runtime network evidence
- Not captured (no browser session). Static evidence: `vendor-firebase` bundle present; `src/lib/firebase.ts` still calls `initializeApp`.

## 15. Remaining blockers (exact files)
1. `src/lib/firebase.ts` — `initializeApp` at import; cannot remove until all importers migrated.
2. Core importers still on Firestore: `people/*` (7 files), `billing/*` (3), `projects/*` (2), `notifications/*` (2), `users/*` (2), `companies/*` (2), `auth/otp.service.ts` + `invitation-onboarding.ts` + `profile-page.tsx`, `stores/attendance.store.ts`, `lib/seed-firestore.ts` + `admin/pages/SeedPage.tsx`.
3. Optional modules (chat/school/real-estate/agency/custom-modules/automation/accounting/facilities/meetings/assistant) — out of scope; isolate before deletion.
4. Missing backend endpoints for users role/portal/status/delete, pricing, invites, tenant notifications feed.
5. Billing invoice-share Firebase Storage upload.
6. Browser/Playwright verification not performed.

## 16. Git status & changed files
- No commit/push. `git diff --check` clean.
- This task changed (frontend only + report):
  - `src/components/ui/badge.tsx` (add `destructive` variant)
  - `src/features/tasks/api/task-notifications.service.ts` (dedupe imports)
  - `src/features/platform/components/*` (PlatformCard, PlatformHeader, PlatformLayout, PlatformBreadcrumbs, platform-* unused imports)
  - `src/features/platform/theme/PlatformThemeProvider.tsx`
  - `src/features/platform/pages/*` (audit, invoices, notifications, company-detail, companies, users)
  - `src/features/admin/api/audit-log.service.ts` (Firestore → NestJS)
  - `docs/architecture/FRONTEND-ZERO-FIREBASE-MIGRATION.md` (this file)
- Previous task's backend Projects changes remain in working tree (unchanged).

---

## Safe phased plan to reach zero Firebase (next phases)
1. **Backend endpoints**: users role/portal/status/delete + unassigned; pricing; invites; tenant Notification feed; billing share (StorageService).
2. **Frontend services**: re-point each core service to `apiClient` (people, billing, projects, notifications, users, companies, auth otp); remove Firestore calls.
3. **Realtime**: replace `onSnapshot` (attendance store, notifications) with TanStack Query refetch or NestJS WS.
4. **Storage**: move invoice-share + any remaining uploads to StorageService.
5. **Remove init**: delete `src/lib/firebase.ts`; remove all `@/lib/firebase` imports.
6. **Optional modules**: isolate behind a feature flag or remove if not in product.
7. **Deps**: remove `firebase`/`firebase-admin`/`@firebase/rules-unit-testing`; delete rules/emulator config; strip `VITE_FIREBASE_*`.
8. **Proof**: static scan + dependency graph + runtime network + browser console (no Firebase requests).