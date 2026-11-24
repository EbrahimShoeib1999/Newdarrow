# WP-10: Notifications, Audit & Settings — Known Limitations

**Author**: Principal Software Architect  
**Sprint**: WP-10 Implementation  
**Date**: November 23, 2026  
**Status**: ACTIVE

---

## 1. Prisma Migration Baseline (Deferred)

- The Prisma schema has been updated incrementally via `prisma db push` and direct DDL (inherited from WP-09).
- The `_prisma_migrations` table does not currently exist in the development database.
- A safe baselining strategy using `migrate diff --from-empty` and `migrate resolve --applied` has been designed but not executed.
- **WP-10 schema changes must not** run `prisma migrate reset`, `prisma db push`, or modify migration history.
- Any new migration must be scripted and approved by the owner before execution.

---

## 2. Legacy Firebase Dependencies (Partial Migration)

- **Task notifications**: Firestore dependency has been migrated for user/admin lookups via NestJS backend API, but the broader Firebase SDK remains installed project-wide for HR, People, and Billing modules.
- **Audit logs**: Firestore-based `AuditLogService` still exists alongside the new Prisma-backed `AuditService`. The Firestore version will be progressively deprecated.
- **Real-time subscriptions**: The frontend `use-notifications.ts` hook still uses Firestore `onSnapshot` for real-time updates. A PostgreSQL-backed real-time layer is not yet implemented.
- **EmailJS**: Preserved as optional email fallback across all notification channels.

---

## 3. Real-Time / WebSocket Absence

- WP-10 does not introduce WebSocket, Socket.IO, or SSE push infrastructure.
- The frontend continues to use TanReact Query cache invalidation and optimistic UI updates for notification polling.
- Real-time transport is not a baseline requirement and is not classified as a defect without an explicit business requirement.
- **Decision pending**: Whether to introduce WebSocket in a future WP depends on business requirements for push notifications.

---

## 4. SaaS Foundation Integration

- WP-10 settings and audit functionality operate within the existing company-isolation architecture.
- SaaS Foundation modules (Subscriptions, Plan Entitlements, Company Modules) from WP-SaaS-01 are not directly integrated into WP-10 settings or audit.
- Company `settings` field (`Json?`) is used for settings persistence; entitlement-aware validation is deferred to SaaS Foundation Sprint 2.

---

## 5. Custom Modules Engine

- `ModuleDefinition` and `CustomRecord` (Hybrid EAV/JSONB) models are proposed architecture but not implemented in WP-10.
- The audit and settings functionality is module-agnostic and does not depend on the Custom Modules Engine.
- Custom module notification and audit support will be addressed in subsequent WPs.

---

## 6. Cross-Company Audit Visibility

- Audit records are strictly scoped to the user's company.
- Global/admin-level audit visibility across all companies is not implemented in WP-10.
- Platform-wide audit access belongs to WP-03 (Platform Owner Control Plane) and will be unlocked alongside the Platform Admin Control Plane.

---

## 7. User Preference Synchronization

- User preferences (locale, timezone, notification settings) are stored within the company `settings` JSON field.
- Synchronization with user profile service or third-party identity providers is not implemented.
- Profile name/email changes do not automatically update audit log actor references (actorId stored at time of event).

---

## 8. Email Delivery Reliability

- EmailJS is used as the email delivery mechanism for task notifications.
- Email deliverability depends on correct EmailJS env variable configuration (`VITE_EMAILJS_SERVICE_ID`, `VITE_EMAILJS_TASK_TEMPLATE_ID`, `VITE_EMAILJS_PUBLIC_KEY`).
- Graceful degradation: if env variables are missing, emails are skipped with a console warning; no error is thrown.

---

## 9. Prisma Model Extensions (Proposed, Not Implemented)

- `Notification` model (global cross-module alerts) is proposed but not created in WP-10.
- The existing `CrmNotification` model is used for task notifications via the NestJS backend.
- `ModuleDefinition` & `CustomRecord` (EAV/JSONB) are proposed for future WP expansion.

---

## 10. Frontend-Backend Parity

- The frontend `use-notifications.ts` hook still queries Firestore directly for real-time subscriptions.
- The task notification flow has been migrated to PostgreSQL, but other notification types (attendance, chat, document approval) still rely on Firestore.
- Full Firestore → PostgreSQL decoupling is deferred to subsequent work packages.

---

## 11. Testing Infrastructure

- Unit tests, integration tests, and IDOR tests need to be written for the new API endpoints (`/api/audit/`, `/api/settings/`, `/api/crm/notifications/user-info`, `/api/crm/notifications/admins`).
- Existing WP-09 test suites must not be broken by WP-10 changes.
- Concurrency tests for audit record creation under simultaneous write load are not yet implemented.

---

## 12. Firestore Complete Decoupling

- Task notifications are the first module to migrate from Firestore to PostgreSQL.
- Other Firestore-dependent modules (HR attendance, people billing, chat) remain on Firestore.
- Complete Firebase decoupling is a roadmap item beyond WP-10, scheduled for coordination with SaaS Foundation Sprint 2.