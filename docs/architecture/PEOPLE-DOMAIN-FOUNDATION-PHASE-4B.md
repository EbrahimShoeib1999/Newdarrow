# D-Arrow — People Domain Foundation (Phase 4B)

**Date:** 2026-12-02
**Branch:** `main` (ahead of `origin/main` by 1 commit `e1b5400`). **No commit / no push.**
**Verdict:** **PASS** for the backend domain foundation. Frontend `PeopleService` is still Firestore (out of Phase 4B scope); no zero-Firebase claim.

---

## 1. PeopleService methods inventory (analysis)
`PeopleService` (~1516 lines) mixes: AUTH (`auth.currentUser`), PEOPLE (employee CRUD + lookup by userId/email), ATTENDANCE (checkIn/checkOut/getAttendance + late policy + geo), SCHEDULE (work-schedule), REPORTS (daily-reports), PERFORMANCE (derived), LEGACY (Firestore `Timestamp`). Consumers: people pages, `attendance.store`, daily-reports, work-schedule, attendance-notifications, PerformancePage, people.types.

## 2. Consumer dependency matrix
| Consumer | Methods | Fields | Rules |
|---|---|---|---|
| attendance.store | getAttendance, checkIn, checkOut, getWorkLocations | attendanceCheckMode, shiftStatus, attendanceLocationIds, allowRemoteTimer, workType | geo/readiness, late policy, duplicate |
| people pages | employee CRUD | Employee.* | manager, branch |
| daily-reports | daily report CRUD | employeeId, date | tenant |
| work-schedule | schedule CRUD | employeeId, branch | timezone |
| PerformancePage | reviews | employeeId, rating | derived |

## 3. Employee fields analysis & domain decisions
| Field | Meaning | Domain | Design |
|---|---|---|---|
| `attendanceCheckMode` | geofence vs flexible check-in | Employee attendance config | enum `AttendanceCheckMode {GEOFENCE,FLEXIBLE}`, default FLEXIBLE, on Employee |
| `allowRemoteTimer` | may run timer off-site | Employee attendance config | Boolean default false, on Employee |
| `workType` | remote/field/hire marker | Employee property | String?, on Employee |
| `attendanceLocationIds` | allowed geofence pins | Employee↔WorkLocation | many-to-many `EmployeeWorkLocation` (not a JSON array) |
| `shiftStatus` | on-break runtime state | Daily attendance runtime | String? on Attendance (NOT Employee) |
| `workMode` | office/remote/field | Employee property | already `WorkMode?` on Employee |

**Key decision:** `shiftStatus` is daily runtime → Attendance; `attendanceCheckMode`/`allowRemoteTimer`/`workType` are per-employee config → Employee; `attendanceLocationIds` is a relation → `EmployeeWorkLocation` join (referential integrity, no duplicated JSON).

## 4. Prisma changes (additive)
- Enum `AttendanceCheckMode`.
- `Employee`: + `attendanceCheckMode`, `allowRemoteTimer`, `workType`, + `workLocations EmployeeWorkLocation[]`.
- `Attendance`: + `shiftStatus`, `attendanceTimezone`, `userId`, geo trail (checkIn/Out lat/lng/locationId/name/distance).
- New `WorkLocation` (geofence pin) + `EmployeeWorkLocation` (join, unique employee+location).
- `Company` back-relations.
- Migration `20261202160000_people_domain_foundation` applied via safe `db execute` + `resolve --applied` + `generate` (no reset/baseline/squash). `prisma validate` PASS.

## 5. Attendance APIs (reused + parity)
Reused `/hr/attendance` (GET list resolves caller employee, POST create/check-in, PUT update/check-out). Parity added: `userId` stamped from authenticated caller (never client), invalid checkout (before check-in) rejected 400, checkout clears `shiftStatus`. Late policy unchanged (branch > company > default via `AttendanceLatePoliciesService`). Tenant isolation: controller forces `companyId = user.companyId`; cross-tenant employee → 404.

## 6. People APIs (reused)
`/hr/employees` (GET list/detail with salary redaction for non-managers, POST/PUT/DELETE), manager/directReports relations, branch/workMode/workLocationId. No duplicate endpoints created.

## 7. Security rules (proven)
- companyId/actorId server-derived (controller override + JWT).
- cross-tenant attendance → 404 (e2e).
- duplicate check-in same date → 400 (e2e).
- invalid checkout → 400 (e2e).
- non-manager salary redaction (existing).

## 8. Tests (real)
| Suite | Result |
|---|---|
| attendance-domain.e2e (new) | **4/4** (check-in stamps userId, duplicate 400, invalid checkout 400, cross-tenant 404) |
| hr.e2e | 42/42 |
| hr-gaps.e2e | 10/10 |
| Backend `tsc --noEmit` | PASS |
| Backend `npm run build` | PASS |
| Prisma validate/generate | PASS |
| Swagger | PASS (139 paths, 226 ops, 76 schemas) |

## 9. Migration risks
Additive only; defaults preserve existing rows (FLEXIBLE/false/null). No historical migration touched. Migration debt (old ordering/db-push/shadow) unchanged and documented elsewhere.

## 10. Remaining Firebase dependencies
Frontend `PeopleService` + people/* + attendance.store (data path) + billing/projects/companies/auth/users/seed still Firestore. Phase 4B does not remove them.

## 11. Next migration sequence
1. Add `/hr/work-locations` CRUD + employee work-config endpoints.
2. Create frontend `people.api` / `attendance.api` / `schedule.api` / `reports.api` (NestJS clients).
3. Migrate `attendance.store` data path to `attendance.api` (readiness redesigned against real fields).
4. Migrate people pages, daily-reports, work-schedule, performance one consumer at a time.
5. Delete `PeopleService` after zero Core consumers.

## 12. Git status & changed files
No commit/push. `git diff --check` clean. This phase:
- `backend/prisma/schema.prisma` (domain model).
- `backend/prisma/migrations/20261202160000_people_domain_foundation/` (new).
- `backend/src/hr/attendance.service.ts` (parity).
- `backend/test/attendance-domain.e2e-spec.ts` (new).
- `docs/architecture/PEOPLE-DOMAIN-FOUNDATION-PHASE-4B.md` (this file).
Cumulative Phases 1–4A changes remain in working tree.