# D-Arrow — Core Firebase Migration Phase 3 (Status: NOT COMPLETE)

**Date:** 2026-12-02
**Branch:** `main` (ahead of `origin/main` by 1 commit `e1b5400`). **No commit / no push.**
**Verdict:** **Phase 3 NOT complete.** Core Firebase runtime usage remains. Per the acceptance rule ("إذا بقي أي Firebase runtime usage داخل Core: لا تعلن PASS"), this phase is reported **BLOCKED**, not done. No browser E2E was run; no zero-Firebase claim is made.

---

## 1. Inventory before (this phase) — 82 runtime imports
| Feature | Files | Firebase API | Core/Optional |
|---|---|---|---|
| Init | `src/lib/firebase.ts` | app/auth/firestore/storage/analytics | Core (root) |
| People/HR | `people/api/people.service.ts` (**1516 lines**), `work-schedule.service.ts`, `daily-reports.service.ts`, `attendance-notifications.service.ts`, `pages/PerformancePage.tsx`, `types/people.types.ts`, `types/daily-report.types.ts` | firestore + auth | **Core** |
| Attendance | `stores/attendance.store.ts` | firestore + auth | **Core** |
| Billing | `billing/api/billing.service.ts`, `generic-document.service.ts`, `invoice-share.service.ts` | firestore + storage | **Core** |
| Projects | `projects/api/projects.service.ts`, `project-settings.service.ts` | firestore | **Core** |
| Companies | `companies/api/pricing.service.ts`, `invites.service.ts` | firestore | **Core** |
| Auth | `auth/api/otp.service.ts`, `invitation-onboarding.ts`, `pages/profile-page.tsx` | firestore + auth | **Core** |
| Users | `users/api/users.service.ts` | firestore | **Core** (portal/custom/unassigned legacy) |
| Seed | `lib/seed-firestore.ts`, `admin/pages/SeedPage.tsx` | firestore | Dev tool |
| Optional | `chat/*` (4), `school/*` (1), `real-estate/*` (4), `agency/*` (1), `custom-modules/*` (1), `automation/*` (3), `accounting/*` (2), `facilities/*` (1), `meetings/*` (1), `assistant/*` (1), `dataconnect-generated/*` (2) | firestore | **Out of scope** |

## 2. Inventory after (this phase)
Unchanged at 82 — no core consumer could be fully migrated in this session (see blockers).

## 3. Core migrations completed (cumulative)
- Audit (`audit-log.service.ts`) — Phase 1.
- Notifications (`notifications.service.ts`, `document-approval-notifications.ts`), users roster (`use-users.ts`) — Phase 2.
- Backend users API (`/users`) — Phase 2 (e2e 6/6).

## 4. APIs added (cumulative)
- `/projects/*` (Projects backend), `/users/*` (Users backend). Reused: `/crm/notifications`, `/hr/*`, `/finance/*`, `/platform/audit`, `/auth/*`.

## 5. Why the remaining core migration is BLOCKED (dependency analysis)
The remaining core Firebase usage is **not independent** — it forms a tightly coupled cluster rooted at two shared dependencies:

1. **`PeopleService` (1516 lines, Firestore + Firebase Auth)** — the single largest core consumer. `attendance.store`, `people types`, `daily-reports`, `work-schedule`, `attendance-notifications`, `PerformancePage` all depend on it. Migrating it means re-implementing ~1500 lines against the HR backend (employees/attendance/leave/late-policy) AND removing the `auth.currentUser` (Firebase Auth) checks inside it and in `attendance.store`.
2. **`src/lib/firebase.ts` `initializeApp`** — cannot be removed until every importer (core + optional) is migrated/isolated.

Because `attendance.store` calls `PeopleService` (Firestore) and reads `auth.currentUser` (Firebase Auth), it **cannot be migrated in isolation** without first migrating `PeopleService` and the auth store cutover. This is a multi-file, interdependent refactor — not a single-file swap.

## 6. Auth migration
Login/refresh/logout/me already NestJS. Remaining Firebase Auth runtime: `auth.currentUser` reads inside `PeopleService` + `attendance.store`; `profile-page.tsx` (Firebase reauth); `otp.service.ts` (Firestore OTP). OTP is **not** part of the core login/refresh/lockout flows (login uses NestJS JWT) — it is a legacy Firebase path that should be removed, not re-implemented, pending confirmation it is unused.

## 7. People / Companies / Attendance / Projects / Finance / Storage
All Pending — blocked on `PeopleService` + `initializeApp` (see §5). Projects backend is complete; frontend `projects.service.ts` still Firestore. Billing `invoice-share` still Firebase Storage.

## 8. Optional module isolation
Not done. Optional modules (~21 imports) still in the build and still import Firebase. They must be removed from routing/nav/build before Firebase deps can be dropped.

## 9. Removed Firebase dependencies
None this phase (deps remain until all consumers migrated/isolated).

## 10. Bundle analysis
`vendor-firebase-*.js` (~404 kB) still emitted — `src/lib/firebase.ts` still imported by 82 files.

## 11. Browser E2E
**Not executed.** No Playwright session. No browser claim.

## 12. Network verification
Not captured.

## 13. Build / typecheck (current)
| Check | Result |
|---|---|
| Backend `tsc --noEmit` | PASS |
| Backend `npm run build` | PASS (Phase 2) |
| Frontend `tsc -b` | PASS (Phase 2) |
| Frontend `npm run build` | PASS (Phase 2, 2m19s) |
| Prisma validate | PASS |

## 14. Remaining blockers (exact)
1. `src/features/people/api/people.service.ts` (1516 lines) — root core blocker.
2. `src/stores/attendance.store.ts` — depends on PeopleService + `auth.currentUser`.
3. `src/features/people/*` (work-schedule, daily-reports, attendance-notifications, PerformancePage, types).
4. `src/features/billing/*` (3, incl. invoice-share Firebase Storage).
5. `src/features/projects/*` (2), `companies/*` (2), `auth/otp|invitation|profile`, `users/api/users.service.ts`, `lib/seed-firestore.ts`, `admin/pages/SeedPage.tsx`.
6. `src/lib/firebase.ts` init.
7. Optional modules isolation.
8. Browser/Playwright E2E + runtime network proof.

## 15. Git status & changed files
No commit/push. `git diff --check` clean. This phase: **no code changes** (only this report). Cumulative working-tree changes from Phases 1–2 remain (backend Projects + Users modules, platform build fixes, audit/notifications/users migrations, docs).

---

## Realistic plan to actually finish (multi-session)
1. **Backend**: add people/attendance/pricing/invites/billing-share endpoints (some exist: `/hr/*`, `/finance/*`).
2. **PeopleService**: re-implement against HR API in slices (employees → attendance → leave → schedules → reports), removing `auth.currentUser` in favor of `useAuthStore`.
3. **attendance.store**: swap PeopleService calls + auth check to NestJS.
4. **Billing/Projects/Companies/Auth**: migrate remaining services.
5. **Isolate optional modules** from build.
6. **Remove `firebase.ts`** + all imports.
7. **Drop deps** + rules/emulator + env.
8. **Browser E2E** + runtime network proof.

**Phase 3 is not complete and must not be reported as PASS.**