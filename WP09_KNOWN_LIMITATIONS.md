# WP-09: Department Tasks — Known Limitations & Next Steps

**Author**: Principal Software Architect  
**Sprint**: Sprint 1 (WP-09)  
**Date**: November 19, 2026  
**Status**: ACTIVE

---

## 1. Intentional In-Scope Boundaries

As stipulated by the Master Engineering Directive and Sprint 1 authorization, the following capabilities were intentionally excluded from WP-09 to preserve strict sprint isolation:

1. **SaaS Subscriptions & Plan Limits**:
   - Company task count limits, storage quotas, and subscription enforcement are scheduled for Sprint 2 (WP-01 & WP-02).
   - All active companies currently have full access to create tasks.

2. **Platform Owner Control Plane**:
   - System-wide administrative override for tasks across all companies belongs to WP-03 and will be unlocked alongside the Platform Admin Control Plane.

3. **Custom Modules Engine**:
   - Custom task fields, dynamic schemas, and company-specific custom task entities are part of the Custom Modules Engine (WP-05 & WP-06).

4. **Global Firebase Removal**:
   - Firebase SDK remains installed and active for HR/People, Billing/Invoicing, Chat, and Live Notifications.
   - Removal will occur progressively as each respective module completes its migration.

---

## 2. Technical Operational Nuances

1. **Local Storage Adapter for Attachments**:
   - Local development uses `backend/storage/tasks/...` on the filesystem.
   - For cloud production deployment, a production S3/GCS adapter satisfying the `IStorageService` interface will be plugged into `StorageService` without modifying any tasks business logic.

2. **Draft Task Attachment Pre-Upload**:
   - Attachments selected in `task-form.tsx` before a task is created are temporarily encoded as base64 data URIs. When the task is persisted, they can be uploaded to `/api/v1/tasks/:id/attachments`. In `task-detail-page.tsx`, uploads are directly sent to the authenticated multipart endpoint.

3. **Soft-Deleted Tasks Retention**:
   - Soft-deleted tasks retain `deletedAt` timestamps. A future maintenance job or admin purge policy can be configured to permanently prune tasks deleted older than 90 days.

---

## 3. Readiness for Sprint 2

With WP-09 fully closed, the platform has achieved:
- 100% CRM and Department Tasks on PostgreSQL.
- Complete contract-to-task conversion decoupled from Firebase.
- 99 unit tests passing, 143 E2E tests passing, 0 TypeScript errors.
- The path is completely clear to proceed to Sprint 2 (Platform Control Plane & Subscription Engine).
