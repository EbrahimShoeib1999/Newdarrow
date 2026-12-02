# D-Arrow — Core People Migration Phase 4 (Status: PARTIAL)

**Date:** 2026-12-02
**Branch:** `main` (ahead of `origin/main` by 1 commit `e1b5400`). **No commit / no push.**
**Verdict:** **PARTIAL — not PASS.** One concrete root-cause step done (Firebase Auth removed from Attendance core). `PeopleService` is still a Firestore dependency for Core, so Phase 4 acceptance is **not** met. No browser E2E run; no zero-Firebase claim.

---

## 1. PeopleService dependency graph
```
PeopleService (1516 lines, Firestore + Firebase Auth)
 ├── people pages (list/detail/create/update/archive)
 ├── attendance.store (check-in/out, sync, timer)
 ├── daily-reports.service
 ├── work-schedule.service
 ├── attendance-notifications.service
 ├── PerformancePage
 └── people.types (Timestamp)
```
Consumers all Core; none Optional.

## 2. Methods inventory (classification)
- AUTH: `auth.currentUser` reads (people.service, work-schedule, attendance.store).
- PEOPLE: employee CRUD, lookup by userId/email.
- ATTENDANCE: checkIn/checkOut/getAttendance, late policy, geo.
- SCHEDULE: work-schedule, working hours.
- REPORTS: daily-reports.
- PERFORMANCE: PerformancePage (derived).
- LEGACY: Firestore `Timestamp` types, seed.

## 3. Consumers inventory (before → after this phase)
| Consumer | Firebase Auth | Firestore | Status |
|---|---|---|---|
| `attendance.store` | **removed** (→ `useAuthStore`) | still (employee query) | Auth cutover done |
| `people.service` | still | still | Pending |
| `work-schedule.service` | still | still | Pending |
| `daily-reports.service` | — | still | Pending |
| `attendance-notifications.service` | — | still | Pending |
| `PerformancePage` | — | still | Pending |
| `people.types` | — | Timestamp | Pending |

## 4. Auth dependencies
Replaced `auth.currentUser?.uid` with `useAuthStore.getState().user?.id` in `attendance.store.ts` (2 sites) and dropped the `auth` import. Attendance core no longer reads Firebase Auth.

## 5. Backend APIs reused
`/hr/employees` (GET list/detail, POST/PUT/DELETE), `/hr/attendance` (GET resolves caller employee, POST check-in, PUT check-out), `/hr/leave-*`, `/hr/attendance-late-policies`. Tenant-scoped, RBAC (`people.*`), server-derived companyId/actorId.

## 6. Backend APIs added
None this phase (HR API already complete for employees + attendance).

## 7. People migration
Pending — blocked on Firestore-specific employee fields (see §16).

## 8. Attendance migration
Auth cutover done. Data path (Firestore employee query + PeopleService calls) still Pending — the store's readiness logic reads Firestore-only fields (`attendanceCheckMode`, `shiftStatus`, `attendanceLocationIds`, `allowRemoteTimer`, `workType`) that **do not exist** on the Prisma `Employee` model (which has `workMode`, `employmentStatus`, `requireGps`, `mandatoryGps`, `workLocationId`). A correct migration must map/replace this readiness logic, not just swap the transport.

## 9. Work Schedule / 10. Daily Reports / 11. Performance
Pending — same root blocker.

## 12. Tests
- Frontend `tsc -b`: PASS (after change).
- Backend `tsc --noEmit`: PASS.
- No new E2E added this phase (attendance data path unchanged).

## 13. Browser E2E
Not executed.

## 14. Firebase references before/after
| Metric | Before | After |
|---|---|---|
| Runtime Firebase imports | 82 | 82 (`db` still imported by attendance.store) |
| Firebase Auth consumers in Attendance core | 1 (attendance.store) | **0** |
| PeopleService Core consumers migrated | 0 | 0 |

## 15. Remaining consumers
`people.service`, `work-schedule.service`, `daily-reports.service`, `attendance-notifications.service`, `PerformancePage`, `people.types`, `attendance.store` (Firestore data path), plus billing/projects/companies/auth/users/seed (outside People scope).

## 16. Remaining blockers
1. **Firestore-specific employee fields** (`attendanceCheckMode`, `shiftStatus`, `attendanceLocationIds`, `allowRemoteTimer`, `workType`) absent from Prisma `Employee` → readiness/geo logic must be redesigned against the HR API, not transport-swapped.
2. `PeopleService` 1516 lines must be decomposed into `people.api` / `attendance.api` / `schedule.api` / `reports.api` domain clients, migrating consumers one at a time.
3. `src/lib/firebase.ts` init remains (other consumers).
4. Browser/Playwright E2E not performed.

## 17. Git status & changed files
No commit/push. `git diff --check` clean. This phase changed:
- `src/stores/attendance.store.ts` (Firebase Auth → NestJS auth store).
- `docs/architecture/CORE-PEOPLE-MIGRATION-PHASE-4.md` (this file).
Cumulative Phases 1–3 changes remain in working tree.

---

## Realistic next steps
1. Add/confirm HR endpoints for work-locations + employee readiness fields (or map existing fields).
2. Create `people.api.ts`, `attendance.api.ts`, `schedule.api.ts`, `reports.api.ts` (NestJS clients).
3. Migrate `attendance.store` data path to `attendance.api` (redesign readiness against real fields).
4. Migrate people pages, daily-reports, work-schedule, performance one consumer at a time.
5. Delete `PeopleService` only after zero Core consumers.
6. Browser E2E for migrated workflows.

**Phase 4 is PARTIAL and must not be reported as PASS.**