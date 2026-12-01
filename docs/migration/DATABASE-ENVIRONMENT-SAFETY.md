# Database Environment Safety

## Active Local Database Target

- **Database provider:** PostgreSQL 18
- **Database host:** localhost:5432
- **Database name:** `darrow_dev`
- **Test database name:** `darrow_test`
- **Connection target:** LOCAL DEVELOPMENT ONLY
- **Production connection:** PROHIBITED

## How the Application Loads Database Configuration

1. The backend reads `backend/.env` (gitignored) at startup via `loadEnv()` in `backend/src/config/env.ts`.
2. `readEnvFile()` reads `.env` from `process.cwd()` (the `backend/` directory when running `npm run dev`).
3. Real environment variables override file values.
4. `DATABASE_URL` is validated by the Zod schema in `env.ts` as a required string.
5. The Prisma schema uses `env("DATABASE_URL")` for its datasource URL.

## How Prisma Resolves Its Datasource

- Prisma schema datasource: `provider = "postgresql"`, `url = env("DATABASE_URL")`.
- Prisma CLI reads `backend/.env` by default when run from the `backend/` directory.
- Prisma Client is generated from the schema and uses the resolved URL at runtime.

## Local Environment Files Used

- `backend/.env` — contains `DATABASE_URL=postgresql://darrow:***@localhost:5432/darrow_dev` (gitignored).
- No `.env.development`, `.env.production`, or `.env.local` files exist.
- No production environment files are present in the repository.

## How Production Connectivity Is Prevented

1. The `.env` file points exclusively to `localhost:5432/darrow_dev`.
2. No production credentials or remote connection strings exist in the repository.
3. The database user `darrow` is a local non-superuser role with access only to `darrow_dev` and `darrow_test`.
4. The backend `loadEnv()` only reads the local `.env` file.
5. No cloud deployment configuration (Vercel, etc.) is present in the local workspace.

## Safe Commands for Local Development

- `npm run dev` — starts NestJS dev server connected to `darrow_dev`
- `npm run typecheck` — TypeScript compilation check (no DB access)
- `npm run build` — production build (no DB access)
- `npm run test:platform` — runs platform Swagger + shape tests (uses `darrow_dev`)
- `npm run test:platform:e2e` — runs platform e2e tests (creates/removes test-only records in `darrow_dev`)
- `npm run swagger:check` — validates OpenAPI spec (requires running backend)

## Prohibited Commands

- `prisma migrate reset` — DESTRUCTIVE, drops all data
- `prisma db push --force-reset` — DESTRUCTIVE
- Any drop, truncate, or destructive database operation
- Any command targeting a remote/production database
- `prisma migrate deploy` against production
- Any seed or migration script without verifying the target first
- Modifying production environment variables or deployment configuration

## How Browser Tests Are Guaranteed to Use the Local Environment

1. Frontend Vite dev server (`npm run dev`) proxies `/api` to `http://localhost:3005/api/v1` (local backend).
2. Backend runs on `localhost:3005` and connects to `darrow_dev`.
3. Playwright tests use the local frontend and local backend.
4. No production fallback or cloud endpoint exists in the frontend configuration.
5. `VITE_API_BASE_URL` defaults to `/api` (relative, same-origin, proxied to local backend).

## Verified Environment Files (Inspected 2026-12-01)

| File | Purpose | DB Target | Status |
|---|---|---|---|
| `backend/.env` | Backend dev env (gitignored) | `localhost:5432/darrow_dev` | VERIFIED LOCAL |
| `backend/.env.example` | Template (committed) | Commented out, localhost only | VERIFIED SAFE |
| `.env` | Frontend prod config (committed) | N/A (Firebase only) | VERIFIED SAFE |
| `.env.development` | Frontend dev mode (committed) | Firebase Emulators (local) | VERIFIED SAFE |
| `.env.local` | Frontend local override (committed) | Firebase Emulators (local) | VERIFIED SAFE |
| `.env.example` | Frontend template (committed) | Placeholders only | VERIFIED SAFE |

## Prisma Datasource Resolution

- Schema: `backend/prisma/schema.prisma` → `datasource db { url = env("DATABASE_URL") }`
- Prisma CLI reads `backend/.env` when run from `backend/` directory
- Prisma Client uses `DATABASE_URL` at runtime
- `PrismaService` extends `PrismaClient` with no custom URL override
- No `DATABASE_TEST_URL` usage found in any test or service

## Fail-Closed Safety Check

A verification script is available at `backend/scripts/verify-db-target.mjs` that:
1. Reads `backend/.env` and extracts `DATABASE_URL`
2. Validates the URL matches `localhost:5432/darrow_dev` (or `darrow_test`)
3. Refuses to proceed if the target cannot be proven to be the approved local database
4. Prints sanitized target info (no credentials)

Run: `node backend/scripts/verify-db-target.mjs` before any database operation.

## Evidence Summary

- **DATABASE_URL:** `postgresql://darrow:***@localhost:5432/darrow_dev` (verified in backend/.env)
- **No production connection strings** found in any environment file
- **No remote database hosts** found in any configuration
- **No deployment configuration** (Vercel, etc.) present in local workspace
- **Backend boot log:** `Database: connected` (verified 2026-12-01)
- **Prisma schema:** `url = env("DATABASE_URL")` → resolves to local `darrow_dev`
- **All test configs** (jest.config.js, jest-e2e.json, jest-platform.json) use the same DATABASE_URL
- **No DATABASE_TEST_URL** usage found anywhere in the codebase

## Production Access Evidence

- **Production database:** NOT accessed
- **Production credentials:** NOT present in repository
- **Remote connections:** NONE configured
- **Deployment env vars:** NOT modified
- **All operations:** Target localhost:5432/darrow_dev exclusively

## Pre-Execution Checklist

Before every database-changing operation, verify:
- [x] Active database configuration was inspected (`backend/.env`)
- [x] Actual database target was verified (`localhost:5432/darrow_dev`)
- [x] Target is the independent local development database
- [x] Production is not being accessed
- [x] The operation is non-destructive
- [x] Expected schema/data impact is understood
- [x] Existing local data will be preserved
