# Attendance Frontend Cutover — Phase 4C (PARTIAL)

> **Status: PARTIAL.** Backend is complete through **Phase 4C.1** (server-side geo
> validation, hardened check-in/out, Current Attendance API) — see
> `ATTENDANCE-BACKEND-COMPLETION-PHASE-4C1.md`. The Attendance store/UI cutover and
> the mandatory Browser E2E are **not** done yet — see §14. No commit, no push
> (commit/push performed at the user's explicit request after the task).

## 1. Backend APIs added / reused

Added (new files, registered in `HrModule`):

- `backend/src/hr/work-locations.service.ts`
- `backend/src/hr/work-locations.controller.ts` — `@Controller("hr")`, `@RequireModule("hr_core")`,
  guarded by `JwtAuthGuard, EntitlementGuard, PermissionsGuard`.

Reused:

- `AttendanceController` (`hr/attendance`) — unchanged this session.
- `AuditModule` / `AuditService.record(companyId, actorUserId, dto)` for audit trail.
- `PrismaService`, `EntitlementsModule`, `RequirePermission`, `CurrentUser`.

`actorId` is taken from the JWT (`user.id`); `companyId` from `user.companyId`. The
frontend never supplies either.

## 2. Work Locations domain

Endpoints (all tenant-scoped by `companyId` from auth context):

| Method | Path | Permission |
| --- | --- | --- |
| GET | `/hr/work-locations` (search, isActive, limit, offset) | `people.view` |
| GET | `/hr/work-locations/:id` | `people.view` |
| POST | `/hr/work-locations` | `people.manage_employees` |
| PUT | `/hr/work-locations/:id` | `people.manage_employees` |
| DELETE | `/hr/work-locations/:id` (soft delete) | `people.manage_employees` |
| GET | `/hr/work-locations/:id/employees` | `people.view` |
| POST | `/hr/work-locations/:id/employees/:employeeId` | `people.manage_employees` |
| DELETE | `/hr/work-locations/:id/employees/:employeeId` | `people.manage_employees` |

Rules enforced: `radiusMeters` must be positive; `loadOwned` scopes every read/write
to the caller's company (cross-company → 404); delete is soft (`deletedAt` + `isActive=false`),
`EmployeeWorkLocation` rows cascade via FK; assignment validates both the location and
the employee belong to the caller's company.

## 3. Employee Work Configuration domain

| Method | Path | Permission |
| --- | --- | --- |
| GET | `/hr/employees/:employeeId/work-config` | `people.view` |
| PUT | `/hr/employees/:employeeId/work-config` | `people.manage_employees` |

Body: `attendanceCheckMode` (`AttendanceCheckMode` enum), `allowRemoteTimer`, `workType`,
`workLocationIds[]`. Every referenced location is validated against the caller's company
(cross-company → 404). `workLocationIds` replace the employee's assignments in a
transaction. `shiftStatus` is **not** part of config — it stays runtime state on
`Attendance` per the approved Phase 4B design.

## 4. Attendance API contract

Unchanged this session. Existing endpoints (`hr/attendance`): create (check-in), list
(history, `employeeId` filter, `people.view_all_attendance` gate), get by id, update
(check-out with invalid-checkout guard). Geo trail columns exist on the model but the
server does not yet validate geo — the frontend still captures/validates geo client-side.

## 5. Store migration

**Not done.** `src/stores/attendance.store.ts` still uses Firestore (`db`, `getDocs`,
`PeopleService.checkIn/checkOut/getAttendance/getWorkLocations`). No abstraction was added.

## 6. UI consumers migrated

**None this session.**

## 7. Security implementation

- `companyId`/`actorId` derived server-side from JWT; never trusted from the body.
- Tenant isolation: cross-company location/config access → 404 (verified in E2E).
- RBAC: `people.view` for reads, `people.manage_employees` for writes (verified: EMPLOYEE
  role gets 403 on create).
- Invalid assignment: assigning an employee to another company's location → 404 (verified).
- Audit: create/update/remove/assign/unassign/config-update recorded via `AuditService`.

## 8. E2E results

- `backend/test/work-locations.e2e-spec.ts` — **9/9 PASS** (create/list/get/update,
  radius validation, assign/list/unassign, work-config read/update, RBAC 403,
  cross-company 404, cross-company assignment 404, cross-company config 404, soft delete).
- `backend/test/hr-gaps.e2e-spec.ts` (regression) — **10/10 PASS**.
- Backend `tsc --noEmit` PASS, `npm run build` PASS, `prisma validate` PASS.
- Swagger check PASS — paths 135→**144**, operations 221→**236**, schemas 74→**79**.

## 9. Browser results

**Not run.** No Playwright/Browser E2E was executed this session.

## 10. Firebase imports before / after

Attendance-migrated paths: **unchanged** (store/UI not migrated). `src/lib/firebase.ts`
retained. No before/after delta to report for the attendance path yet.

## 11. Remaining Firebase consumers

`src/stores/attendance.store.ts`, `src/features/people/api/people.service.ts` (1516 lines),
and all attendance UI consumers still use Firebase.

## 12. Remaining Work Schedule dependencies

Not analyzed this session (blocked behind the attendance store migration).

## 13. Git status and changed files

New this session:

- `backend/src/hr/work-locations.service.ts`
- `backend/src/hr/work-locations.controller.ts`
- `backend/test/work-locations.e2e-spec.ts`
- `docs/architecture/ATTENDANCE-FRONTEND-CUTOVER-PHASE-4C.md`

Modified this session:

- `backend/src/hr/hr.module.ts` (register `WorkLocationsController`/`Service`, import `AuditModule`).

Working tree left uncommitted (45 entries total, including prior-phase work). No commit, no push.

## 14. Remaining work (to reach Phase 4C PASS)

1. Server-side geo validation port (`haversineMeters`, `findMatchingWorkLocation`,
   `nearestWorkLocation`, remote-authorization + check-in-block rules) into the backend,
   with server-derived timestamps and geo trail persistence.
2. Attendance `status`/`current` endpoint returning the caller's employee + config +
   today's open session (replacing the Firestore employee lookup in the store).
3. Frontend clients: `attendance.api`, `work-locations.api`, `employee-work-config.api`.
4. Migrate `attendance.store` off Firestore (`onSnapshot`/`getDocs` → Query invalidation).
5. Migrate all attendance UI consumers.
6. Mandatory Browser E2E (Playwright) with screenshots, console/network logs, and a
   zero-Firebase-network assertion for attendance workflows.