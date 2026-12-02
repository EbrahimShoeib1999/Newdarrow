# Attendance Backend Completion — Phase 4C.1 (PASS)

> **Status: PASS (backend).** Server-side geo validation, hardened check-in/out,
> and the Current Attendance API are implemented and verified. The Frontend store
> was **not** migrated (out of scope) and Firebase is **not** removed from
> Attendance. No commit/push inside the task (commit/push performed at the user's
> explicit request afterwards).

## 1. Geo business rules (ported from legacy client)

Source of truth: `src/features/people/utils/geo.ts` + `attendance-geo-check.ts`.

- **Haversine** distance (`haversineMeters`), match when `distance <= radiusMeters`,
  nearest used for messaging.
- **Remote authorization** = `workType ∈ {remote,field}` OR `allowRemoteTimer` OR
  `workMode ∈ {remote,field}` (case-insensitive).
- **Mode** = `attendanceCheckMode` (DB enum UPPERCASE: `FLEXIBLE`/`GEOFENCE`),
  normalized to lowercase; default fallback `flexible` when remote, else `geofence`.
- **Assigned locations** = active, non-deleted `EmployeeWorkLocation` of the
  employee (company-scoped). Fallback chain: `workLocationId` → single active
  company location (only when no raw assignments and not remote).
- **Flexible / remote-without-fence** → allowed anywhere; best-effort trail from
  supplied coords.
- **No assigned** → `not_assigned` (or `location_inactive` when raw assignment
  references exist but resolve to nothing).
- **Geofence disabled** (`geofenceEnabled===false` or all assigned fences disabled)
  → allowed at first location, distance 0.
- **GPS mandatory** (`requireGps`/`mandatoryGps`) and no/invalid coords →
  `permission_denied`.
- **Outside radius** → `outside` with nearest distance/radius/locationName.

## 2. Server-side validation

`backend/src/hr/attendance-geo.util.ts` (pure, no I/O): `haversineMeters`,
`isValidCoords`, `findMatchingWorkLocation`, `nearestWorkLocation`,
`isRemoteAuthorized`, `resolveCheckInBlockReason`, `evaluateGeo`.

The backend — never the client — decides allow/deny, matched location, nearest, and
remote eligibility. The client only sends raw `lat`/`lng`/`accuracyMeters`; there is
no `isWithinRange`/`isRemote`/`isAuthorized` input. Cross-company locations are never
loaded (company-scoped queries) and never named in errors.

## 3. Attendance transaction safety

`AttendanceService.checkIn` runs in `prisma.$transaction` with a per-employee
`pg_advisory_xact_lock(hashtext(employeeId))`, then re-checks for an open session
(`checkOut: null`). Two concurrent check-ins → exactly one 201, one 400 (verified).
`date` = server local midnight; `checkIn` = server `now` (source of truth). Late
minutes computed server-side via `AttendanceLatePoliciesService` (branch > company >
default).

## 4. Current endpoint contract

`GET /hr/attendance/current` (permission `people.view`, **no** client employeeId/companyId):

```
{
  employee: { id, userId, companyId, branchId, employmentStatus } | null,
  config: { attendanceCheckMode, allowRemoteTimer, workType, workMode } | null,
  assignedWorkLocations: [{ id, name, isActive }],
  openSession: { id, date, checkIn, checkOut, shiftStatus, lateMinutes } | null,
  state: "checked_in" | "on_break" | "off_duty",
  serverTime: ISO
}
```

Employee is resolved from the JWT user. No employee → safe `employee: null`,
`state: "off_duty"`. The frontend no longer needs to derive current state from full
history.

## 5. Geo trail persistence

Check-in writes `checkInLat/Lng`, `checkInLocationId/Name`, `checkInDistanceMeters`,
and legacy `location`. Check-out writes `checkOutLat/Lng` (shape-validated only).
No client-supplied validation verdict is stored. No schema change was required
(columns already existed) — **no migration added**.

## 6. RBAC & tenant isolation

- `companyId`/`actorId` from JWT; `employeeId` resolved server-side.
- Self check-in/out/break with `people.view`; correcting another employee requires
  `people.correct_attendance` (enforced in service; `PUT :id` guard unchanged).
- Cross-company employee/location → 404 (no existence leak). Branch context via
  employee.branchId for policy resolution.
- Audit: `ATTENDANCE_CHECK_IN`, `ATTENDANCE_CHECK_OUT`, `ATTENDANCE_BREAK`.

## 7. E2E results

- `attendance-geo.e2e-spec.ts` — **12/12 PASS** (inside, outside, missing geo,
  invalid coords, remote allowed, unassigned, inactive, cross-company 404, valid
  check-in + duplicate, concurrent, check-out totalHours, checkout-without-session).
- `attendance-current.e2e-spec.ts` — **6/6 PASS** (off_duty, self-resolution+config,
  checked_in, on_break, off_duty after checkout, no cross-company leak).
- Regression (individually, to avoid in-band connection exhaustion):
  attendance-domain + work-locations + hr-gaps + hr + attendance-geo + attendance-current
  = **83/83 PASS**; security **7/7**; finance-payments **11/11**; projects **8/8**;
  users **6/6**; auth-profile **PASS**; unit **203/203**.
- `one-account-one-company` — **1 pre-existing failure** (`/auth/me` test bug,
  documented earlier), not caused by this change.
- Running many suites together exhausts PostgreSQL connections
  (`remaining connection slots are reserved…`) — environmental, documented, not a PASS.

## 8. Build & Swagger

`prisma validate` PASS, `tsc --noEmit` PASS, `npm run build` PASS,
`swagger:check` PASS (paths 144→**148**, operations 236→**240**, schemas 79→**82**).

## 9. Remaining frontend work

`attendance.store.ts` and attendance UI still use Firestore. Next phase: add
`attendance.api`/`work-locations.api`/`employee-work-config.api`, migrate the store to
these endpoints (current/check-in/check-out/break/history), then migrate UI consumers
and run the mandatory Browser E2E.

## 10. Git status

Working tree uncommitted during the task; commit/push done at the user's explicit
request after completion. New: `attendance-geo.util.ts`, `attendance-geo.e2e-spec.ts`,
`attendance-current.e2e-spec.ts`, this report. Modified: `attendance.service.ts`,
`attendance.controller.ts`, `security.spec.ts` (constructor arg), Phase 4C doc.