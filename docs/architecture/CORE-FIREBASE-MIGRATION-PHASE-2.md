# D-Arrow — Core Firebase Migration Phase 2

**Date:** 2026-12-02
**Branch:** `main` (ahead of `origin/main` by 1 commit `e1b5400`). **No commit / no push.**
**Status:** Backend users API added + 3 more core frontend services migrated. Full zero-Firebase is still multi-phase; remaining work is marked BLOCKED/Pending with exact files.

---

## 1. Inventory before & after
| | Before (Phase 1) | After (Phase 2) |
|---|---|---|
| Runtime Firebase imports (`from "firebase/..." | "@/lib/firebase"`) | 89 | **82** |
| Core services migrated | audit | audit, **notifications, document-approval, use-users** |
| Backend users API | none | **GET/POST/PATCH/DELETE `/users`** |

Removed imports this phase: `notifications/api/notifications.service.ts`, `notifications/api/document-approval-notifications.ts`, `users/hooks/use-users.ts` (7 import lines).

## 2. APIs added / reused
- **Added (backend `users` module):** `GET /users`, `GET /users/:id`, `PATCH /users/:id/role`, `PATCH /users/:id/status`, `DELETE /users/:id`. Tenant-scoped (companyId from JWT), RBAC (`company.view` read / `company.manage` write), audit on role/status/remove, Prisma persistence. Role validated against `RoleSlug`, status against `MembershipStatus`.
- **Reused:** `/crm/notifications` (feed, unread-count, create, mark-all-read, :id/read, delete), `/platform/audit`, `/auth/*`, `/projects/*`.

## 3. Firebase services migrated this phase
- **Notifications** (`notifications.service.ts`): Firestore → `/crm/notifications`. `link`↔`entityId` round-trip preserved; `subscribeToNotifications` (was `onSnapshot`) → polling shim returning unsubscribe (no Firebase; WebSocket is a future option).
- **Document approvals** (`document-approval-notifications.ts`): Firestore `users` query → `GET /users` + `canApproveDocuments` filter.
- **Users roster** (`use-users.ts`): Firestore `users` query → `GET /users`.

## 4. Files deleted
- None (no Firebase file removed yet — `src/lib/firebase.ts` still has consumers).

## 5. Files remaining (why)
Core still on Firestore: `people/*` (7), `billing/*` (3), `projects/*` (2), `companies/*` (2), `auth/otp.service.ts` + `invitation-onboarding.ts` + `profile-page.tsx`, `users/api/users.service.ts` (complex: portal access / custom permissions / unassigned / assign need endpoints), `stores/attendance.store.ts`, `lib/seed-firestore.ts` + `admin/pages/SeedPage.tsx`. Optional modules (chat/school/real-estate/agency/custom-modules/automation/accounting/facilities/meetings/assistant) — out of scope.

## 6. Optional modules
Not touched (out of scope). They still import Firebase; they must be isolated/removed from the build before Firebase deps can be dropped.

## 7. Storage migration
Not done this phase (billing invoice-share still Firebase Storage).

## 8. Auth migration
Login/refresh/logout/me already NestJS. OTP/invitation-onboarding/profile-reauth still Firebase → Pending.

## 9. Notifications / realtime
REST + polling shim (no `onSnapshot`). No WebSocket added (not required yet).

## 10. Tests (real numbers)
- Backend unit: 203/203 (unchanged).
- Backend E2E: **users 6/6**, projects 8/8, finance 7/7 (regression).
- Frontend: typecheck PASS, build PASS (2m19s).

## 11. Browser E2E
**Not run** — BLOCKED (no Playwright session executed). No browser claim made.

## 12. Build / typecheck
| Check | Result |
|---|---|
| Backend `tsc --noEmit` | PASS |
| Backend `npm run build` | PASS |
| Frontend `tsc -b` | PASS |
| Frontend `npm run build` | PASS (2m19s) |
| Prisma validate | PASS (unchanged schema) |
| Swagger | PASS (unchanged; new `/users` routes auto-documented) |

## 13. Static scan
82 runtime Firebase imports remain (down from 89). `src/lib/firebase.ts` still `initializeApp`. `vendor-firebase` bundle still emitted.

## 14. Runtime network proof
Not captured (no browser session).

## 15. Bundle analysis
`vendor-firebase-*.js` (~404 kB) still emitted because core + optional modules still import Firebase.

## 16. Remaining blockers (exact files)
1. `src/lib/firebase.ts` — init; remove only after all consumers migrated.
2. Core Firestore consumers: `people/*` (7 files), `billing/*` (3), `projects/*` (2), `companies/*` (2), `auth/otp.service.ts`, `auth/invitation-onboarding.ts`, `auth/pages/profile-page.tsx`, `users/api/users.service.ts`, `stores/attendance.store.ts`, `lib/seed-firestore.ts`, `admin/pages/SeedPage.tsx`.
3. Backend endpoints still needed: users portal-access / custom-permissions / unassigned-list / assign; pricing; invites; billing share (StorageService); people/attendance endpoints.
4. Optional modules isolation.
5. Browser/Playwright E2E not performed.

## 17. Git status & changed files
No commit/push. `git diff --check` clean. This phase changed:
- Backend: `src/users/` (new module), `src/app.module.ts` (register UsersModule), `test/users.e2e-spec.ts` (new).
- Frontend: `src/features/notifications/api/notifications.service.ts`, `src/features/notifications/api/document-approval-notifications.ts`, `src/features/users/hooks/use-users.ts`.
- Docs: this file + `FRONTEND-ZERO-FIREBASE-MIGRATION.md`.
- Previous phases' changes (backend Projects, platform build fixes, audit migration) remain in working tree.

---

## Next phases (to reach zero Firebase)
1. Backend: users portal/custom/unassigned endpoints; pricing; invites; billing share; people/attendance.
2. Frontend: migrate people, billing, projects, companies, auth otp, users.service, attendance.store.
3. Storage: invoice-share → StorageService.
4. Isolate/remove optional modules from build.
5. Remove `src/lib/firebase.ts` + all imports.
6. Remove `firebase`/`firebase-admin`/`@firebase/rules-unit-testing` deps; delete rules/emulator; strip `VITE_FIREBASE_*`.
7. Browser E2E + runtime network proof.