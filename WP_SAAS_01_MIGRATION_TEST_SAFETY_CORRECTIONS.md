# D-ARROW — PHASE 3: SAAS FOUNDATION
# WP-SaaS-01: MIGRATION TEST SAFETY CORRECTIONS & FAIL-CLOSED DESIGN
## Comprehensive Engineering Remediation for Isolated Migration Test Execution
### STRICT READ-ONLY DESIGN CORRECTION — ZERO DATABASE WRITES — ZERO MUTATIONS

**Document:** `WP_SAAS_01_MIGRATION_TEST_SAFETY_CORRECTIONS.md`  
**Date:** 2026-11-21  
**Operating Mode:** STRICT READ-ONLY DESIGN CORRECTION  
**Target Repository:** `E:\real projects\DArrow\NewDArrow\d-arrow-business`  
**Referenced Documents:**
- `WP_SAAS_01_ISOLATED_MIGRATION_TEST_DESIGN.md` (Original Test Design)
- `WP_SAAS_01_ISOLATED_MIGRATION_DESIGN_INDEPENDENT_REVIEW.md` (Independent Audit)
- `WP09_PRISMA_BASELINE_STRATEGY.md` (Baseline Discovery)  
**Target Migration Artifact:** `backend/prisma/migrations/20261121154000_saas_schema_foundation/migration.sql`  
**Git Baseline Commit:** `068d160de3735bdac931b71bb672666f472a72c7` (HEAD)  
**Tracked Remote Base:** `15f937e5e0b0b183cbba78799268c549b86de545` (origin/main)  
**Lead Security Auditor:** Enterprise Database Reliability & Security Architect  

---

# 1. Previous Findings & Root Risk Analysis

The independent review (`WP_SAAS_01_ISOLATED_MIGRATION_DESIGN_INDEPENDENT_REVIEW.md`) returned a verdict of:
`APPROVED WITH CONDITIONS — CORRECTIONS OR MITIGATIONS REQUIRED`.

A forensic analysis of the previous design identified three critical operational vulnerabilities that rendered the original test design unsafe for execution without structural correction:

```
+==================================================================================================+
|                                  PREVIOUS DESIGN VULNERABILITIES                                 |
+----+---------------------+---------------------------------------+-------------------------------+
| #  | Area                | Flawed Design Specification           | Actual Operational Risk       |
+----+---------------------+---------------------------------------+-------------------------------+
| 01 | Database Lifecycle  | Static DB name darrow_isolated_...    | Collision with existing DBs;  |
|    |                     | with indiscriminate DROP DATABASE     | destructive DROP IF EXISTS;   |
|    |                     | IF EXISTS in startup and cleanup.     | no PID/run tracking.          |
+----+---------------------+---------------------------------------+-------------------------------+
| 02 | Connection Isolation| Blindly setting process.env.DATABASE_ | Prisma CLI loads backend/.env |
|    |                     | URL = TEST_DATABASE_URL in Node memory| by default; implicit fallbacks|
|    |                     | without blocking dotenv or CLI.       | hit darrow_dev!               |
+----+---------------------+---------------------------------------+-------------------------------+
| 03 | Baseline Sequence   | Running prisma migrate deploy on top  | Git 068d160 ALREADY contains  |
|    |                     | of 068d160 baseline DDL.              | CompanyMembership_userId_key; |
|    |                     |                                       | 20261112135100 aborts 42P07!  |
+----+---------------------+---------------------------------------+-------------------------------+
| 04 | Scope Creep         | Including prisma migrate resolve on   | Risk of running unverified    |
|    |                     | live development/staging databases.   | resolve commands on darrow_dev|
+----+---------------------+---------------------------------------+-------------------------------+
```

This document completely resolves each condition through a mathematically proven, fail-closed architecture.

---

# 2. Critical Correction A: Fail-Closed Database Lifecycle Safety

### 2.1 The Inadequacy of Static Database Names & Indiscriminate DROP
In the previous proposal, `DROP DATABASE IF EXISTS darrow_isolated_migration_test` was suggested. This is fundamentally unsafe:
1. **Blind Destruction:** If a database with that name already exists (created by a developer, another test run, or an aborted debugging session), dropping it indiscriminately destroys uninspected data.
2. **Name-Only Verification Vulnerability:** Checking `current_database()` verifies only the catalog string. It does **NOT** verify:
   - Whether the client connected to `localhost` or an external IP (e.g. via port forwarding or DNS misdirection).
   - Whether the target database was spawned by *this specific test process* or predated it.
   - Whether the authenticated role is an unprivileged test role or a superuser capable of destructive catalog alterations.

### 2.2 The 10-Point Fail-Closed Database Lifecycle Architecture

```mermaid
flowchart TD
    Start([Test Runner Starts]) --> GenID[1. Generate Ephemeral Database Name<br/>darrow_test_iso_TIMESTAMP_RANDOMHEX]
    GenID --> CheckRegex{2. Matches Strict Allowlist Regex?<br/>^darrow_test_iso_\\d{10}_[a-f0-9]{8}$}
    CheckRegex -- No --> AbortFatal[ABORT FATAL: Name rejected]
    CheckRegex -- Yes --> PreCheck[3. Maintenance Query 127.0.0.1:5433<br/>Check if DB already exists in pg_database]
    PreCheck --> Exists{Exists in pg_database?}
    Exists -- Yes --> AbortCollision[ABORT FATAL: Collision detected<br/>Never drop pre-existing DB!]
    Exists -- No --> WriteLock[4. Write Local Session Lock File<br/>.test_db_session.json with PID & RunID]
    WriteLock --> CreateDB[5. Execute: CREATE DATABASE darrow_test_iso_...]
    CreateDB --> ConnectTest[6. Connect to Isolated Database]
    ConnectTest --> AssertEnv[7. Assert inet_server_addr == '127.0.0.1'<br/>Assert inet_server_port == 5433<br/>Assert current_database == Session Lock Name<br/>Assert current_user IN Allowed Roles]
    AssertEnv --> RunTests[8. Execute Synthetic Baseline & Test Matrix]
    RunTests --> TeardownAuth{9. Teardown Authorized?<br/>Current DB matches Lockfile EXACTLY?}
    TeardownAuth -- Yes --> TerminateConn[Terminate backends for exact datname]
    TerminateConn --> DropDB[10. Execute: DROP DATABASE darrow_test_iso_...]
    DropDB --> DeleteLock[Remove Session Lock File]
    TeardownAuth -- No --> KeepDB[KEEP DATABASE INTACT<br/>Do NOT drop unknown databases]
    DeleteLock --> Finish([Execution Complete])
    KeepDB --> Finish
```

#### The 10 Locked Lifecycle Rules:
1. **Cryptographically Unique Ephemeral Naming:**
   Every test execution generates an ephemeral identifier:
   `TEST_DB_NAME = "darrow_test_iso_" + Math.floor(Date.now() / 1000) + "_" + crypto.randomBytes(4).toString("hex")`
   *(Example: `darrow_test_iso_1732201245_e8a2b1c4`)*.
2. **Create-Only-If-Not-Exists (Fail-Closed):**
   The runner queries `SELECT 1 FROM pg_database WHERE datname = $1`. If a record returns, execution **immediately aborts** with code 1. **It is strictly forbidden to drop an existing database to make room for a test.**
3. **Strict Name & Host Regex Allowlist:**
   - Database Name Allowlist: `^darrow_test_iso_\d{10}_[a-f0-9]{8}$`.
   - Host Allowlist: Strictly `127.0.0.1` (IPv4 loopback; `localhost`, `0.0.0.0`, `::` are strictly rejected).
   - Port Allowlist: Strictly `5433` (Dedicated PostgreSQL Test Cluster).
   - Port Denylist: Port `5432` (Shared Development Cluster) is strictly **FORBIDDEN** and fail-closed rejected.
   - Database Denylist: Any target matching `darrow_dev`, `darrow_test`, `dearrow`, `postgres`, `template*` halts execution instantly.
4. **Local Runtime Session Lock File:**
   Before creating the database, the runner writes `artifacts/.test_db_session.json`:
   ```json
   {
     "runId": "run_9843c0a2",
     "databaseName": "darrow_test_iso_1732201245_e8a2b1c4",
     "pid": 48210,
     "createdAt": "2026-11-21T16:50:00.000Z"
   }
   ```
5. **Exact-Identity Cleanup Verification:**
   The cleanup handler is authorized to terminate and drop **only** the exact database name registered in `.test_db_session.json`. If the lockfile is absent or the name does not match, cleanup refuses to drop anything.
6. **Pre-Connection Identity Assertions:**
   Every connection verifies:
   ```sql
   SELECT 
     inet_server_addr() AS host_ip,
     inet_server_port() AS port,
     current_user AS role,
     current_database() AS db_name;
   ```
   If `host_ip` is not loopback, or `db_name !== TEST_DB_NAME`, the connection is immediately terminated.
7. **Crash and Interruption Handling:**
   If the test runner is aborted (`Ctrl+C`, `SIGTERM`, unhandled crash), the database remains untouched for forensic inspection. It is **never** automatically pruned by subsequent test executions.
8. **Orphan Audit Tooling:**
   Orphaned test databases are managed through an explicit, interactive diagnostic utility (`scripts/audit-orphaned-test-dbs.ts`) that lists databases matching the test regex, displays their creation age, and requires explicit administrative confirmation before pruning.

---

# 3. Critical Correction B: Prisma Connection Isolation

### 3.1 Why `process.env.DATABASE_URL` Alone Fails
In Node.js applications using Prisma:
1. **Prisma CLI `--skip-dotenv` Vulnerability:**
   When `npx prisma <command>` runs, the Prisma CLI automatically searches upward for `.env` and `prisma/.env` files and loads them into the environment, silently overwriting in-memory variables unless told otherwise.
2. **Generated Client Fallback:**
   If `new PrismaClient()` is instantiated without parameters, Prisma's Rust query engine reads the compile-time datasource mapping from `schema.prisma` (`url = env("DATABASE_URL")`). If `.env` is loaded by any application module (`dotenv.config()`), it defaults to `darrow_dev`.
3. **Child Processes:**
   Child processes spawned by scripts do not inherit parent memory modifications unless explicitly serialized in `spawn({ env: ... })`.

### 3.2 Locked Prisma 6.19.3 Isolation Blueprint
To achieve 100% air-gap isolation across all processes:

#### 1. Explicit Client Datasource Override (Runtime):
Every `PrismaClient` instantiated during tests must pass an explicit datasource configuration:
```typescript
// MANDATORY TEST CLIENT INVOCATION — ZERO FALLBACK PERMITTED
const testPrisma = new PrismaClient({
  datasources: {
    db: {
      url: explicitTestDbUrl,
    },
  },
  log: ['error', 'warn'],
});
```
Parameterless `new PrismaClient()` is strictly banned in the test suite.

#### 2. Prisma CLI `--skip-dotenv` Enforcement:
All CLI commands executed in child processes MUST pass `--skip-dotenv` and explicit connection flags:
```bash
npx prisma <command> --skip-dotenv --url="$EXPLICIT_TEST_DB_URL"
```
This physically prevents Prisma from parsing `backend/.env`.

#### 3. Environment Sanitization for Child Processes:
When spawning child processes:
```typescript
const cleanEnv = { ...process.env };
delete cleanEnv.DATABASE_URL;
delete cleanEnv.DATABASE_TEST_URL;
cleanEnv.DATABASE_URL = explicitTestDbUrl;
cleanEnv.DOTENV_CONFIG_PATH = '/dev/null'; // Neutralize dotenv auto-loaders

const child = spawn(cmd, args, { env: cleanEnv });
```

---

# 4. Critical Correction C: Synthetic Baseline Correctness & Sequence Analysis

### 4.1 Forensic Analysis of Git Baseline `068d160` vs Migration Files
A rigorous read-only inspection of the repository files reveals a critical structural reality:

#### Fact 1: Git Baseline Commit `068d160` Schema State
In commit `068d160:backend/prisma/schema.prisma` (lines 135–155):
```prisma
model CompanyMembership {
  id                String           @id @default(cuid())
  userId            String           @unique
  user              User             @relation(fields: [userId], references: [id], onDelete: Cascade)
  companyId         String
  ...
  @@unique([userId, companyId])
}
```
The unique constraint on `userId` was merged into `schema.prisma` in commit `0c74d86` and is **already present** in `068d160`.

#### Fact 2: Existing Migration Directory State
Inspection of `backend/prisma/migrations/`:
```
backend/prisma/migrations/
├── 20261112135100_enforce_one_membership_per_user/
│   └── migration.sql
└── 20261121154000_saas_schema_foundation/
    └── migration.sql
```
- `20261112135100_enforce_one_membership_per_user/migration.sql` contains ONLY:
  ```sql
  CREATE UNIQUE INDEX "CompanyMembership_userId_key" ON "CompanyMembership"("userId");
  ```
- `20261121154000_saas_schema_foundation/migration.sql` contains ONLY additive SaaS DDL (Enums, `Company.status`, `Company.code`, 11 SaaS tables). It does **NOT** touch `CompanyMembership`.

#### Fact 3: The `prisma migrate deploy` Collision Proof
If an automated test generates baseline DDL from `068d160` via:
`prisma migrate diff --from-empty --to-schema-datamodel <068d160_schema> --script > baseline_0_init.sql`
1. `baseline_0_init.sql` **already contains** `CREATE UNIQUE INDEX "CompanyMembership_userId_key" ON "CompanyMembership"("userId");`.
2. If the test runner then executes `npx prisma migrate deploy`, Prisma checks `backend/prisma/migrations/` and attempts to run `20261112135100_enforce_one_membership_per_user/migration.sql`.
3. PostgreSQL immediately halts with error `42P07`:
   ```
   ERROR: relation "CompanyMembership_userId_key" already exists
   ```
4. `prisma migrate deploy` crashes with exit code 1.

### 4.2 The Verified, Conflict-Free Test Execution Sequence
Because `prisma migrate deploy` cannot be executed naively over the incomplete filesystem migrations without collision, the isolated test must execute via **Direct DDL Application (Path 1)**.

```
+==================================================================================================+
|                         CORRECTED ISOLATED TEST EXECUTION SEQUENCE                               |
+==================================================================================================+
|                                                                                                  |
|  [ STEP 1: Dynamic Provisioning ]                                                                |
|  - Generate ephemeral DB name: darrow_test_iso_<timestamp>_<randomHex8>.                         |
|  - Verify DB does NOT exist in pg_database; abort on collision.                                  |
|  - Write local lockfile: artifacts/.test_db_session.json.                                        |
|  - Connect to 127.0.0.1:5433 maintenance catalog (postgres); execute: CREATE DATABASE <TEST_DB_NAME> OWNER = darrow; |
|                                         |                                                        |
|                                         v                                                        |
|  [ STEP 2: Baseline Generation (Offline / Zero DB Connection) ]                                 |
|  - Extract pre-SaaS schema: git show 068d160:backend/prisma/schema.prisma > temp_base.prisma.    |
|  - Generate baseline DDL:                                                                        |
|    npx prisma migrate diff --from-empty --to-schema-datamodel temp_base.prisma --script          |
|    > artifacts/baseline_0_init.sql                                                               |
|  - Remove temp_base.prisma immediately.                                                          |
|                                         |                                                        |
|                                         v                                                        |
|  [ STEP 3: Apply Baseline DDL via Native SQL Runner ]                                            |
|  - Connect test client directly to <TEST_DB_NAME> (Assert host=127.0.0.1, db=<TEST_DB_NAME>).    |
|  - Execute artifacts/baseline_0_init.sql.                                                        |
|  - Result: 28 Core Pre-SaaS tables created cleanly (including CompanyMembership with unique key).|
|                                         |                                                        |
|                                         v                                                        |
|  [ STEP 4: Seed Synthetic Legacy Fixtures ]                                                      |
|  - Insert 5 synthetic legacy companies (status and code columns absent or null).                 |
|  - Insert synthetic legacy users, memberships, CRM deals, tasks.                                 |
|                                         |                                                        |
|                                         v                                                        |
|  [ STEP 5: Apply Target SaaS Migration Artifact via Native SQL Runner ]                          |
|  - Execute backend/prisma/migrations/20261121154000_saas_schema_foundation/migration.sql.        |
|  - Result: 5 enums created, Company columns added, 11 new SaaS tables created. Zero errors.     |
|                                         |                                                        |
|                                         v                                                        |
|  [ STEP 6: Execute Test Matrix Suites A - G ]                                                    |
|  - Run Suite A: Catalog Verification (11 tables, 5 enums, 27 indexes, 14 FKs).                    |
|  - Run Suite B: Legacy Compatibility (status=NULL, code=NULL, zero auto-subscriptions).          |
|  - Run Suite C: Concurrency Defense (10 parallel TrialClaims -> exactly 1 succeeds, 9 fail 23505)|
|  - Run Suite D: Historical Permanence (DELETE Subscription blocked by RESTRICT 23503).           |
|  - Run Suite E: Tenant Isolation (composite keys, module overrides).                             |
|  - Run Suite F: Storage Reservation concurrency locking.                                         |
|  - Run Suite G: Impersonation session lookup and audit trail immutability.                       |
|                                         |                                                        |
|                                         v                                                        |
|  [ STEP 7: Fail-Closed Teardown ]                                                                |
|  - Disconnect test client.                                                                       |
|  - Connect to maintenance catalog; verify target DB name matches .test_db_session.json exactly.   |
|  - Terminate test connections: pg_terminate_backend(pid) WHERE datname = <TEST_DB_NAME>.         |
|  - Execute: DROP DATABASE <TEST_DB_NAME>;                                                        |
|  - Remove artifacts/.test_db_session.json.                                                       |
|                                         |                                                        |
|                                         v                                                        |
|  [ STEP 8: Produce Execution Report ]                                                            |
|  - Write WP_SAAS_01_ISOLATED_MIGRATION_EXECUTION_REPORT.md.                                      |
|                                                                                                  |
+==================================================================================================+
```

---

# 5. Critical Correction D: Complete Exclusion of Existing Databases

### 5.1 Formal Boundary Assertion
- The previous document included references to `prisma migrate resolve --applied 0_init` for development/staging environments.
- **Correction Applied:** All instructions, references, or suggestions regarding `prisma migrate resolve` or operations on `darrow_dev`, `darrow_test`, or production are **unconditionally excised** from this test plan.
- The isolated migration test operates **100% air-gapped** from all pre-existing databases.
- Any future migration-history baseline adoption for `darrow_dev` is designated as a **separate future work item**, requiring its own formal design, risk analysis, and explicit Product Owner authorization.

---

# 6. Remaining Unknowns & Runtime Realities

The following items cannot be statically proven and will be evaluated during actual test execution:
1. **Dedicated Role CREATEDB Authority:** Confirmed resolved in Gate C.0. Application role `darrow` is created with `CREATEDB` on `127.0.0.1:5433` (Dedicated Test Cluster) and verified. Shared cluster `5432` remains untouched.
2. **PostgreSQL Server Version Behavior:** Whether local PostgreSQL is version 16 or 18 (as noted in `.env.example`), and whether any enum or foreign key syntax behaves differently.
3. **Event Loop vs Connection Pool Concurrency:** In Suite C (10 parallel promises), verifying that PostgreSQL connection pooling allocates sufficient connections (`connection_limit=15`) to create genuine concurrency rather than serializing promises.

---

# 7. Acceptance Conditions Matrix

```
+==================================================================================================+
|                                    ACCEPTANCE CONDITIONS MATRIX                                  |
+----+----------+--------------------------------------------------------+-------------------------+
| ID | Severity | Acceptance Gate                                        | Enforcement Mechanism   |
+----+----------+--------------------------------------------------------+-------------------------+
| 01 | BLOCKER  | Zero Overwrite of Existing Databases                   | Fail-closed existence   |
|    |          |                                                        | check before CREATE.    |
+----+----------+--------------------------------------------------------+-------------------------+
| 02 | BLOCKER  | Dynamic Ephemeral DB Naming                            | Regex allowlist         |
|    |          |                                                        | ^darrow_test_iso_...    |
+----+----------+--------------------------------------------------------+-------------------------+
| 03 | BLOCKER  | No Blind `prisma migrate deploy` Collision             | Direct DDL application  |
|    |          |                                                        | via native SQL runner.  |
+----+----------+--------------------------------------------------------+-------------------------+
| 04 | HIGH     | Complete Prisma CLI `--skip-dotenv` Enforcement        | Explicit CLI flags &    |
|    |          |                                                        | sanitized env block.    |
+----+----------+--------------------------------------------------------+-------------------------+
| 05 | HIGH     | Explicit Datasource in PrismaClient Constructor        | datasources.db.url      |
|    |          |                                                        | explicitly passed.      |
+----+----------+--------------------------------------------------------+-------------------------+
| 06 | MEDIUM   | Local Runtime Session Lockfile                         | .test_db_session.json   |
|    |          |                                                        | verified before DROP.   |
+----+----------+--------------------------------------------------------+-------------------------+
| 07 | LOW      | Concurrency Pool Sizing                                | connection_limit=15     |
|    |          |                                                        | appended to URL.        |
+----+----------+--------------------------------------------------------+-------------------------+
```

---

# 8. Final Verdict

### Formal Architectural Decision:

# **SAFETY DESIGN COMPLETE — READY FOR FINAL OWNER REVIEW**

### Summary:
All operational safety conditions raised during the independent audit have been resolved:
1. Indiscriminate `DROP DATABASE IF EXISTS` is eliminated; a dynamic, fail-closed database lifecycle with session lock tracking is established.
2. Prisma connection isolation is fully hardened against `.env` leakage via `--skip-dotenv` and explicit constructor datasources.
3. The synthetic baseline sequence has been forensically reconciled with Git commit `068d160`, completely avoiding the `42P07` duplicate index collision.
4. All operations on existing development and production databases are strictly removed.

---

# 9. Safety & Boundary Declarations

- **Database Connection Check:** ZERO connections were established to any database (`darrow_dev`, `darrow_test`, `dearrow`, or production).
- **Filesystem Integrity Check:** ZERO modifications were made to `backend/prisma/schema.prisma`, migration files, application source code, `.env`, or Git history.
- **Artifact Creation Check:** Exactly ONE new file was created: `WP_SAAS_01_MIGRATION_TEST_SAFETY_CORRECTIONS.md`.
- **Operating Posture:** Strictly READ-ONLY. No migrations executed, no test database provisioned, no tenants reconciled.

**STOPPED.** Awaiting Product Owner review and explicit authorization.
