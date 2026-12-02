# Wave 5B — HR & Finance Gap Closure

Status: COMPLETE (phases A–G)
Branch: main
DB target: `darrow_dev` (local, verified via `backend/scripts/verify-db-target.mjs` → PASS)
Migration: `20261202100000_hr_finance_gaps` (additive only, no data loss)

## Summary

Closed the HR and Finance parity gaps identified in the Firebase→NestJS migration
verification. All changes are additive and backward compatible (new columns nullable,
new tables empty, opt-in balance enforcement). No destructive operations.

## Phase A — HR field parity

Schema (`Employee`):
- New nullable columns: `firstName`, `lastName`, `avatarUrl`, `managerId`, `country`, `workMode`
- New enum `WorkMode` (OFFICE, REMOTE, HYBRID)
- Self-relation `manager` / `directReports` (onDelete: SetNull), indexed `managerId`

API:
- `CreateEmployeeBody` / `UpdateEmployeeBody` + service DTOs extended with the new fields
- `managerId` validated to belong to the same company; self-manager rejected on update
- `manager` included in create/findAll/findOne responses

## Phase B — EmployeeLeaveBalance

Schema: new `EmployeeLeaveBalance` (unique on `employeeId + leaveType + year`;
`allocated`/`used`/`pending` in minor units = days × 100; `remaining` derived).

API (`/hr/leave-balances`): list, findOne, upsert (natural key), delete. Responses expose
`allocatedDays`/`usedDays`/`pendingDays`/`remainingDays`.

Approval integration (transaction-safe):
- Create (PENDING): `assertSufficient` (only when an allocation exists) + `pending += days`
- Status transition: `pending`/`used` deltas applied via `applyDelta` inside the same tx
  (PENDING→APPROVED moves pending→used; reject/cancel restores; etc.)
- Balances are opt-in: no allocation ⇒ no enforcement (backward compatible)

## Phase C — Configurable AttendanceLatePolicy

Schema: new `AttendanceLatePolicy` (company-wide `branchId=null` or branch-scoped;
`standardStartTime` "HH:MM", `gracePeriodMinutes`, `timezone`, effective window).

API (`/hr/attendance-late-policies`): list, findOne, upsert (one per company/branch scope), delete.

Resolution: branch-specific > company-wide > built-in default (09:00). Effective window
compared at day granularity so a policy created today covers today's midnight-dated
attendance. `computeLateMinutes` applies start time + grace. Replaced the hardcoded 9 AM
in `attendance.service.ts`.

## Phase D — InvoicePayment

Schema: new `InvoicePayment` (immutable ledger; `amount` minor units > 0; `PaymentMethod`
enum CASH/CARD/BANK_TRANSFER/OTHER; `createdBy`).

API (`/finance/invoices/:invoiceId/payments`): create, list, delete.
`amountPaid` on `Invoice` is DERIVED as `SUM(payments.amount)` via `recomputeAmountPaid`,
never accepted from the client. Create/delete run in a transaction with the recompute.

## Phase E — Central calc engine

`backend/src/finance/calc.engine.ts` — single source of truth (integer minor-unit math,
explicit half-up rounding; exact for currency, no float drift):
- `lineSubtotal = quantity × unitPrice`
- `lineTax = round(lineSubtotal × taxRate / 100)`
- `lineDiscount` clamped to `[0, lineSubtotal]`
- `lineTotal = lineSubtotal − lineDiscount + lineTax`
- invoice `subTotal`/`totalTax`/`totalDiscount`/`grandTotal` summed from items

`invoices.service.ts` now uses the engine for create and update; client-supplied totals are
validated against the engine (create) or ignored/recomputed (update). Item `total` persists
`lineTotal` (discount + tax aware).

## Phase F — Tests

New e2e suites (all passing):
- `test/hr-gaps.e2e-spec.ts` — 10 tests (leave balances CRUD, pending→used through approval,
  insufficient-balance rejection, late policy CRUD, late minutes from configured start, grace)
- `test/finance-payments.e2e-spec.ts` — 7 tests (record/derive amountPaid, list, validation,
  recompute on delete, tenant isolation)

Regression (all passing):
- `hr.e2e` 42, `finance.e2e` 7, `auth-profile.e2e` 6, `hr-gaps.e2e` 10, `finance-payments.e2e` 7
- `security.spec` 73 unit tests
- `tsc --noEmit` clean; `npm run build` clean

## Phase G — Audit

- Tenant isolation, RBAC, cross-tenant rejection, validation, persistence, soft-delete: verified
- Financial invariants enforced (no arbitrary totals; amountPaid derived)
- No secrets committed; `.env` gitignored; DB safety PASS
- All changes left in working tree for review (no commits)

## Files

New:
- `backend/prisma/migrations/20261202100000_hr_finance_gaps/migration.sql`
- `backend/src/finance/calc.engine.ts`
- `backend/src/finance/invoice-payments.{service,controller}.ts`
- `backend/src/hr/leave-balances.{service,controller}.ts`
- `backend/src/hr/attendance-late-policies.{service,controller}.ts`
- `backend/test/hr-gaps.e2e-spec.ts`, `backend/test/finance-payments.e2e-spec.ts`

Modified:
- `backend/prisma/schema.prisma`
- `backend/src/hr/{employees,attendance,leave-requests}.{service,controller}.ts`, `hr.module.ts`
- `backend/src/finance/{invoices.service,finance.module}.ts`
- `backend/src/security/security.spec.ts` (constructor call sites + include assertion)

## Migration Chain Debt (Pre-existing — NOT caused by Wave 5B)

The Wave 5B migration itself is clean, additive, and correctly applied. However, the
project carries pre-existing migration-chain debt that prevents a clean `prisma migrate
dev`/`migrate deploy` on a fresh database:

1. **Dev DB was bootstrapped via `prisma db push`**, not migrations. The
   `_prisma_migrations` table only contains the Wave 5B entry (manually applied via
   `db execute` + `migrate resolve --applied`, hence `applied_steps_count = 0`). The two
   older migrations (`20261112135100_enforce_one_membership_per_user`,
   `20261121154000_saas_schema_foundation`) are NOT recorded as applied, even though
   their schema IS present in the DB (51 tables).

2. **Shadow DB failure root cause**: `20261112135100_enforce_one_membership_per_user`
   (Nov 12) runs BEFORE `20261121154000_saas_schema_foundation` (Nov 21) in the chain,
   but it does `CREATE UNIQUE INDEX ... ON "CompanyMembership"`, and `CompanyMembership`
   is created by the LATER `saas_schema_foundation` migration. On a fresh shadow DB the
   first migration fails with `relation "CompanyMembership" does not exist` (SQLSTATE
   42P01). This was confirmed by running `migrate deploy` against an isolated temp DB.

3. **The `saas_schema_foundation` migration artifact self-documents this**: its header
   states "UNEXECUTED ARTIFACT — STRICT STATIC REVIEW ONLY" and "The live development
   database environment was provisioned via `prisma db push` and lacks historical
   `_prisma_migrations` baseline registration."

**Impact**: Does NOT affect the current runtime (DB schema is correct and matches Prisma
schema — `prisma migrate diff` reports empty). Only affects fresh-DB provisioning via the
migration chain. Fixing requires baseline resolution / reordering old migrations, which is
out of scope for Wave 5B and must not be done destructively.

**Verdict**: Wave 5B is correct and safe; the migration-chain debt is pre-existing and
documented. See final audit verdict: READY WITH DOCUMENTED MIGRATION DEBT.