# Platform Swagger / OpenAPI guide

## What is verified

The Swagger surface is generated from the **real NestJS app** (same bootstrap used at runtime), not from a hand-written spec.

```
npm run dev          # terminal 2: backend on http://localhost:3005
npm run swagger:check
npm run test:platform
npm run test:platform:e2e
```

Last verified result:

```
[swagger:check] PASS — openapi=3.0.0, paths=116, platformPaths=41,
platformOperations=48, allOperations=190, schemas=65
[swagger:check] Platform verbs: {"get":23,"patch":5,"post":13,"put":3,"delete":4}
[swagger:check] UI: http://127.0.0.1:3005/api/v1/docs
```

`npm run test:platform` — 4/4 passed (OpenAPI shape, tags, schemas, security, pagination/errors).
`npm run test:platform:e2e` — 9/9 passed (real JWT auth, RBAC, validation, PostgreSQL persistence, audit, self-protection, jobs, pagination).

## URLs

| Resource | URL |
| --- | --- |
| Swagger UI | `http://localhost:3005/api/v1/docs` |
| OpenAPI JSON | `http://localhost:3005/api/v1/docs-json` |
| API base | `http://localhost:3005/api/v1` |

Swagger is enabled by default in development. Set `SWAGGER_ENABLED=false` to disable it.

## Authentication

1. `POST /api/v1/auth/login` with `{ "email": "...", "password": "..." }`.
2. Copy `data.accessToken` from the response envelope.
3. Click **Authorize** in Swagger UI and enter `Bearer <accessToken>` (scheme name: `bearer`).

Platform endpoints require **all** of:

- valid JWT (`JwtAuthGuard`),
- `isPlatformAdmin === true` in the database (`PlatformAdminGuard`),
- `@PlatformOnly()` class gate,
- any per-route `@RequirePlatformPermission(...)` (`PlatformPermissionGuard`).

Normal tenant users get **403**; unauthenticated callers get **401**. Platform staff missing a granular permission get **403**.

## Wire contracts

Success responses always use the interceptor envelope:

```json
{ "data": <payload>, "message": "OK" }
```

Paginated payloads live inside `data`:

```json
{
  "data": { "items": [], "total": 0, "page": 1, "limit": 20 },
  "message": "OK"
}
```

Errors use the filter contract:

```json
{ "statusCode": 400, "message": "Bad Request", "errors": { "code": ["code must be a string"] } }
```

Documented error schemas: `400` validation/business-rule, `401` missing or invalid bearer, `403` not platform staff or missing permission, `404` referenced resource missing (where applicable), `409` conflict (where applicable), `500` unexpected server error.

## Documentation coverage

- 48 Platform operations across 21 domain tags: Analytics, Tenants, Global Users, Entitlements, Plans, Subscriptions, Module Catalog, Company Modules, Overrides, Audit, Staff, Sessions, Impersonation, Onboarding, Usage, Health, Invoices, Roles & Permissions, Jobs, Trials, Notifications.
- Every Platform operation declares Bearer security, a summary, path/query/body parameters where relevant, and `200`/`201` plus `401`/`403` responses.
- DTO schemas include `CreatePlanDto`, `UpdatePlanDto`, `ChangeCompanyStatusDto`, `ChangeSubscriptionDto`, `UpsertModuleDto`, `ToggleCompanyModuleDto`, `PlatformOverrideDto`, `ChangeUserStatusDto`, `ChangeUserRoleDto`, `StartImpersonationDto`, `ChangeStaffRoleDto`.
- Enums are declared in schemas/status fields (company status, subscription status, billing interval, override type, role slugs).
- Shared response models: `ApiSuccessEnvelopeDto`, `PaginatedApiSuccessEnvelopeDto`, `ApiErrorResponseDto`.

See [PLATFORM-API-INVENTORY.md](./PLATFORM-API-INVENTORY.md) for the complete route list with per-route permissions.

## Jobs and audit

- `GET /api/v1/platform/jobs` lists registered jobs. Observed at startup: `trial_expiration`, `stale_session_cleanup`.
- `GET /api/v1/platform/jobs/runs?jobKey=...&page=1&limit=20` reads persisted `PlatformJobRun` records.
- `POST /api/v1/platform/jobs/:key/run` and `POST /api/v1/platform/jobs/:key/enable` require `operations.manage`.
- `GET /api/v1/platform/audit` reads immutable platform audit events. Sensitive operations (plan/subscription/module/override/user/staff/impersonation changes) write audit records via `PlatformAuditService`.
- Self-protection prevents the acting admin from changing their own user status/role or staff role/status; this is covered by the e2e suite.

## Scope note

Non-platform controllers are outside this documentation stage. `swagger:check` reports their undocumented-operation count but does not fail on it; all Platform operations are required to be fully documented and the script fails if that regresses.
