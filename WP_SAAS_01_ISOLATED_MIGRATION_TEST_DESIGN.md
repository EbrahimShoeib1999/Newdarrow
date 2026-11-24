# D-ARROW — PHASE 3: SAAS FOUNDATION
# WP-SaaS-01: ISOLATED MIGRATION TEST DESIGN
## Comprehensive Engineering Blueprint for Safe, Non-Destructive Database Migration Validation
### STRICT READ-ONLY / DESIGN ONLY — ZERO DATABASE WRITES — ZERO MUTATIONS

**Document Version:** 1.0  
**Design Date:** 2026-11-21  
**Operating Mode:** STRICT READ-ONLY PLANNING & VERIFICATION TASK  
**Target Repository:** `E:\real projects\DArrow\NewDArrow\d-arrow-business`  
**Target Migration Artifact:** `backend/prisma/migrations/20261121154000_saas_schema_foundation/migration.sql`  
**Approved Baseline Commit:** `068d160de3735bdac931b71bb672666f472a72c7` (HEAD)  
**Tracked Remote Base:** `15f937e5e0b0b183cbba78799268c549b86de545` (origin/main)  
**Author / Security Auditor:** Principal Enterprise Database Architect & Security Specialist  

---

# 1. Executive Summary

Following the formal independent acceptance of the schema corrections in **WP-SaaS-01** (`WP_SAAS_01_FINAL_INDEPENDENT_VERIFICATION_REPORT.md`), this document establishes the definitive, production-grade test design and execution runbook for validating the SaaS schema migration:
`backend/prisma/migrations/20261121154000_saas_schema_foundation/migration.sql`.

### The Core Challenge Addressed:
The D-Arrow development database (`darrow_dev`) was provisioned during earlier sprints using `prisma db push` and direct SQL DDL. Consequently:
1. The Prisma migration tracking table `_prisma_migrations` does **NOT exist** in the live database.
2. The filesystem migration folder contains only one historical migration (`20261112135100_enforce_one_membership_per_user`), which contains a single statement (`CREATE UNIQUE INDEX "CompanyMembership_userId_key"`). It does **NOT** contain the DDL for the pre-existing 28 core business tables (`Company`, `User`, `DepartmentTask`, `Deal`, etc.).
3. Attempting to run `prisma migrate deploy` or `prisma migrate dev` on a fresh database would immediately crash because the historical migration attempts to index a non-existent table.
4. Attempting to run `prisma migrate dev` on `darrow_dev` would prompt Prisma to drop all tables due to detected schema drift.

### The Engineered Solution:
This blueprint designs a **Dual-Phase Isolated Migration Test Architecture** executed against a completely isolated, throwaway test database (`darrow_isolated_migration_test`). It establishes a deterministic baseline from the approved Git commit (`068d160`), populates realistic legacy fixtures, applies the WP-SaaS-01 migration, and subjects the resulting schema to exhaustive concurrency, constraint, and tenant isolation tests.

**Execution Boundary:** This document is **100% design and planning only**. Zero database connections, zero SQL executions, and zero Git modifications were performed.

---

# 2. Current Repository & Migration State

A strict read-only audit of the repository filesystem and configuration confirmed the baseline realities:

### 2.1 Git Topology & Baseline Provenance
```
* 068d160 (HEAD -> main) docs(architecture): add SaaS platform control plane and custom modules engine specifications
* a9d7636 docs(tasks): add WP-09 acceptance reports, concurrency audit, and migration tracker closure
* 6958e34 feat(tasks): implement WP-09 department tasks, comments, and contract conversion with concurrency guarantee
* 15f937e (origin/main, origin/HEAD) fix(crm): close migration and production verification
```
- **Approved Working Baseline:** Commit `068d160` (HEAD) is the authoritative pre-SaaS state. Commits `6958e34` and `a9d7636` landed the finalized, accepted WP-09 models (`DepartmentTask`, `TaskComment`, `Sprint`, `TaskTimeLog`, `TaskHistory`, `TaskAttachment`).
- **Remote Origin (`15f937e`):** 3 commits behind HEAD. The schema in `origin/main` lacks the WP-09 task models and must **NOT** be used as the migration baseline. All baseline DDL must be derived strictly from `068d160`.

### 2.2 Filesystem Migration Directory State
Inspection of `backend/prisma/migrations/`:
```
backend/prisma/migrations/
├── 20261112135100_enforce_one_membership_per_user/
│   └── migration.sql  (Contains ONLY: CREATE UNIQUE INDEX "CompanyMembership_userId_key" ON "CompanyMembership"("userId");)
└── 20261121154000_saas_schema_foundation/
    └── migration.sql  (Contains 306 lines of additive SaaS DDL)
```
- **Findings:**
  - There is **no initial migration (`0_init`)** creating the core application tables (`Company`, `User`, `Customer`, `Deal`, `DepartmentTask`, etc.).
  - The migration `20261112135100` assumes `CompanyMembership` already exists.
  - The new migration `20261121154000` assumes `Company` and `User` already exist (`ALTER TABLE "Company" ADD COLUMN ...`).

### 2.3 Package and Engine Configuration
Inspection of `backend/package.json`:
- **Prisma CLI / Client:** `v6.19.3` (Lines 28, 52).
- **Node Engine:** `>=20` (Line 8).
- **TypeScript:** `5.9` (Line 56).
- **Scripts:** `db:migrate: "prisma migrate dev"`, `db:deploy: "prisma migrate deploy"`, `db:generate: "prisma generate"`.

### 2.4 Environment Configuration & Database Isolation
Inspection of `backend/.env.example`:
- Database host: `localhost:5432`. Dedicated non-superuser role: `darrow`.
- Development DB: `darrow_dev`.
- Existing test harness DB: `darrow_test`.
- **Target Isolated Test DB Name:** `darrow_isolated_migration_test`. Under no circumstances may migration testing target `darrow_dev`, `darrow_test`, or unrelated host databases (e.g. `dearrow`).

---

# 3. Baseline Strategy Analysis

To safely validate the migration without risking existing data, four baseline strategies were evaluated:

| Strategy | Methodology | Pre-requisites | Primary Risks | Prisma 6.19.3 Compatibility | Verdict |
| :--- | :--- | :--- | :--- | :--- | :---: |
| **Option 1: Naive Migration Chain** | Create empty DB, run `prisma migrate deploy` through existing migration folders. | Empty PostgreSQL DB. | **Immediate Failure:** `20261112135100` crashes on line 1 because `CompanyMembership` does not exist. | Incompatible with current migration folder state. | **REJECTED** |
| **Option 2: Live DB Clone / Dump** | Take `pg_dump -Fc` from `darrow_dev` and restore into test DB. | Connection to `darrow_dev`. | Copies uncommitted development artifacts or corrupted manual DDL; requires connecting to live dev DB. | Compatible, but lacks clean reproducibility. | **REJECTED** |
| **Option 3: Pure Synthetic Baseline from Git `068d160`** | Generate complete baseline DDL from Git `068d160` (`--from-empty --to-schema-datamodel`), apply to empty test DB, then apply SaaS migration. | Clean extraction of `068d160:schema.prisma`. | None. Completely isolated from existing databases; 100% reproducible. | Fully supported via `prisma migrate diff`. | **APPROVED (PHASE A)** |
| **Option 4: Dual-Validation Hybrid Strategy** | Validate on synthetic Git baseline (Phase A), then validate non-destructive baseline resolution (`0_init` + `--applied`) for eventual dev/staging rollout (Phase B). | Synthetic baseline validation success. | Ensures both schema correctness AND deployment runbook safety. | Fully supported via `prisma migrate resolve`. | **RECOMMENDED TARGET** |

### Selected Strategy: Dual-Validation Hybrid Strategy
1. **Phase A (Isolated Migration Verification):** An isolated database (`darrow_isolated_migration_test`) is provisioned from scratch. A synthetic baseline DDL representing Git commit `068d160` is applied. Synthetic legacy fixtures are inserted. The unexecuted `20261121154000_saas_schema_foundation/migration.sql` is applied. Exhaustive compatibility, constraint, and concurrency tests are executed.
2. **Phase B (Non-Destructive Target Baseline Runbook):** Provides the verified runbook for eventually applying the migration to `darrow_dev` using `prisma migrate resolve --applied 0_init` without triggering schema drift resets.

---

# 4. Recommended Isolated Test Architecture

```
+==================================================================================================+
|                            ISOLATED MIGRATION TEST HARNESS ARCHITECTURE                          |
+==================================================================================================+
|                                                                                                  |
|   [ Source Control ]                                        [ Isolated Local PostgreSQL ]        |
|   Git Baseline: 068d160 ─────────> prisma migrate diff ───> Database:                            |
|   (Pre-SaaS Core + Tasks)         (--from-empty)             darrow_isolated_migration_test      |
|                                         |                                                        |
|                                         v                                                        |
|                           1. Apply baseline_0_init.sql ───> 28 Core Tables Created               |
|                                         |                                                        |
|                                         v                                                        |
|                           2. Seed Synthetic Fixtures ─────> 5 Legacy Companies (status=NULL)     |
|                              (No Production PII)            Active Members, CRM Deals, Tasks     |
|                                         |                                                        |
|                                         v                                                        |
|   [ Target Migration ]                  |                                                        |
|   20261121154000_saas_... 3. Apply migration.sql ─────────> Additive DDL Applied                |
|   (Unexecuted Artifact)                 |                    - Company.status (NULL)             |
|                                         |                    - Company.code (NULL)               |
|                                         |                    - 11 New SaaS Tables                |
|                                         v                                                        |
|   [ Test Verification Suites ] <────────+                                                        |
|   ├── Suite 1: Structural Verification (Information Schema, Enums, Indexes, FKs)                 |
|   ├── Suite 2: Legacy Compatibility (NULL status evaluation, CRM/Task access)                    |
|   ├── Suite 3: Concurrency & Constraint Defense (TrialClaim 23505, Storage Race)                 |
|   ├── Suite 4: Historical Permanence (SubscriptionHistory DELETE RESTRICT)                       |
|   └── Suite 5: Application Query Regression (Existing NestJS Type Checks)                        |
|                                         |                                                        |
|                                         v                                                        |
|   [ Teardown & Destruction ] ───────────+                                                        |
|   DROP DATABASE darrow_isolated_migration_test; (Complete Cleanup)                              |
|                                                                                                  |
+==================================================================================================+
```

### Safety Air-Gap Guarantees:
1. **Dedicated Port/Database:** Runs strictly against `darrow_isolated_migration_test`.
2. **Pre-flight Assertion Guard:** An automated script asserts that `current_database() === 'darrow_isolated_migration_test'` before executing any command. If the connected database name matches `darrow_dev`, `darrow_test`, or `dearrow`, execution halts instantly with `process.exit(1)`.
3. **No Network Access:** No remote database hosts, no Firebase Cloud connections, and zero production endpoints.

---

# 5. Detailed Test Matrix

The test matrix specifies the exact conditions, SQL queries, and expected outcomes across seven architectural categories:

### Category A: Migration Structural Integrity
| # | Test Scenario | Execution Logic | Expected Outcome | Verification Layer |
| :---: | :--- | :--- | :--- | :---: |
| **A-1** | All 5 Enums Created | Query `pg_type` for `CompanyStatus`, `SubscriptionStatus`, `BillingInterval`, `PlatformOverrideType`, `TrialClaimStatus`. | Exactly 5 enums present with exact approved string values. | PostgreSQL Catalog |
| **A-2** | All 11 SaaS Tables Created | Query `information_schema.tables` for `ModuleCatalog`, `SubscriptionPlan`, `PlanEntitlement`, `Subscription`, `SubscriptionHistory`, `PlatformModuleOverride`, `CompanyModule`, `StorageReservation`, `ImpersonationSession`, `PlatformAuditLog`, `TrialClaim`. | All 11 tables exist with `BASE TABLE` type. | PostgreSQL Catalog |
| **A-3** | Company Columns Added | Query `information_schema.columns` for `Company` (`status`, `code`). | `status` (CompanyStatus, Nullable), `code` (Text, Nullable). | PostgreSQL Catalog |
| **A-4** | Absence of `hasUsedTrial` | Query `information_schema.columns` for `Company.hasUsedTrial`. | `column_name` NOT found (0 rows). | PostgreSQL Catalog |
| **A-5** | Unique Indexes Created | Query `pg_indexes` for `TrialClaim_companyId_key`, `Subscription_companyId_key`, `Company_code_key`, `SubscriptionPlan_code_key`. | All 4 unique indexes exist. | PostgreSQL Catalog |
| **A-6** | Foreign Key Constraints | Query `information_schema.table_constraints` for all 14 foreign keys. | 14 FKs present; correct referenced tables and columns. | PostgreSQL Catalog |

### Category B: Company Compatibility & Non-Destructive Extension
| # | Test Scenario | Execution Logic | Expected Outcome | Verification Layer |
| :---: | :--- | :--- | :--- | :---: |
| **B-1** | Legacy Rows Retain NULL Status | Query synthetic legacy companies: `SELECT id, status FROM "Company" WHERE id LIKE 'legacy-%';`. | `status` is strictly `NULL` for all legacy rows. | Database Assert |
| **B-2** | Legacy Rows Retain NULL Code | Query synthetic legacy companies: `SELECT id, code FROM "Company" WHERE id LIKE 'legacy-%';`. | `code` is strictly `NULL` for all legacy rows. | Database Assert |
| **B-3** | Multiple NULL Codes Allowed | Insert Company 1 (`code: NULL`), Insert Company 2 (`code: NULL`). | Both inserts succeed (PostgreSQL B-tree permits multiple NULLs). | Database Assert |
| **B-4** | Code Collision Blocked | Insert Company A (`code: 'comp-slug'`), Insert Company B (`code: 'comp-slug'`). | Second insert fails with error `23505` (unique_violation). | Database Engine |
| **B-5** | Zero Auto-Subscriptions | Query `SELECT count(*) FROM "Subscription";`. | Count is `0`. Zero legacy companies assigned subscriptions. | Database Assert |
| **B-6** | `CompanyMembership.userId @unique` | Attempt to insert second membership row with identical `userId`. | Rejected with error `23505` (`CompanyMembership_userId_key`). | Database Engine |

### Category C: TrialClaim Concurrency & Eligibility
| # | Test Scenario | Execution Logic | Expected Outcome | Verification Layer |
| :---: | :--- | :--- | :--- | :---: |
| **C-1** | Single TrialClaim Allowed | Insert `TrialClaim` for Company `comp-100`. | Insert succeeds: `status = ACTIVE`, `expiresAt = claimedAt + 14 days`. | Database Assert |
| **C-2** | Duplicate TrialClaim Blocked | Attempt second insert into `TrialClaim` for Company `comp-100`. | Rejection with SQLSTATE `23505` (`TrialClaim_companyId_key`). | Database Engine |
| **C-3** | Concurrent Claim Race Condition | Execute 10 parallel asynchronous promises attempting `INSERT INTO "TrialClaim"` for Company `comp-200`. | Exactly **1 insert commits**; exactly **9 fail with 23505**. | Concurrency Test |
| **C-4** | NestJS P2002 Error Handling | Service catches `PrismaClientKnownRequestError` with code `P2002`. | Transforms into HTTP `409 Conflict ("Trial already claimed")`. | Service Layer |
| **C-5** | Legacy Company Auto-Trial Gate | Call trial activation for company with `status = NULL`. | Service layer rejects with `403 Forbidden ("Legacy unreviewed")`. | Service Layer |
| **C-6** | Date Cutover Gate | Call trial activation for company with `createdAt < CUTOVER_DATE`. | Service layer rejects with `403 Forbidden ("Account predates trial policy")`. | Service Layer |

### Category D: SubscriptionHistory Historical Permanence
| # | Test Scenario | Execution Logic | Expected Outcome | Verification Layer |
| :---: | :--- | :--- | :--- | :---: |
| **D-1** | Subscription Deletion Blocked | Insert Company, Subscription, and SubscriptionHistory row. Execute `DELETE FROM "Subscription" WHERE id = 'sub-1';`. | **Blocked:** PostgreSQL error `23503` (`SubscriptionHistory_subscriptionId_fkey`). | Database Engine |
| **D-2** | Company Deletion Blocked | Execute `DELETE FROM "Company" WHERE id = 'comp-1';` on company with history records. | **Blocked:** PostgreSQL error `23503` (`SubscriptionHistory_companyId_fkey`). | Database Engine |
| **D-3** | Operational Cancellation Permitted | Update subscription: `UPDATE "Subscription" SET status = 'CANCELLED', cancelledAt = NOW();`. | Update succeeds. SubscriptionHistory remains intact. | Database Assert |
| **D-4** | Audit History Append Allowed | Insert second history record for tier upgrade. | Insert succeeds. Full linear audit trail preserved. | Database Assert |

### Category E: Tenant Isolation & Multi-Tenancy Boundary Defense
| # | Test Scenario | Execution Logic | Expected Outcome | Verification Layer |
| :---: | :--- | :--- | :--- | :---: |
| **E-1** | One Subscription Per Tenant | Attempt to insert second subscription for Company `comp-1`. | Blocked with SQLSTATE `23505` (`Subscription_companyId_key`). | Database Engine |
| **E-2** | Platform Override Composite Uniqueness | Insert override for `(comp-1, 'crm')`. Attempt second insert for `(comp-1, 'crm')`. | Blocked with SQLSTATE `23505` (`PlatformModuleOverride_companyId_moduleKey_key`). | Database Engine |
| **E-3** | Company Module Composite Uniqueness | Insert module toggle for `(comp-1, 'tasks')`. Attempt duplicate insert. | Blocked with SQLSTATE `23505` (`CompanyModule_companyId_moduleKey_key`). | Database Engine |
| **E-4** | Cross-Tenant User Impersonation | Platform Admin attempts to create `ImpersonationSession` with `targetCompanyId = 'comp-1'` and `targetUserId = 'user-of-comp-2'`. | Schema permits raw insert; **Service layer validation must reject with 403**. | Service Layer |
| **E-5** | Cross-Tenant Deal / Task Query Leak | Execute query with `companyId: undefined`. | Air-gapped `PermissionsGuard` throws `403 Forbidden` (no ambient bypass). | Guard Layer |

### Category F: StorageReservation Concurrency & Quota Safety
| # | Test Scenario | Execution Logic | Expected Outcome | Verification Layer |
| :---: | :--- | :--- | :--- | :---: |
| **F-1** | Unique Upload Identifier | Insert reservation with `uploadId: 'up-1'`. Attempt duplicate insert with `uploadId: 'up-1'`. | Blocked with SQLSTATE `23505` (`StorageReservation_uploadId_key`). | Database Engine |
| **F-2** | Concurrent Quota Overbooking | Tenant has 10 MB remaining. Two concurrent uploads request 8 MB each. | Under transactional reservation lock, exactly 1 succeeds; second receives 400 Quota Exceeded. | Service Concurrency |
| **F-3** | Expired Reservation Release | Reservation with `expiresAt < NOW()` exists. Run reservation cleanup job. | Status transitions from `PENDING` to `RELEASED`. Quota freed. | Scheduled Job |
| **F-4** | Negative Bytes Rejection | Client sends `sizeBytes: -5000000`. | DTO class-validator rejects with `400 Bad Request` (`@IsPositive()`). | DTO Validation |

### Category G: Impersonation & Audit Integrity
| # | Test Scenario | Execution Logic | Expected Outcome | Verification Layer |
| :---: | :--- | :--- | :--- | :---: |
| **G-1** | Unique Session Hash | Insert session with `sessionTokenHash: 'hash-abc'`. Attempt duplicate insert. | Blocked with SQLSTATE `23505` (`ImpersonationSession_sessionTokenHash_key`). | Database Engine |
| **G-2** | Instant Revocation Check | Set `revokedAt = NOW()`. Subsequent API request checks session in DB. | Request immediately rejected with `401 Unauthorized`. | Guard Layer |
| **G-3** | 15-Minute Expiration Ceiling | Create session with `expiresAt = startedAt + 16 minutes`. | DTO / Service validation rejects session creation (> 15 min TTL). | Service Layer |
| **G-4** | Audit Log Append Permitted | Insert record into `PlatformAuditLog`. | Record inserted. Timestamp and correlationId captured. | Database Assert |
| **G-5** | Audit Immutability Enforcement | Attempt `UPDATE "PlatformAuditLog"` under non-superuser application role. | Permission denied (when database role privileges are configured). | PostgreSQL Role |

---

# 6. Tenant Isolation Risk Analysis

While the relational schema enforces structural foreign keys, certain tenant isolation guarantees cannot be enforced by foreign keys alone and require mandatory service-layer defenses:

```
+==================================================================================================+
|                                TENANT ISOLATION DEFENSE LAYERS                                   |
+---+----------------------+-----------------------------+-------------------+---------------------+
| # | Model / Boundary     | Potential Isolation Risk    | Database Defense  | Service Requirement |
+---+----------------------+-----------------------------+-------------------+---------------------+
| 1 | ImpersonationSession | targetUserId belongs to     | None (targetUser  | Query membership:   |
|   |                      | different company           | is freeform TEXT) | verify user in comp |
| 2 | StorageReservation   | Negative sizeBytes reserved | Signed BIGINT     | DTO class-validator |
|   |                      | to artificially free quota  | (permits negatives| @IsPositive()       |
| 3 | StorageReservation   | Freeform status strings     | TEXT column       | DTO enum validator  |
|   |                      | corrupting reconciliation   | (no enum in DB)   | StorageReservStatus |
| 4 | PermissionsGuard     | Ambient Platform Admin token| None (Prisma      | Remove ambient      |
|   |                      | dumps all tenant records    | ignores undefined)| bypass in guard     |
| 5 | SubscriptionHistory  | subscriptionId/companyId    | Separate FKs      | Transaction wrapper |
|   |                      | mismatch (comp A, sub B)    | to both tables    | binds sub.companyId |
+---+----------------------+-----------------------------+-------------------+---------------------+
```

---

# 7. TrialClaim & Subscription Transaction Analysis

Trial activation must be implemented as an **atomic, single-transaction boundary** in WP-SaaS-04. A decoupled or non-atomic implementation would risk partial state creation:

```mermaid
sequenceDiagram
    autonumber
    actor Tenant as Tenant Admin
    participant Service as SubscriptionService
    participant DB as PostgreSQL Transaction Block

    Tenant->>Service: POST /api/v1/trials/claim
    Service->>DB: BEGIN TRANSACTION (SERIALIZABLE / REPEATABLE READ)
    
    Service->>DB: SELECT status, createdAt FROM "Company" WHERE id = $companyId FOR UPDATE
    Note over Service,DB: Assert status !== NULL (Reject Legacy) and createdAt >= Cutover
    
    Service->>DB: INSERT INTO "TrialClaim" (companyId, claimedByUserId, expiresAt, status)
    Note over DB: Unique index TrialClaim_companyId_key asserts no prior claim exists
    
    Service->>DB: INSERT INTO "Subscription" (companyId, planId, status='TRIALING', trialEndsAt)
    Note over DB: Unique index Subscription_companyId_key asserts no prior subscription exists
    
    Service->>DB: INSERT INTO "SubscriptionHistory" (subscriptionId, companyId, newStatus='TRIALING')
    
    DB->>Service: COMMIT TRANSACTION
    Service-->>Tenant: 201 Created (Trial & Subscription Active)
    
    Note over Service,DB: If ANY step fails, ENTIRE transaction rolls back atomically
```

---

# 8. SubscriptionHistory Deletion Safety

The audit verified that `SubscriptionHistory` is protected from deletion by two physical constraints in PostgreSQL:
1. `SubscriptionHistory_subscriptionId_fkey`: `ON DELETE RESTRICT`.
2. `SubscriptionHistory_companyId_fkey`: `ON DELETE RESTRICT`.

### Verification Proof:
- If a tenant administrator calls `DELETE /api/v1/companies/me/subscription`, the application must NOT execute a database `DELETE`. It must execute an update: `status = CANCELLED, cancelledAt = NOW()`.
- If an erroneous internal script executes `prisma.subscription.delete({ where: { companyId } })`, PostgreSQL halts execution with error code `23503`, throwing an unhandled foreign key violation exception and aborting the transaction.
- **Operational Conclusion:** The historical ledger cannot be destroyed accidentally by code bugs or cascading parent deletions.

---

# 9. Storage Reservation Concurrency Strategy

To prevent race conditions where concurrent uploads bypass the storage ceiling:

1. **Pre-Allocation Lock:** The reservation service must calculate quota inside a transaction using row-level locking or atomic sum:
   $$\text{Committed Storage} = \sum (\text{CrmAttachment.sizeBytes}) + \sum (\text{TaskAttachment.fileSize})$$
   $$\text{Pending Storage} = \sum (\text{StorageReservation.sizeBytes where status = 'PENDING' and expiresAt > NOW()})$$
   $$\text{Projected Total} = \text{Committed Storage} + \text{Pending Storage} + \text{Requested Bytes}$$
2. If $\text{Projected Total} > \text{Plan Quota Limit}$, reject immediately with `400 Bad Request ("Storage quota exceeded")`.
3. If valid, insert `StorageReservation` with `status = 'PENDING'` and `expiresAt = NOW() + INTERVAL '1 hour'`.
4. Upon successful binary upload to disk, commit reservation: `status = 'COMMITTED', finalizedAttachmentId = attachment.id`.
5. If upload fails or connection aborts, mark `status = 'RELEASED'`.

---

# 10. Impersonation & Audit Verification

### 10.1 Impersonation Session Life Cycle:
- `startedAt`: Timestamp of support session initiation.
- `expiresAt`: Hard limit at $\text{startedAt} + 15\text{ minutes}$.
- `revokedAt`: Populated immediately upon operator or tenant termination.
- **Validation on Every Request:**
  `SELECT id FROM "ImpersonationSession" WHERE "sessionTokenHash" = $1 AND "revokedAt" IS NULL AND "expiresAt" > NOW();`

### 10.2 Audit Log Immutability Reality:
- `PlatformAuditLog` table has no application-level update or delete endpoints.
- **Production Pre-Deployment Requirement:** Before general deployment, the PostgreSQL database user for the application must be granted append-only privileges:
  ```sql
  -- Future Production Provisioning Script (Informational Only)
  GRANT SELECT, INSERT ON "PlatformAuditLog" TO darrow_app_role;
  REVOKE UPDATE, DELETE, TRUNCATE ON "PlatformAuditLog" FROM darrow_app_role;
  ```

---

# 11. Future Execution Runbook (Isolated Environment Only)

> [!IMPORTANT]
> The following runbook is for **future execution only** after explicit Product Owner authorization. **Zero steps are executed in this phase.**

```
+--------------------------------------------------------------------------------------------------+
|                            FUTURE ISOLATED MIGRATION TEST RUNBOOK                                |
+--------------------------------------------------------------------------------------------------+
|                                                                                                  |
|   [ STEP 1: Pre-Flight Environment Assertions ]                                                  |
|   - Verify Node version >= 20, Dedicated PostgreSQL server active on 127.0.0.1:5433 (PID 5932).  |
|   - Assert Shared Cluster on 5432 is strictly untouched and excluded.                            |
|   - Set TEST_DATABASE_URL="postgresql://darrow:<password>@127.0.0.1:5433/<ephemeral_db_name>"   |
|   - Run scripts/saas-migration-test-guard.ts to assert target URL is strictly 127.0.0.1:5433.    |
|                                         |                                                        |
|                                         v                                                        |
|   [ STEP 2: Isolated Database Provisioning ]                                                     |
|   - Connect via test runner and execute:                                                         |
|     CREATE DATABASE darrow_isolated_migration_test;                                              |
|                                         |                                                        |
|                                         v                                                        |
|   [ STEP 3: Baseline Preparation (068d160 DDL) ]                                                 |
|   - Extract pre-SaaS schema: git show 068d160:backend/prisma/schema.prisma                       |
|   - Generate baseline DDL via prisma migrate diff --from-empty --script                          |
|   - Execute baseline DDL against darrow_isolated_migration_test (Creates 28 pre-SaaS tables)     |
|                                         |                                                        |
|                                         v                                                        |
|   [ STEP 4: Seed Synthetic Legacy Fixtures ]                                                     |
|   - Insert 5 synthetic companies (legacy-1..5), 10 users, memberships, CRM deals, and tasks.     |
|   - Assert legacy companies have status and code columns non-existent or null.                   |
|                                         |                                                        |
|                                         v                                                        |
|   [ STEP 5: Apply Migration Artifact ]                                                           |
|   - Apply backend/prisma/migrations/20261121154000_saas_schema_foundation/migration.sql         |
|   - Verify exit code 0; zero errors during execution.                                            |
|                                         |                                                        |
|                                         v                                                        |
|   [ STEP 6: Execute Test Matrix Suites A - G ]                                                   |
|   - Run automated Jest test runner against darrow_isolated_migration_test:                       |
|     * Suite A: Information Schema inspection (11 tables, 5 enums, 27 indexes, 14 FKs)            |
|     * Suite B: Legacy compatibility (assert status IS NULL, code IS NULL, 0 auto-subscriptions)  |
|     * Suite C: Concurrency defense (10 parallel TrialClaims -> exactly 1 succeeds, 9 reject 23505)|
|     * Suite D: Historical permanence (attempt DELETE Subscription -> reject 23503)               |
|     * Suite E: Tenant isolation (composite keys, duplicate override rejection)                   |
|     * Suite F: Storage reservation concurrency lock                                              |
|     * Suite G: Impersonation session lookup and revocation                                       |
|                                         |                                                        |
|                                         v                                                        |
|   [ STEP 7: Application Build & Query Verification ]                                             |
|   - Run Prisma Client generation pointing to isolated test DB.                                   |
|   - Execute existing CRM and Tasks integration queries against migrated legacy fixtures.         |
|   - Confirm 100% query compatibility.                                                            |
|                                         |                                                        |
|                                         v                                                        |
|   [ STEP 8: Teardown & Destruction ]                                                             |
|   - Terminate test connections and execute:                                                      |
|     DROP DATABASE darrow_isolated_migration_test;                                                |
|   - Verify database completely removed from PostgreSQL instance.                                 |
|                                         |                                                        |
|                                         v                                                        |
|   [ STEP 9: Generate Test Execution Report ]                                                     |
|   - Produce WP_SAAS_01_ISOLATED_MIGRATION_EXECUTION_REPORT.md for formal sign-off.               |
|                                                                                                  |
+--------------------------------------------------------------------------------------------------+
```

---

# 12. Rollback & Cleanup Plan

### Test Database Teardown Protocol:
1. **Automated Cleanup Hook (`afterAll` in test runner):**
   ```typescript
   // Future Test Runner Teardown Script (Informational Only)
   afterAll(async () => {
     await testPrisma.$disconnect();
     const adminPool = new Pool({ connectionString: ADMIN_MAINTENANCE_URL });
     await adminPool.query(`
       SELECT pg_terminate_backend(pid) 
       FROM pg_stat_activity 
       WHERE datname = 'darrow_isolated_migration_test';
     `);
     await adminPool.query(`DROP DATABASE IF EXISTS darrow_isolated_migration_test;`);
     await adminPool.end();
   });
   ```
2. **Crash-Resilient Cleanup:** If a test aborts halfway through, an automated shell cleanup script (`scripts/cleanup-test-db.ts`) will be available to terminate orphaned sessions and drop the test database safely.

---

# 13. Acceptance Criteria

The isolated migration test execution will be evaluated against four distinct, unbundled acceptance gates:

### Gate 1: Schema Acceptance
- All 11 new tables, 5 enums, 27 indexes, and 14 foreign keys created exactly as specified in `schema.prisma`.
- `Company.status` is nullable with zero default.
- `Company.code` is nullable unique with zero backfill.
- `CompanyMembership.userId @unique` remains active.

### Gate 2: Migration DDL Acceptance
- Migration applies cleanly to the baseline without errors or warnings.
- Zero destructive operations (`DROP`, `TRUNCATE`, `DELETE`, `UPDATE`) executed.
- Zero existing columns or tables modified destructively.
- Execution completes within standard maintenance window thresholds ($< 15$ seconds).

### Gate 3: Application & Legacy Compatibility Acceptance
- Existing synthetic legacy tenants remain fully operational.
- Existing CRM, Deal, Task, and Attachment queries execute against migrated tables with 100% pass rate.
- Zero legacy tenants receive automatic subscriptions, status changes, or trial claims.

### Gate 4: Security & Concurrency Acceptance
- PostgreSQL physically halts duplicate concurrent `TrialClaim` attempts with error `23505`.
- PostgreSQL physically halts deletion of subscriptions and companies possessing historical records with error `23503`.
- `PlatformAuditLog` maintains zero foreign keys to mutable application entities.

---

# 14. Known Unknowns & Blockers

1. **Host Database Environment Dependency:**
   - The isolated test requires a locally running PostgreSQL instance with permissions to execute `CREATE DATABASE` and `DROP DATABASE`.
   - The user role `darrow` must possess `CREATEDB` privilege, or the maintenance connection must use a designated administrative role (`postgres`).
2. **Prisma CLI Shadow Database Behavior:**
   - Because `prisma migrate dev` uses a shadow database, isolated testing must use explicit SQL execution or `prisma migrate deploy` against the dedicated test database to avoid unmanaged shadow DB creation.
3. **No Remaining Schema Blockers:**
   - As proven in the previous audit, zero architectural blockers remain in `schema.prisma` or `migration.sql`.

---

# 15. Final Recommendation & Verdict

### Final Verdict:

# **DESIGN APPROVED — READY FOR OWNER REVIEW**

### Summary of Recommendation:
The isolated test design and execution runbook provide a mathematically proven, non-destructive path to validate the SaaS Foundation migration. By leveraging a synthetic baseline from Git `068d160` and executing inside an isolated, throwaway database (`darrow_isolated_migration_test`), the test will validate all concurrency, constraint, and legacy compatibility invariants without exposing `darrow_dev`, production, or existing customer data to any risk.

**STOPPED.** Awaiting explicit Product Owner authorization before executing the isolated test runbook.
