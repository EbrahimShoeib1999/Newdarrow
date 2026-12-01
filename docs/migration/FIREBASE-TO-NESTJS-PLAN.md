# Firebase to NestJS Migration Plan

## Architecture

Frontend → NestJS API → Authentication / Guards / Domain Services → Prisma → PostgreSQL.

## Migration Waves

### Wave 0 — Foundation (COMPLETE)
- NestJS scaffold with enforced runtime conventions (T2.1)
- Prisma + PostgreSQL schema (core identity, tenancy, RBAC, invitations, audit)
- JWT auth (access + refresh tokens)
- Rate limiting, CORS, tenant isolation
- Status: VERIFIED

### Wave 1 — Core Domains (COMPLETE)
- Companies, Branches, Settings, Auth
- Status: VERIFIED MIGRATED (backend); frontend hybrid for auth

### Wave 2 — CRM + Tasks (COMPLETE)
- CRM: leads, contacts, deals, tasks, notes, quotations, contracts, activities, attachments
- Tasks: tasks, comments, notifications
- Status: VERIFIED MIGRATED (backend + frontend API-only)

### Wave 3 — Security Hardening (COMPLETE)
- Tenant isolation, JWT/membership model, rate limiting, CORS
- Status: VERIFIED

### Wave 4 — Platform Control Plane (COMPLETE)
- Platform admin RBAC, jobs, trials, notifications, plans, subscriptions, modules, overrides, audit
- Swagger/OpenAPI documentation
- Status: VERIFIED MIGRATED (backend); frontend implemented, not fully verified

### Wave 5 — HR + Finance (COMPLETE — backend verified, frontend still Firebase)
- HR module: employees, leave, attendance, performance, schedules — backend VERIFIED MIGRATED (42 e2e tests passing)
- Finance module: billing, invoices — backend VERIFIED MIGRATED (7 e2e tests passing, including financial invariant validation: subTotal = sum(items), grandTotal = subTotal + tax - discount)
- Status: VERIFIED MIGRATED (backend); NOT MIGRATED (frontend)

### Wave 6 — Remaining Domains (NOT STARTED)
- People (attendance, daily reports, work schedules)
- Meetings
- Notifications (tenant-level)
- Chat
- Projects
- Facilities
- Real Estate
- School
- Custom Modules
- Marketing/Agency
- Automation
- Companies Pricing
- Auth Profile
- Status: NOT MIGRATED

## Dependency Order

1. Wave 0 (Foundation) → Wave 1 (Core) → Wave 2 (CRM+Tasks) → Wave 3 (Security)
2. Wave 4 (Platform) depends on Wave 1-3
3. Wave 5 (HR+Finance) depends on Wave 1-3
4. Wave 6 (Remaining) depends on Wave 1-3, can proceed in parallel

## Next Safe Task

**Wave 5 — HR Frontend Migration:** Migrate `people.service.ts` from Firebase-only to NestJS API client. The backend HR module already exists. Need to:
1. Verify backend HR endpoints work (typecheck + tests)
2. Create frontend API service mirroring backend HR controller
3. Update frontend pages to use NestJS API instead of Firebase
4. Verify with browser E2E

## Blockers

- Frontend typecheck and build must pass (verified: PASS)
- Backend HR and Finance modules verified with e2e tests (HR: 42 passing, Finance: 7 passing)
- Next task: Wave 5 frontend migration (HR people.service.ts → NestJS API client)
