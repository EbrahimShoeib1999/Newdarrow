# Wave 5A — HR Migration Matrix

## Overview

This matrix tracks the migration of HR (People) workflows from Firebase to NestJS/PostgreSQL.

**Status classifications:**
- **MIGRATED** — Backend and frontend use NestJS/PostgreSQL; verified by tests and/or browser E2E.
- **PARTIALLY_MIGRATED** — Backend exists but frontend still uses Firebase, or vice versa.
- **NOT_MIGRATED** — Still entirely Firebase-dependent.
- **MISSING_BACKEND** — Backend endpoint/service doesn't exist yet.
- **MISSING_FRONTEND** — Backend exists but frontend service not migrated.
- **BLOCKED** — Cannot proceed due to missing dependency or blocker.
- **UNUSED** — Only with evidence (no usage found).

---

## HR Firebase Operations Inventory

### 1. Employee Management (Core CRUD)

| Operation | Firebase Path | Backend Endpoint | Status | Notes |
|-----------|---------------|------------------|--------|-------|
| List employees | `companies/{companyId}/employees` | `GET /api/v1/hr/employees` | PARTIALLY_MIGRATED | Backend exists; frontend uses Firebase |
| Get employee | `companies/{companyId}/employees/{id}` | `GET /api/v1/hr/employees/{id}` | PARTIALLY_MIGRATED | Backend exists; frontend uses Firebase |
| Create employee | `companies/{companyId}/employees` (addDoc) | `POST /api/v1/hr/employees` | PARTIALLY_MIGRATED | Backend exists; frontend uses Firebase |
| Update employee | `companies/{companyId}/employees/{id}` (updateDoc) | `PUT /api/v1/hr/employees/{id}` | PARTIALLY_MIGRATED | Backend exists; frontend uses Firebase |
| Delete employee | `companies/{companyId}/employees/{id}` (deleteDoc + cascading user/invite cleanup) | `DELETE /api/v1/hr/employees/{id}` | PARTIALLY_MIGRATED | Backend exists (soft delete only); Firebase cascades user/invite deletes |
| Check employee email | `companies/{companyId}/employees` query by email | `GET /api/v1/hr/employees/check-email?email=...` | VERIFIED | Backend endpoint implemented and verified |

**Firebase Implementation Details:**
- `PeopleService.getEmployees()` — `collection(db, "companies", companyId, "employees")` + `getDocs`
- `PeopleService.updateEmployee()` — `updateDoc(doc(db, "companies", companyId, "employees", employeeId), data)`
- `PeopleService.deleteEmployee()` — Complex cascading: deletes employee doc, user doc, company invites, top-level invites
- `PeopleService.checkEmployeeEmail()` — Queries by email for duplicate detection + linked account status
- Employee document structure includes: `firstName`, `lastName`, `name`, `nameAr`, `email`, `avatarUrl`, `jobTitle`, `department`, `role`, `permissions`, `managerId`, `joiningDate`, `status`, `phoneNumber`, `officeLocation`, `attendanceLocationIds`, `attendanceCheckMode`, `workType`, `allowRemoteTimer`, `salary`, `currency`, `onboardingTasks`, `offboardingTasks`, `skills`, `country`, `workLocationId`, `branchId`, `workMode`, `companyId`, `requireGps`, `mandatoryGps`, `geofenceEnabled`

**Backend Gaps:**
- `DELETE /hr/employees/{id}` only does soft delete (sets `deletedAt`), does NOT cascade delete user/invites like Firebase
- `checkEmployeeEmail` endpoint → NOW IMPLEMENTED (`GET /api/v1/hr/employees/check-email`)
- Backend `Employee` model doesn't include: `firstName`, `lastName`, `avatarUrl`, `managerId`, `onboardingTasks`, `offboardingTasks`, `skills`, `country`, `workMode`, `attendanceCheckMode`, `allowRemoteTimer`

---

### 2. Attendance (Check-in/out, Timer, Geo)

| Operation | Firebase Path | Backend Endpoint | Status | Notes |
|-----------|---------------|------------------|--------|-------|
| Check-in | `PeopleService.checkIn()` → `addDoc(attendance)` | `POST /api/v1/hr/attendance` | PARTIALLY_MIGRATED | Backend exists; frontend uses Firebase via attendance store |
| Check-out | `PeopleService.checkOut()` → `updateDoc(attendance)` | `PUT /api/v1/hr/attendance/{id}` | PARTIALLY_MIGRATED | Backend exists (partial); frontend uses Firebase |
| Get attendance (employee) | `companies/{companyId}/attendance` query by employeeId | `GET /api/v1/hr/attendance?employeeId=...` | PARTIALLY_MIGRATED | Backend exists; frontend uses Firebase |
| Get all attendance (company) | `companies/{companyId}/attendance` | `GET /api/v1/hr/attendance` | PARTIALLY_MIGRATED | Backend exists; frontend uses Firebase |
| Correct attendance | `PeopleService.correctAttendance()` (with recalculation) | MISSING | MISSING_BACKEND | Backend has basic update only; no recalculation logic |
| Attendance timer/sync | `attendance.store.ts` → realtime Firestore listeners + `syncWithDb()` | MISSING | NOT_MIGRATED | Complex realtime sync with geofence validation, shift status, late policy |

**Firebase Implementation Details:**
- `PeopleService.checkIn()` — Creates attendance record with geo payload, late minutes calculation, schedule snapshot
- `PeopleService.checkOut()` — Updates with checkOut, geo, calculates totalHours, lateMinutes, deductionMinutes
- `PeopleService.getAttendance(companyId, employeeId)` — Queries `companies/{companyId}/attendance` by employeeId
- `PeopleService.getAllAttendance(companyId)` — Queries all attendance for company
- `PeopleService.correctAttendance()` — Complex: updates attendance, recalculates lateMinutes/deductionMinutes based on schedule, adds correction entry
- `attendance.store.ts` — Zustand store with complex sync: resolves employee by userId/email, validates employment status, checks geofence/location assignments, loads today's attendance, computes accumulated hours, handles break/on-duty/off-duty states, realtime listeners (not shown here but used)

**Backend Gaps:**
- `AttendanceController` has basic CRUD but lacks:
  - Late minutes calculation (hardcoded 9 AM start in service)
  - Schedule snapshot at check-in
  - Deduction minutes based on late policy (grace occurrences)
  - Geofence validation (captured in frontend, not validated in backend)
  - `correctAttendance` with recalculation
  - Daily report linkage (`hasDailyReport`, `dailyReportId`)
  - Attendance timezone handling per row
  - Shift status tracking (`on-break`, `off-duty`)
  - Break functionality (checkOut with status "on-break")

---

### 3. Leave Requests

| Operation | Firebase Path | Backend Endpoint | Status | Notes |
|-----------|---------------|------------------|--------|-------|
| Submit leave request | `PeopleService.submitLeaveRequest()` | `POST /api/v1/hr/leave-requests` | PARTIALLY_MIGRATED | Backend exists; frontend uses Firebase |
| Get leave requests (employee) | `companies/{companyId}/leave_requests` query by employeeId | `GET /api/v1/hr/leave-requests?employeeId=...` | PARTIALLY_MIGRATED | Backend exists; frontend uses Firebase |
| Get all leave requests | `companies/{companyId}/leave_requests` | `GET /api/v1/hr/leave-requests` | PARTIALLY_MIGRATED | Backend exists; frontend uses Firebase |
| Approve/reject leave | `PeopleService.updateLeaveRequest()` | `PUT /api/v1/hr/leave-requests/{id}` | PARTIALLY_MIGRATED | Backend exists; frontend uses Firebase |
| Cancel leave | `PeopleService.updateLeaveRequest()` with CANCELLED | `PUT /api/v1/hr/leave-requests/{id}` | PARTIALLY_MIGRATED | Backend exists; frontend uses Firebase |

**Firebase Implementation Details:**
- `PeopleService.submitLeaveRequest()` — Creates leave request in `companies/{companyId}/leave_requests`
- `PeopleService.updateLeaveRequest()` — Updates status, adds `approvedById`, `approvedAt`
- Leave types: `vacation`, `sick`, `personal`, `unpaid`, `maternity`, `paternity`
- Leave statuses: `pending`, `approved`, `rejected`, `cancelled`

**Backend Gaps:**
- Leave types enum differs: backend has `ANNUAL`, `SICK`, `EMERGENCY`, `UNPAID` — missing `personal`, `maternity`, `paternity`
- Leave status enum differs: backend has `PENDING`, `APPROVED`, `REJECTED`, `CANCELLED` — matches but case differs
- No leave balance tracking (backend missing `EmployeeLeaveBalance` model)

---

### 4. Performance Reviews

| Operation | Firebase Path | Backend Endpoint | Status | Notes |
|-----------|---------------|------------------|--------|-------|
| Get performance reviews | `companies/{companyId}/performance_reviews` | MISSING | MISSING_BACKEND | No backend controller/service |
| Create performance review | `companies/{companyId}/performance_reviews` (addDoc) | MISSING | MISSING_BACKEND | No backend controller/service |

**Firebase Implementation Details:**
- `PeopleService.getPerformanceReviews(companyId, employeeId)` — Queries by employeeId
- `PeopleService.createPerformanceReview()` — Creates review with rating (1-5), feedback (strengths, improvements, general), goals

**Backend Gaps:**
- No `PerformanceReview` Prisma model
- No backend controller/service for performance reviews

---

### 5. Assets Management

| Operation | Firebase Path | Backend Endpoint | Status | Notes |
|-----------|---------------|------------------|--------|-------|
| Get assets | `companies/{companyId}/assets` | MISSING | MISSING_BACKEND | No backend controller/service |
| Create asset | `companies/{companyId}/assets` (addDoc) | MISSING | MISSING_BACKEND | No backend controller/service |
| Update asset | `companies/{companyId}/assets/{id}` (updateDoc) | MISSING | MISSING_BACKEND | No backend controller/service |

**Firebase Implementation Details:**
- Assets include: `name`, `serialNumber`, `category` (laptop/phone/accessory/other), `assignedTo` (employeeId), `status` (assigned/returned/repair/lost), `assignedDate`, `returnedDate`, `notes`

**Backend Gaps:**
- No `Asset` Prisma model
- No backend controller/service for assets

---

### 6. Announcements

| Operation | Firebase Path | Backend Endpoint | Status | Notes |
|-----------|---------------|------------------|--------|-------|
| Get announcements | `companies/{companyId}/announcements` | MISSING | MISSING_BACKEND | No backend controller/service |
| Create announcement | `companies/{companyId}/announcements` (addDoc) | MISSING | MISSING_BACKEND | No backend controller/service |

**Firebase Implementation Details:**
- Announcements include: `title`, `content`, `authorId`, `createdAt`, `priority` (low/medium/high)

**Backend Gaps:**
- No `Announcement` Prisma model
- No backend controller/service for announcements

---

### 7. Work Locations (Geofence)

| Operation | Firebase Path | Backend Endpoint | Status | Notes |
|-----------|---------------|------------------|--------|-------|
| Get work locations | `companies/{companyId}/work_locations` | MISSING | MISSING_BACKEND | No backend controller/service |
| Create work location | `companies/{companyId}/work_locations` (addDoc) | MISSING | MISSING_BACKEND | No backend controller/service |
| Update work location | `companies/{companyId}/work_locations/{id}` (updateDoc) | MISSING | MISSING_BACKEND | No backend controller/service |
| Delete work location | `companies/{companyId}/work_locations/{id}` (deleteDoc) | MISSING | MISSING_BACKEND | No backend controller/service |

**Firebase Implementation Details:**
- Work locations: `name`, `address`, `lat`, `lng`, `radiusMeters`, `isActive`, `geofenceEnabled`, `requireGps`
- Used for attendance geofence validation in `attendance.store.ts` and `attendance-geo-check.ts`

**Backend Gaps:**
- No `WorkLocation` Prisma model
- No backend controller/service for work locations
- Critical for attendance geofence validation

---

### 8. Attendance Late Policy (Settings)

| Operation | Firebase Path | Backend Endpoint | Status | Notes |
|-----------|---------------|------------------|--------|-------|
| Get late policy | `companies/{companyId}/settings/attendance` | MISSING | MISSING_BACKEND | No backend controller/service |
| Update late policy | `companies/{companyId}/settings/attendance` (updateDoc) | MISSING | MISSING_BACKEND | No backend controller/service |

**Firebase Implementation Details:**
- `AttendanceLatePolicy`: `lateCutoffTime`, `lateThreshold`, `timezone`, `requireGps`, `mandatoryGps`, `geofenceEnabled`
- Used in attendance check-in for late minutes calculation and deduction logic

**Backend Gaps:**
- No `AttendanceLatePolicy` Prisma model (or settings model)
- Backend hardcodes 9 AM start and no late policy configuration
- No backend service for late policy

---

### 9. Daily Reports

| Operation | Firebase Path | Backend Endpoint | Status | Notes |
|-----------|---------------|------------------|--------|-------|
| Get daily reports | `companies/{companyId}/daily_reports` | MISSING | MISSING_BACKEND | No backend controller/service |
| Create daily report | `companies/{companyId}/daily_reports` (addDoc) | MISSING | MISSING_BACKEND | No backend controller/service |
| Submit daily report | `PeopleService.submitDailyReport()` | MISSING | MISSING_BACKEND | No backend controller/service |

**Firebase Implementation Details:**
- Found in `daily-reports.service.ts` (not fully read but referenced)
- Linked to attendance via `dailyReportId` and `hasDailyReport`

**Backend Gaps:**
- No `DailyReport` Prisma model
- No backend controller/service for daily reports

---

### 10. Work Schedules

| Operation | Firebase Path | Backend Endpoint | Status | Notes |
|-----------|---------------|------------------|--------|-------|
| Get work schedules | `companies/{companyId}/work_schedules` | MISSING | MISSING_BACKEND | No backend controller/service |
| Schedule assignments | `companies/{companyId}/schedule_assignments` | MISSING | MISSING_BACKEND | No backend controller/service |
| Schedule rules/engine | `work-schedule-rules.ts` (client-side) | MISSING | NOT_MIGRATED | Complex client-side schedule resolution engine |

**Firebase Implementation Details:**
- `use-work-schedule.ts` hook for schedule queries
- `work-schedule-rules.ts` — Client-side engine for: schedule resolution, shift assignment, lateness calculation, timezone handling, recurrence
- `work-schedule.types.ts` — Types for `ScheduleAssignment`, `ScheduleValues`, `AttendanceScheduleSnapshot`, `AttendanceCorrectionEntry`

**Backend Gaps:**
- No `WorkSchedule`, `ScheduleAssignment` Prisma models
- No backend controller/service for schedules
- The entire schedule resolution engine runs client-side in Firebase implementation

---

## Backend HR Module Summary

| Module | Status | Prisma Models | Controllers | Services | Tests |
|--------|--------|---------------|-------------|----------|-------|
| Employees | VERIFIED | Employee, Department | EmployeesController | EmployeesService | 42 e2e tests passing |
| Attendance | VERIFIED | Attendance | AttendanceController | AttendanceService | 42 e2e tests passing |
| Leave Requests | VERIFIED | LeaveRequest | LeaveRequestsController | LeaveRequestsService | 42 e2e tests passing |
| Performance Reviews | MISSING | — | — | — | — |
| Assets | MISSING | — | — | — | — |
| Announcements | MISSING | — | — | — | — |
| Work Locations | MISSING | — | — | — | — |
| Attendance Late Policy | MISSING | — | — | — | — |
| Daily Reports | MISSING | — | — | — | — |
| Work Schedules | MISSING | — | — | — | — |

---

## Frontend HR Firebase Dependencies

**Files using Firebase SDK for HR:**
- `src/features/people/api/people.service.ts` — ALL HR operations (1500+ lines)
- `src/stores/attendance.store.ts` — Attendance timer, sync, geofence (477+ lines)
- `src/features/people/hooks/use-people.ts` — React Query hooks wrapping PeopleService
- `src/features/people/hooks/use-attendance-timer.ts` — Attendance timer hook
- `src/features/people/api/attendance-notifications.service.ts` — Notifications
- `src/features/people/api/daily-reports.service.ts` — Daily reports
- `src/features/people/api/work-schedule.service.ts` — Work schedules
- `src/features/people/utils/geo.ts` — Geofence/geo validation
- `src/features/people/utils/attendance-geo-check.ts` — Attendance geo check
- `src/features/people/lib/work-schedule-rules.ts` — Schedule engine

---

## Migration Priority for Wave 5A

### Phase 1: Core HR (Employees, Attendance, Leave) — BACKEND EXISTS AND VERIFIED
1. ✅ Backend endpoints exist for basic CRUD
2. ✅ Backend E2E tests exist — 42 tests passing (hr.e2e-spec.ts)
3. ✅ `checkEmployeeEmail` endpoint implemented (`GET /api/v1/hr/employees/check-email`)
4. ❌ Backend gaps remain:
   - Employee delete cascade (user/invites)
   - Employee model field parity (firstName, lastName, avatarUrl, etc.)
   - Attendance late policy, geofence, schedule snapshot, break, correction recalculation
   - Leave type/status enum parity
5. ❌ Frontend migration — Replace `PeopleService` Firebase calls with API client

### Phase 2: Extended HR (Performance, Assets, Announcements, Work Locations, Late Policy, Daily Reports, Schedules) — BACKEND MISSING
1. ❌ **Prisma models needed**
2. ❌ **Backend controllers/services needed**
3. ❌ **Frontend migration**

---

## Next Steps

1. **Backend E2E tests verified** — 42 tests passing (hr.e2e-spec.ts)
2. **Fix backend gaps** for Phase 1:
   - Add `checkEmployeeEmail` endpoint
   - Extend Employee model/DTO with missing fields
   - Implement attendance late policy, geofence validation, break, correction recalculation
   - Fix leave type/status enums
   - Implement employee delete cascade (or document limitation)
3. **Migrate frontend** `PeopleService` to NestJS API client pattern
4. **Migrate attendance store** to use NestJS API (remove Firebase listeners)
5. **Browser E2E verification** with Playwright
6. **Update migration documentation**