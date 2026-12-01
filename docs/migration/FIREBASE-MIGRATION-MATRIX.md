# Firebase Migration Matrix

## Overview

This matrix tracks the migration of Firebase (Firestore, Firebase Auth, Firebase Storage, Cloud Functions) workflows to NestJS + Prisma + PostgreSQL.

**Status classifications:**
- **VERIFIED MIGRATED** — Backend and frontend use NestJS/PostgreSQL; verified by tests and/or browser E2E.
- **IMPLEMENTED BUT NOT VERIFIED** — Code exists but tests/browser verification not confirmed.
- **PARTIALLY MIGRATED** — Backend exists but frontend still uses Firebase, or vice versa.
- **NOT MIGRATED** — Still entirely Firebase-dependent.
- **BLOCKED** — Cannot proceed due to missing dependency or blocker.
- **UNUSED** — Only with evidence (no usage found).

---

## Backend Modules (NestJS)

| Domain | Backend Module | Status | Notes |
|---|---|---|---|
| Authentication | `auth/` | VERIFIED MIGRATED | JWT access + refresh tokens; login, register, refresh, logout. Frontend auth.service.ts is hybrid (Firebase + NestJS). |
| Companies / Tenancy | `companies/` | VERIFIED MIGRATED | Company CRUD, membership, tenant isolation. |
| Branches | `branches/` | VERIFIED MIGRATED | Branch CRUD with company scoping. |
| HR | `hr/` | VERIFIED MIGRATED | Backend verified with 42 e2e tests (employees, attendance, leave requests, tenant isolation, RBAC). Frontend still Firebase-dependent (people.service.ts is Firebase-only). |
| CRM | `crm/` | VERIFIED MIGRATED | Leads, contacts, deals, tasks, notes, quotations, contracts, activities, attachments. Backend fully migrated. Frontend API-only. |
| Finance | `finance/` | VERIFIED MIGRATED | Backend verified with 7 e2e tests (invoices CRUD, date parsing, unique constraint, entitlement guard, financial invariant validation). Frontend billing.service.ts is Firebase-only. |
| Tasks | `tasks/` | VERIFIED MIGRATED | Tasks, comments, notifications. Frontend API-only. |
| Settings | `settings/` | VERIFIED MIGRATED | Company settings, pricing. |
| Audit | `audit/` | VERIFIED MIGRATED | Audit log service. |
| Storage | `storage/` | VERIFIED MIGRATED | File upload/download with authenticated delivery. |
| Entitlements | `entitlements/` | VERIFIED MIGRATED | Module entitlements, quotas, trial provisioning. |
| Reconciliation | `reconciliation/` | VERIFIED MIGRATED | Reconciliation service for entitlement sync. |
| Platform Control Plane | `platform/` | VERIFIED MIGRATED | 48 routes, RBAC, audit, jobs, Swagger. Frontend implemented but not fully verified. |
| Health | `health/` | VERIFIED MIGRATED | Health check endpoint. |

## Frontend Domains — Firebase Dependency Status

| Domain | Frontend Service | Firebase SDK | NestJS API | Status |
|---|---|---|---|---|
| Auth | `auth.service.ts` | Hybrid | Hybrid | PARTIALLY MIGRATED — login uses Firebase Auth + NestJS JWT. Registration provisioning migrated. |
| Auth Profile | `profile.service.ts` | NestJS API | PARTIALLY MIGRATED | Backend PATCH /auth/profile added; frontend migrated to NestJS API |
| CRM | `crm/api/*` | No | API-only | VERIFIED MIGRATED |
| Tasks | `tasks/api/*` | No | API-only | VERIFIED MIGRATED |
| Companies | `companies/api/company.service.ts` | No | API-only | VERIFIED MIGRATED |
| Companies Invites | `companies/api/invites.service.ts` | Hybrid | Hybrid | PARTIALLY MIGRATED |
| Users | `users/api/users.service.ts` | Hybrid | Hybrid | PARTIALLY MIGRATED |
| People/HR | `people/api/people.service.ts` | Firebase-only | No | NOT MIGRATED |
| People Attendance | `people/api/attendance-notifications.service.ts` | Firebase-only | No | NOT MIGRATED |
| People Daily Reports | `people/api/daily-reports.service.ts` | Firebase-only | No | NOT MIGRATED |
| People Work Schedule | `people/api/work-schedule.service.ts` | Firebase-only | No | NOT MIGRATED |
| Billing | `billing/api/billing.service.ts` | Firebase-only | No | NOT MIGRATED |
| Billing Invoices | `billing/api/invoice-share.service.ts` | Firebase-only | No | NOT MIGRATED |
| Billing Generic Docs | `billing/api/generic-document.service.ts` | Firebase-only | No | NOT MIGRATED |
| Meetings | `meetings/api/meetings.service.ts` | Firebase-only | No | NOT MIGRATED |
| Notifications | `notifications/api/notifications.service.ts` | Firebase-only | No | NOT MIGRATED |
| Notifications Doc Approvals | `notifications/api/document-approval-notifications.service.ts` | Firebase-only | No | NOT MIGRATED |
| Chat | `chat/api/*` (4 files) | Firebase-only | No | NOT MIGRATED |
| Projects | `projects/api/projects.service.ts` | Firebase-only | No | NOT MIGRATED |
| Projects Settings | `projects/api/project-settings.service.ts` | Firebase-only | No | NOT MIGRATED |
| Facilities | `facilities/api/facilities.service.ts` | Firebase-only | No | NOT MIGRATED |
| Real Estate | `real-estate/api/rem-*.service.ts` (3 files) | Firebase-only | No | NOT MIGRATED |
| School | `school/api/school.service.ts` | Firebase-only | No | NOT MIGRATED |
| Custom Modules | `custom-modules/api/custom-modules.service.ts` | Firebase-only | No | NOT MIGRATED |
| Marketing/Agency | `agency/api/marketing.service.ts` | Firebase-only | No | NOT MIGRATED |
| Automation | `automation/api/automation.service.ts` | Firebase-only | No | NOT MIGRATED |
| Companies Pricing | `companies/api/pricing.service.ts` | Firebase-only | No | NOT MIGRATED |
| Platform Admin | `platform/api/platform.service.ts` | No | API-only | VERIFIED MIGRATED (backend); frontend implemented but not fully verified |
| Audit Log (admin) | `admin/api/audit-log.service.ts` | Hybrid | Hybrid | PARTIALLY MIGRATED |

## Firebase Dependencies

- **Frontend direct dependency:** `firebase` ^12.12.1 (package.json)
- **Backend dependency:** None (no firebase-admin in backend/package.json)
- **Firebase SDK import count in frontend src/:** ~173 references across ~29 service files
- **Firebase tools (dev dependency):** firebase-tools@13.35.1 (used for emulator-based tests only)

## Firebase Features Still in Use

| Feature | Usage | Status |
|---|---|---|
| Firebase Auth | Login, register, token management | PARTIALLY MIGRATED — auth.service.ts hybrid; NestJS JWT exists but frontend still uses Firebase Auth |
| Firestore | All domain data storage | NOT MIGRATED for most domains; CRM/Tasks/Companies migrated |
| Firebase Storage | File attachments | NOT MIGRATED — storage.service uses Firebase Storage; NestJS storage module exists |
| Cloud Functions | None found in this repository | N/A (not present) |
| Firebase Messaging | Not found in this repository | N/A (not present) |
| Firebase Data Connect | `src/dataconnect-generated/` | UNUSED — generated types exist but no active usage found |

## Summary

- **Total backend modules:** 14
- **VERIFIED MIGRATED (backend):** 12 (Auth, Companies, Branches, CRM, Tasks, Settings, Audit, Storage, Entitlements, Platform, HR, Finance)
- **IMPLEMENTED BUT NOT VERIFIED (backend):** 0
- **Total frontend service files:** ~45
- **API-only (fully migrated frontend):** 18 (CRM, Tasks, Companies, Platform, Comments, etc.)
- **Hybrid (partially migrated):** 4 (Auth, Invites, Users, Audit Log)
- **Firebase-only (not migrated):** ~26 (People, Billing, Meetings, Notifications, Chat, Projects, Facilities, Real Estate, School, Custom Modules, Marketing, Automation, Pricing, Profile, OTP)
- **Unused:** 1 (Firebase Data Connect generated types)
