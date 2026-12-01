# Phase 0 — Internal pre-change state report

Date: 2026-12-01. This report records the repository state observed **before** code changes in this session.

## Git

- Branch: `main` (up to date with `origin/main` at session start).
- Latest commit: `bb8d7d84c4b6c16cfff54e1691f5ba1cb252ac15` — `Platform Control Plane: RBAC, jobs infra, trials, notifications, plans cards, company detail tabs`.
- Canonical remote: `origin` → `https://github.com/EbrahimShoeib1999/Newdarrow.git` (verified). A `legacy` remote also exists and was not used.
- Other local branches/worktrees exist (`fix/auth-tenant-resolution`, `petal-zenith`, backups) and were left untouched.

## Pre-existing uncommitted work

Modified (tracked): `backend/nest-cli.json`, `backend/package.json`, `backend/package-lock.json`, `backend/src/auth/auth.controller.ts`, `backend/src/main.ts`, `backend/src/platform/platform.controller.ts`, frontend files under `src/features/platform/`, `src/types/lucide-react.d.ts`.
Untracked: `backend/scripts/`, `backend/src/swagger.ts`, `backend/test/platform.swagger.spec.ts`, and three frontend platform components.

**Corruption found:** `backend/package.json`, `backend/scripts/swagger-check.mjs`, and `src/types/lucide-react.d.ts` consisted entirely of NUL bytes; `backend/src/swagger.ts` and `backend/test/platform.swagger.spec.ts` had valid text followed by NUL padding. The valid text portions were preserved. Full byte-for-byte copies of the corrupted files were backed up outside the repository at `C:\Users\ibrah\AppData\Local\Temp\opencode\darrow-corrupt-backup-20261201\` before any repair. Tracked fully-corrupt files were restored from `HEAD`; partially corrupt files were rewritten from their recoverable text; the untracked swagger-check script was reimplemented. No user-authored non-corrupt change was discarded.

## Project layout

- Frontend: repository root (Vite + React, `package.json` at root, dev port from Vite config).
- Backend: `backend/` (NestJS 12, modular monolith, global prefix `api/v1`, default port from `backend/.env`: 3005).
- Database: Prisma 6 + PostgreSQL; schema at `backend/prisma/schema.prisma`; local PostgreSQL process and port 5432 were reachable.
- Auth: JWT access + refresh tokens; `/api/v1/auth/*`; platform authorization via `JwtAuthGuard`, `PlatformAdminGuard`, `PermissionsGuard`, `PlatformPermissionGuard`, `@PlatformOnly()`.
- Platform API: single `PlatformController` with 48 route handlers under `/api/v1/platform`; services for audit, analytics, ops, jobs, entitlement/reconciliation.
- Existing e2e/unit test infrastructure: Jest + Supertest under `backend/test`; no platform-specific Swagger test config existed (the untracked spec was not runnable as committed).
- Firebase is a direct frontend dependency and used broadly; backend already contains migrated NestJS modules for CRM, HR, tasks, finance, companies, branches, settings, audit, storage, entitlements, reconciliation, platform.

## Baseline verification performed

- `npm run typecheck` in `backend/` passed after corruption repair.
- Backend booted with `npm run dev`; route map printed without errors; database connectivity reported by startup banner (no credentials printed).
- Swagger was partially wired (`setupSwagger` imported in `main.ts`, `@ApiTags`/`@ApiBearerAuth` on two controllers) but Platform DTOs and operations were not documented; OpenAPI consistency had not been validated.

## Constraints carried forward

- Do not reset/drop/truncate databases; no destructive git operations; no secrets in reports/logs; no Firebase fallback for migrated workflows; no Custom Modules.
- All local test data must use unique test-only records; no production data.
