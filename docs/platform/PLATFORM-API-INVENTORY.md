# Platform API inventory (verified from source + generated OpenAPI)

Source of truth: `backend/src/platform/platform.controller.ts`. All routes are mounted under the global prefix `api/v1`, so the public path is `/api/v1/platform/...`.

- Route handlers: **48** (23 GET, 13 POST, 5 PATCH, 3 PUT, 4 DELETE).
- Generated OpenAPI: **41 platform paths / 48 platform operations**, 116 total paths, 190 total operations, 65 schemas.
- Every platform operation declares Bearer security plus 200/201 and 401/403 responses (`npm run swagger:check`).
- Authorization chain: `JwtAuthGuard` → `PlatformAdminGuard` → `PermissionsGuard` → `PlatformPermissionGuard`; `@PlatformOnly()` is applied at class level.
- Plain tenant users receive 403; platform staff without a granular permission receive 403 on protected operations.

## Routes by domain

### Audit

| Method | Path (after `/api/v1/platform`) | Summary | Required permission |
| --- | --- | --- | --- |
| POST | `overrides` | List platform audit log entries | `base platform-admin gate` |

### Company Modules

| Method | Path (after `/api/v1/platform`) | Summary | Required permission |
| --- | --- | --- | --- |
| DELETE | `modules/:id` | List modules configured for a company | `base platform-admin gate` |
| GET | `company-modules/:companyId` | Enable a module for a company (entitlement-gated) | `base platform-admin gate` |
| POST | `company-modules/:companyId/:moduleKey/enable` | Disable a module for a company | `base platform-admin gate` |

### Entitlements

| Method | Path (after `/api/v1/platform`) | Summary | Required permission |
| --- | --- | --- | --- |
| PATCH | `companies/:id/status` | Inspect a company's effective entitlements | `base platform-admin gate` |
| GET | `companies/:id/entitlements` | Run entitlement reconciliation (dry-run by default) | `base platform-admin gate` |

### Global Users

| Method | Path (after `/api/v1/platform`) | Summary | Required permission |
| --- | --- | --- | --- |
| GET | `companies` | List global users | `base platform-admin gate` |
| GET | `audit` | Change a tenant user's membership status (self-protected) | `users.write` |
| PATCH | `users/:userId/status` | Change a tenant user's role (self-protected) | `users.write` |

### Health

| Method | Path (after `/api/v1/platform`) | Summary | Required permission |
| --- | --- | --- | --- |
| GET | `usage` | Get platform health view | `base platform-admin gate` |

### Impersonation

| Method | Path (after `/api/v1/platform`) | Summary | Required permission |
| --- | --- | --- | --- |
| DELETE | `sessions/:id` | List impersonation sessions | `base platform-admin gate` |
| GET | `impersonation` | Start an audited impersonation session | `impersonation.start` |
| POST | `impersonation` | Stop an impersonation session | `base platform-admin gate` |

### Invoices

| Method | Path (after `/api/v1/platform`) | Summary | Required permission |
| --- | --- | --- | --- |
| GET | `health` | List platform invoices | `base platform-admin gate` |

### Jobs

| Method | Path (after `/api/v1/platform`) | Summary | Required permission |
| --- | --- | --- | --- |
| GET | `roles` | List platform jobs and status | `base platform-admin gate` |
| GET | `jobs` | List persisted job runs | `base platform-admin gate` |
| GET | `jobs/runs` | Run a platform job now (operations.manage) | `operations.manage` |
| POST | `jobs/:key/run` | Enable or disable a platform job (operations.manage) | `operations.manage` |

### Module Catalog

| Method | Path (after `/api/v1/platform`) | Summary | Required permission |
| --- | --- | --- | --- |
| PUT | `subscriptions/:companyId` | List module catalog entries | `base platform-admin gate` |
| GET | `modules` | Create a module catalog entry | `base platform-admin gate` |
| POST | `modules` | Update a module catalog entry | `base platform-admin gate` |
| PUT | `modules/:id` | Delete an unused module catalog entry | `base platform-admin gate` |

### Notifications

| Method | Path (after `/api/v1/platform`) | Summary | Required permission |
| --- | --- | --- | --- |
| GET | `trials` | List platform notifications | `base platform-admin gate` |
| GET | `notifications` | Mark one platform notification as read | `base platform-admin gate` |
| POST | `notifications/:id/read` | Mark all platform notifications as read | `base platform-admin gate` |

### Onboarding

| Method | Path (after `/api/v1/platform`) | Summary | Required permission |
| --- | --- | --- | --- |
| POST | `impersonation/:id/stop` | Get onboarding funnel view | `base platform-admin gate` |

### Overrides

| Method | Path (after `/api/v1/platform`) | Summary | Required permission |
| --- | --- | --- | --- |
| POST | `company-modules/:companyId/:moduleKey/disable` | List platform module overrides | `base platform-admin gate` |
| GET | `overrides` | Create or update a platform module override | `overrides.write` |

### Plans

| Method | Path (after `/api/v1/platform`) | Summary | Required permission |
| --- | --- | --- | --- |
| POST | `reconciliation/:companyId` | List subscription plans | `base platform-admin gate` |
| GET | `plans` | Create a subscription plan | `plans.write` |
| POST | `plans` | Update a subscription plan | `plans.write` |
| PUT | `plans/:id` | Delete an unused subscription plan | `plans.write` |
| DELETE | `plans/:id` | Add or enable a module entitlement on a plan | `base platform-admin gate` |
| POST | `plans/:planId/entitlements/:moduleKey` | Remove a module entitlement from a plan | `base platform-admin gate` |

### Platform

| Method | Path (after `/api/v1/platform`) | Summary | Required permission |
| --- | --- | --- | --- |
| POST | `notifications/read-all` |  | `base platform-admin gate` |

### Roles & Permissions

| Method | Path (after `/api/v1/platform`) | Summary | Required permission |
| --- | --- | --- | --- |
| PATCH | `staff/:id/status` | List platform roles and their permissions | `base platform-admin gate` |

### Sessions

| Method | Path (after `/api/v1/platform`) | Summary | Required permission |
| --- | --- | --- | --- |
| GET | `staff` | List platform staff sessions | `base platform-admin gate` |
| GET | `sessions` | Revoke a platform staff refresh session | `sessions.revoke` |

### Staff

| Method | Path (after `/api/v1/platform`) | Summary | Required permission |
| --- | --- | --- | --- |
| PATCH | `users/:userId/role` | List platform staff | `base platform-admin gate` |
| GET | `invoices` | Change a platform staff role (self-protected) | `staff.manage` |
| PATCH | `staff/:id/role` | Activate/deactivate platform staff (self-protected) | `staff.manage` |

### Subscriptions

| Method | Path (after `/api/v1/platform`) | Summary | Required permission |
| --- | --- | --- | --- |
| DELETE | `plans/:planId/entitlements/:moduleKey` | List company subscriptions | `base platform-admin gate` |
| GET | `subscriptions` | Change a company subscription (transactional history) | `base platform-admin gate` |

### Tenants

| Method | Path (after `/api/v1/platform`) | Summary | Required permission |
| --- | --- | --- | --- |
| GET | `analytics` | List companies (tenants) | `base platform-admin gate` |
| GET | `users` | Get company details | `base platform-admin gate` |
| GET | `companies/:id` | Change company lifecycle status | `companies.write` |

### Trials

| Method | Path (after `/api/v1/platform`) | Summary | Required permission |
| --- | --- | --- | --- |
| POST | `jobs/:key/enable` | List trial claims | `base platform-admin gate` |

### Usage

| Method | Path (after `/api/v1/platform`) | Summary | Required permission |
| --- | --- | --- | --- |
| GET | `onboarding` | Get platform usage view | `base platform-admin gate` |

## Jobs and audit notes

- Jobs: `GET /platform/jobs`, `GET /platform/jobs/runs`, `POST /platform/jobs/:key/run`, `POST /platform/jobs/:key/enable`. Run/enable require `operations.manage`.
- Registered jobs (observed at startup): `trial_expiration`, `stale_session_cleanup`; each execution is persisted as a `PlatformJobRun`.
- Audit: `GET /platform/audit` returns a paginated `PlatformAuditEvent` list; sensitive operations write immutable audit records via `PlatformAuditService`.
- Self-protection blocks changing the acting admin's own user status/role and staff role/status (verified by `npm run test:platform:e2e`: 9/9 passed).
