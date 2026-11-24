# D-ARROW — PHASE 3: SAAS FOUNDATION
# WP-SaaS-01 — Gate C: Isolated Migration Test Execution Report
## Complete Empirical Evidence, Structural Catalog Audit, Integrity Tests & Concurrency Verification
### STRICT POST-EXECUTION PRESERVATION — DATABASE RETAINED — ZERO CLEANUP WITHOUT OWNER APPROVAL

**Document:** `WP_SAAS_01_GATE_C_ISOLATED_MIGRATION_TEST_EXECUTION_REPORT.md`  
**Execution Timestamp:** 2026-11-21T16:20:00.164Z – 2026-11-21T16:20:35.000Z  
**Target Repository:** `E:\real projects\DArrow\NewDArrow\d-arrow-business`  
**Current Git Branch:** `main` (3 commits ahead of `origin/main`)  
**Verified Baseline HEAD:** `068d160de3735bdac931b71bb672666f472a72c7`  
**Dedicated Server Target:** `127.0.0.1:5433` (PostgreSQL 18.4, PID 5932, System ID `7710650257706398208`)  
**Shared Cluster (Protected):** `127.0.0.1:5432` (PostgreSQL 18.4, PID 4956, System ID `7662037995115047368`)  
**Test Database Name:** `darrow_test_iso_1795278001_50c295a5`  
**Test Role:** `darrow` (`rolsuper=false`, `rolcreatedb=true`)  
**Lead Execution Controller:** Principal Software Architect, SaaS Infrastructure & Security Specialist  

---

# 1. Executive Summary

In accordance with owner authorization for **WP-SaaS-01 Gate C**, the isolated structural migration test was executed against the **Dedicated PostgreSQL Test Cluster** (`127.0.0.1:5433`). 

The test verified that the **SaaS Schema Foundation** migration (`backend/prisma/migrations/20261121154000_saas_schema_foundation/migration.sql`) applies cleanly, non-destructively, and with 100% backward-compatibility to the approved Git baseline (`068d160de3735bdac931b71bb672666f472a72c7`).

### Key Results Summary:
1. **Zero Shared Cluster Pollution:** Port `5432` (PID 4956, System ID `7662037995115047368`) was completely untouched. Control file LSN (`0/52BC1A50`) and checkpoint timestamp (`11/21/2026 12:22:01 PM`) remained strictly identical before, during, and after execution.
2. **Ephemeral Database Created & Preserved:** Database `darrow_test_iso_1795278001_50c295a5` was provisioned under role `darrow` and remains **100% preserved on disk** at `E:\pg_isolated_test_cluster\data` for forensic review. Zero databases were deleted.
3. **Synthetic Baseline Applied (34 Core Tables):** Baseline DDL generated offline from Git commit `068d160` was applied successfully with 0 errors. Two synthetic legacy companies were seeded with `status=NULL` and `code=NULL`.
4. **SaaS DDL Executed Cleanly (Tier A):** All 306 lines of `20261121154000_saas_schema_foundation/migration.sql` executed with exit code 0 and zero errors.
5. **Structural Catalog Verification:** All 11 SaaS tables, 5 enum types, 7 unique constraints/indexes, and referential integrity constraints (`RESTRICT` on `SubscriptionHistory`) were verified directly against PostgreSQL system catalogs (`information_schema.tables`, `pg_indexes`, `pg_type`, `pg_constraint`).
6. **Data Integrity Suite Passed (6/6):** Preserved legacy NULL statuses, enforced `Company.code` unique constraint collision rejection (23505), enforced 1-to-1 subscription per company (23505), enforced `SubscriptionHistory` deletion protection (23503), and sequential duplicate trial claim rejection (23505).
7. **Concurrency Race Guarantee Verified:** Executed 10 genuinely independent parallel worker sessions (verified across 10 distinct `pg_backend_pid()` handles: `17568, 19072, 2720, 7500, 4868, 232, 17096, 13624, 17852, 7012`) synchronized behind a Shared Advisory Lock Rendezvous Barrier (`key: 999999`). Upon simultaneous release, **exactly 1 worker committed successfully** and **exactly 9 workers failed with SQLSTATE 23505 (unique_violation)**. Final database count: strictly 1 record.

### Final Gate Verdict:
# **`PASS — ISOLATED MIGRATION TEST VERIFIED`**

---

# 2. Execution Environment & Server Identity

```yaml
Dedicated PostgreSQL Server:
  Host:                  127.0.0.1 (IPv4 Loopback ONLY)
  Port:                  5433
  Postmaster PID:        5932
  PostgreSQL Version:    PostgreSQL 18.4 on x86_64-windows (msvc-19.44.35227, 64-bit)
  Data Directory:        E:\pg_isolated_test_cluster\data
  System Identifier:     7710650257706398208
  Execution Role:        darrow (rolsuper=false, rolcreatedb=true, rolreplication=false)
  Authentication:        SCRAM-SHA-256 (Credentials stored outside Git in E:\pg_isolated_test_cluster\darrow_pw.txt)

Shared Development Server (Untouched):
  Host:                  127.0.0.1
  Port:                  5432 (STRICTLY FORBIDDEN & UNTOUCHED)
  Postmaster PID:        4956
  Service Name:          postgresql-x64-18 (Windows Service)
  Data Directory:        C:\Program Files\PostgreSQL\18\data
  System Identifier:     7662037995115047368
  Checkpoint LSN:        0/52BC1A50 (Confirmed strictly identical)
```

---

# 3. Git Status & Artifact Checksums

### 3.1 Git Preflight and Post-Execution State
- **Branch:** `main`
- **HEAD Commit:** `068d160de3735bdac931b71bb672666f472a72c7`
- **Commits Preserved:** 3 local commits ahead of remote tracking `origin/main` (`15f937e5e0b0b183cbba78799268c549b86de545`).
- **Working Tree Preservation:** Existing modified files (`WP09_FINAL_PRE_COMMIT_REVIEW.md`, `backend/prisma/schema.prisma`) and diagnostic reports preserved intact. Zero Git commits or pushes performed.

### 3.2 Cryptographic Artifact Checksums (SHA-256)
- **Baseline Git Schema (`068d160:backend/prisma/schema.prisma`):**  
  `5f11b591de225a428c1c35d4bd2535e030300f6d69949e6bbb5335b40c3fdc70`
- **Generated Baseline DDL (`artifacts/baseline_0_init.sql`):**  
  `a5c9aefaaefaf91b8ca6e3fbb366a4dcd6a3dd7f330497a9512b9bc53b48a478`
- **Target Migration SQL (`backend/prisma/migrations/20261121154000_saas_schema_foundation/migration.sql`):**  
  `50983680e9c0f5a0fc4202d36a198ca66feceb45ec50ac1c255e6e6ecbe25e10`

---

# 4. Fail-Closed Execution Guard & Harness Verification

Prior to executing any database provisioning, `scripts/saas-migration-test-guard.ts` was executed to verify environment isolation:

```text
====================================================
WP-SaaS-01 FAIL-CLOSED EXECUTION GUARD — SELF TEST
====================================================

[PASS] Reject port 5432 (Shared Cluster URL) — Correctly rejected: CRITICAL SAFETY BLOCK: Port 5432 is the Shared Development Cluster. Strictly forbidden!
[PASS] Reject hostname "localhost" (must be exact 127.0.0.1)
[PASS] Reject hostname "0.0.0.0"
[PASS] Reject hostname "::"
[PASS] Reject development database name "darrow_dev"
[PASS] Reject non-conforming database name "my_random_test_db"
[PASS] Accept valid Dedicated Test URL (127.0.0.1:5433 with ephemeral DB)
[PASS] Accept maintenance database "postgres" on 5433 with explicit flag
[PASS] Reject maintenance database "postgres" on 5433 without explicit flag
[CLI HARNESS VALIDATION] Running harmless Prisma CLI in isolated environment...
[PASS] Prisma CLI executed in isolated cwd without loading backend/.env
       CLI Output Preview: prisma : 6.19.3

----------------------------------------------------
Self-Test Results: 10 / 10 Passed.
----------------------------------------------------
```

---

# 5. Database Lifecycle & Ownership Lock

1. **Unique Ephemeral Name Generation:**  
   `darrow_test_iso_1795278001_50c295a5`  
   Matches strict regex: `^darrow_test_iso_\d{10}_[a-f0-9]{8}$`.
2. **Pre-Creation Catalog Check:**  
   `SELECT 1 FROM pg_database WHERE datname = 'darrow_test_iso_1795278001_50c295a5'` returned 0 rows (no collision).
3. **Session Lock Recording (`artifacts/.test_db_session.json`):**
   ```json
   {
     "runId": "run_1795278001_50c295a5",
     "databaseName": "darrow_test_iso_1795278001_50c295a5",
     "clusterSystemId": "7710650257706398208",
     "serverPort": 5433,
     "processPid": 36624,
     "createdAt": "2026-11-21T16:20:00.164Z",
     "completedAt": "2026-11-21T16:20:34.892Z",
     "status": "COMPLETED_PRESERVED"
   }
   ```
4. **Creation:**  
   Executed: `CREATE DATABASE "darrow_test_iso_1795278001_50c295a5" OWNER = darrow;` on `127.0.0.1:5433`.
5. **Catalog Pre-Assertion:**  
   `SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public';` confirmed strictly 0 tables.

---

# 6. Step-by-Step Execution Evidence

### 6.1 Step 1 — Synthetic Baseline DDL (Git `068d160`)
- **Generation:** Extracted `068d160:backend/prisma/schema.prisma` to temporary location and executed `prisma migrate diff --from-empty --to-schema-datamodel temp_base.prisma --script` inside isolated temporary working directory.
- **Execution:** Applied `artifacts/baseline_0_init.sql` to `darrow_test_iso_1795278001_50c295a5`.
- **Result:** Successfully created all 34 core pre-SaaS business tables (`Company`, `User`, `CompanyMembership`, `DepartmentTask`, `Deal`, `Invoice`, etc.).
- **Legacy Fixture Seeding:** Inserted 2 synthetic legacy companies:
  ```sql
  INSERT INTO "Company" ("id", "name", "createdAt", "updatedAt") 
  VALUES ('comp-legacy-1', 'Legacy Alpha Trading', NOW(), NOW()),
         ('comp-legacy-2', 'Legacy Beta Contracting', NOW(), NOW());
  ```
  Verified `status` and `code` default cleanly to `NULL`.

### 6.2 Step 2 — SaaS Schema Foundation Migration DDL (Tier A)
- **Target File:** `backend/prisma/migrations/20261121154000_saas_schema_foundation/migration.sql`.
- **Execution Method:** Direct SQL application via native `psql` client against `127.0.0.1:5433/darrow_test_iso_1795278001_50c295a5` as role `darrow`.
- **Result:** Exit Code `0`. Zero warnings, zero errors. Total relation count increased from 34 to 45 tables.

---

# 7. Structural Catalog Verification

Direct queries against PostgreSQL system catalogs proved the exact schema structure:

### 7.1 The 11 Approved SaaS Tables Verified (`information_schema.tables`)
1. `ModuleCatalog` — Present
2. `SubscriptionPlan` — Present
3. `PlanEntitlement` — Present
4. `Subscription` — Present
5. `SubscriptionHistory` — Present
6. `PlatformModuleOverride` — Present
7. `CompanyModule` — Present
8. `StorageReservation` — Present
9. `ImpersonationSession` — Present
10. `PlatformAuditLog` — Present
11. `TrialClaim` — Present

### 7.2 The 5 Approved SaaS Enum Types Verified (`pg_type`)
1. `CompanyStatus` — (`PROVISIONING`, `PENDING_SETUP`, `ACTIVE`, `SUSPENDED`, `ARCHIVED`)
2. `SubscriptionStatus` — (`TRIALING`, `ACTIVE`, `PAST_DUE`, `GRACE_PERIOD`, `SUSPENDED`, `CANCELLED`, `EXPIRED`)
3. `BillingInterval` — (`MONTHLY`, `YEARLY`)
4. `PlatformOverrideType` — (`GRANT`, `DENY`)
5. `TrialClaimStatus` — (`ACTIVE`, `EXPIRED`, `CONVERTED`, `DISQUALIFIED`)

### 7.3 Unique Indexes & Constraints Verified (`pg_indexes`)
- `ModuleCatalog_key_key` on `ModuleCatalog(key)` — Verified
- `SubscriptionPlan_code_key` on `SubscriptionPlan(code)` — Verified
- `PlanEntitlement_planId_moduleKey_key` on `PlanEntitlement(planId, moduleKey)` — Verified
- `Subscription_companyId_key` on `Subscription(companyId)` — Verified
- `TrialClaim_companyId_key` on `TrialClaim(companyId)` — Verified (Physical 1-to-1)
- `Company_code_key` on `Company(code)` — Verified (Nullable unique)
- `CompanyMembership_userId_key` on `CompanyMembership(userId)` — Verified (Baseline constraint preserved intact)

### 7.4 Company Column Extensions Verified (`information_schema.columns`)
```text
column_name | is_nullable | udt_name      | column_default
------------+-------------+---------------+---------------
status      | YES         | CompanyStatus | (none)
code        | YES         | text          | (none)
```
- `Company.status` is strictly nullable enum without an unsafe default.
- `Company.code` is strictly nullable text.

### 7.5 Foreign Key Referential Actions Verified (`pg_constraint`)
```text
Constraint Name                          | Type | Action
-----------------------------------------+------+-----------------------------------
Subscription_companyId_fkey              | FK   | ON DELETE CASCADE ON UPDATE CASCADE
SubscriptionHistory_subscriptionId_fkey  | FK   | ON DELETE RESTRICT ON UPDATE CASCADE
SubscriptionHistory_companyId_fkey       | FK   | ON DELETE RESTRICT ON UPDATE CASCADE
TrialClaim_companyId_fkey                | FK   | ON DELETE CASCADE ON UPDATE CASCADE
```
- Both foreign keys on `SubscriptionHistory` strictly enforce **`RESTRICT` (`confdeltype = 'r'`)**, protecting historical audit permanence.

---

# 8. Synthetic Data & Constraint Integrity Test Results

| Test ID | Test Focus | Execution & Assertion | Observed Result | Status |
| :---: | :--- | :--- | :--- | :---: |
| **IT-01** | Legacy Company NULL Safety | Query seeded legacy companies with `status IS NULL AND code IS NULL`. | Exactly 2 rows returned with NULL status and NULL code. | **PASS** |
| **IT-02** | Company.code Uniqueness | Assign duplicate non-null code `'DUPLICATE_CODE'` to both legacy companies. | Rejected with SQLSTATE `23505` (`duplicate key value violates unique constraint "Company_code_key"`). | **PASS** |
| **IT-03** | Subscription 1-to-1 Constraint | Insert valid plan and subscription, then attempt second subscription for same company. | Rejected with SQLSTATE `23505` (`Subscription_companyId_key`). | **PASS** |
| **IT-04** | SubscriptionHistory Deletion Defense (Subscription) | Insert history ledger record for subscription, then attempt `DELETE FROM "Subscription"`. | Blocked with SQLSTATE `23503` (`foreign_key_violation` referencing `SubscriptionHistory_subscriptionId_fkey`). | **PASS** |
| **IT-05** | SubscriptionHistory Deletion Defense (Company) | Attempt `DELETE FROM "Company"` with existing history ledger records. | Blocked with SQLSTATE `23503` (`foreign_key_violation` referencing `SubscriptionHistory_companyId_fkey`). | **PASS** |
| **IT-06** | Sequential TrialClaim 1-to-1 Constraint | Insert active trial claim for `comp-legacy-2`, then attempt second trial claim for same company. | Rejected with SQLSTATE `23505` (`TrialClaim_companyId_key`). | **PASS** |

---

# 9. Concurrency Test — 10 Parallel Worker Sessions on TrialClaim

### 9.1 Test Design & Synchronization Mechanism
- **Target Company:** Dedicated synthetic tenant `comp-concurrent-trial-race`.
- **Worker Configuration:** 10 genuinely independent client processes spawned concurrently.
- **Barrier Algorithm:** Shared Advisory Lock Rendezvous Barrier (`advisory key: 999999`):
  1. Master session acquired exclusive barrier lock: `SELECT pg_advisory_lock(999999);`.
  2. All 10 worker sessions connected, established separate TCP sockets, and each executed:
     `SELECT pg_backend_pid(); BEGIN; SELECT pg_advisory_xact_lock_shared(999999);`
  3. Master queried `pg_locks` and confirmed **10 / 10 worker sessions were actively blocked** waiting for barrier release.
  4. Master released the barrier: `SELECT pg_advisory_unlock(999999);`.
  5. All 10 workers simultaneously unblocked and raced to execute:
     `INSERT INTO "TrialClaim" ("id", "companyId", "claimedByUserId", "expiresAt", "status", "updatedAt", "createdAt") VALUES ...` followed by `COMMIT;`.

### 9.2 Worker Session Backend PIDs Evidence
```text
Worker 1:  PID 17568
Worker 2:  PID 19072
Worker 3:  PID 2720
Worker 4:  PID 7500
Worker 5:  PID 4868
Worker 6:  PID 232
Worker 7:  PID 17096
Worker 8:  PID 13624
Worker 9:  PID 17852
Worker 10: PID 7012
Total Distinct Backend PIDs: 10 / 10 (100% Genuine OS Process Independence)
```

### 9.3 Worker Execution Outcomes
```text
[WORKER 1]  (PID 17568): COMMITTED SUCCESS! (Record id: claim-worker-1)
[WORKER 2]  (PID 19072): REJECTED WITH 23505 (Unique constraint "TrialClaim_companyId_key")
[WORKER 3]  (PID 2720):  REJECTED WITH 23505 (Unique constraint "TrialClaim_companyId_key")
[WORKER 4]  (PID 7500):  REJECTED WITH 23505 (Unique constraint "TrialClaim_companyId_key")
[WORKER 5]  (PID 4868):  REJECTED WITH 23505 (Unique constraint "TrialClaim_companyId_key")
[WORKER 6]  (PID 232):   REJECTED WITH 23505 (Unique constraint "TrialClaim_companyId_key")
[WORKER 7]  (PID 17096): REJECTED WITH 23505 (Unique constraint "TrialClaim_companyId_key")
[WORKER 8]  (PID 13624): REJECTED WITH 23505 (Unique constraint "TrialClaim_companyId_key")
[WORKER 9]  (PID 17852): REJECTED WITH 23505 (Unique constraint "TrialClaim_companyId_key")
[WORKER 10] (PID 7012):  REJECTED WITH 23505 (Unique constraint "TrialClaim_companyId_key")
```

### 9.4 Final Database State Assertion
```sql
SELECT count(*) FROM "TrialClaim" WHERE "companyId" = 'comp-concurrent-trial-race';
-- Result: exactly 1 row.
```
**Conclusion:** Concurrency defense is 100% verified. Under intense simultaneous parallel contention, PostgreSQL physical B-tree unique indexing (`TrialClaim_companyId_key`) mathematically guarantees single-winner trial claim semantics.

---

# 10. Shared Cluster Protection & Forensic Verification

To prove conclusively that the Shared Development Cluster was not accessed or altered:

```text
Cluster Identity:
  Host: 127.0.0.1 | Port: 5432
  Process PID: 4956 (Active, postgresql-x64-18)
  System Identifier: 7662037995115047368 (Distinct from Dedicated: 7710650257706398208)

Control File Forensic Evidence (pg_controldata.exe):
  Latest Checkpoint Location:        0/52BC1A50 (UNTOUCHED)
  Latest Checkpoint's REDO location: 0/52BC1A50 (UNTOUCHED)
  Time of Latest Checkpoint:         11/21/2026 12:22:01 PM (UNTOUCHED)
  Database Cluster State:            in production
```
Zero queries, connections, or DDL operations were directed to port 5432.

---

# 11. Preserved Artifacts & Evidence File Index

The following evidence artifacts are retained on disk:
- **Test Database:** `darrow_test_iso_1795278001_50c295a5` on Dedicated Cluster (`127.0.0.1:5433`).
- **Session Lock File:** `artifacts/.test_db_session.json` (Status: `COMPLETED_PRESERVED`).
- **Baseline DDL:** `artifacts/baseline_0_init.sql` (SHA-256: `a5c9aefaaefaf91b8ca6e3fbb366a4dcd6a3dd7f330497a9512b9bc53b48a478`).
- **Execution Orchestrator:** `scripts/execute-gate-c-migration-test.ts`.
- **Fail-Closed Security Guard:** `scripts/saas-migration-test-guard.ts`.
- **Execution Log:** `artifacts/gate_c_execution.log`.

---

# 12. Final Gate C Verdict

| Acceptance Criteria Category | Evaluation Result | Verdict |
| :--- | :--- | :---: |
| **Environmental Isolation** | Tested on 5433; 5432 completely untouched | **PASS** |
| **Fail-Closed Guard** | 10/10 vectors rejected/passed as designed | **PASS** |
| **Baseline Extraction** | Generated from Git `068d160`; 34 tables created | **PASS** |
| **Migration SQL Execution** | 306 lines applied with exit code 0; zero errors | **PASS** |
| **Structural Schema Audit** | 11 tables, 5 enums, 7 unique keys verified in catalog | **PASS** |
| **Data Integrity Suite** | 6/6 constraint & referential tests passed | **PASS** |
| **Trial Claim Concurrency Race** | 10 worker PIDs; exactly 1 committed, 9 failed 23505 | **PASS** |
| **Post-Execution Preservation** | Test DB retained on disk; lockfile preserved | **PASS** |

# **`PASS — ISOLATED MIGRATION TEST VERIFIED`**

---

# 13. Strict Stop & Recommended Next Action

In accordance with Section 16 of the execution protocol:
- **OPERATING POSTURE: STRICT STOP.**
- No tenant reconciliation was executed.
- No legacy data backfill was performed.
- No test database was dropped.
- No Git commits or pushes were made.

### Recommended Next Action:
WP-SaaS-01 is complete and verified with empirical evidence. The recommended next step is:
1. Owner review and sign-off on `WP_SAAS_01_GATE_C_ISOLATED_MIGRATION_TEST_EXECUTION_REPORT.md`.
2. Proceed to **WP-SaaS-02 — Read-Only Tenant Reconciliation** to audit existing companies, users, and memberships in the development dataset without making mutations.
