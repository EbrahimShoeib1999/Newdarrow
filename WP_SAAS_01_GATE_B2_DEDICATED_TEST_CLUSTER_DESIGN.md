# D-ARROW — PHASE 3: SAAS FOUNDATION
# WP-SaaS-01 — Gate B.2: Dedicated PostgreSQL Test Cluster — Design & Readiness Assessment
## Complete Architectural Design, Local Readiness Audit & Isolation Strategy
### STRICT DESIGN & READINESS ASSESSMENT ONLY — ZERO MUTATIONS — ZERO CONNECTIONS

**Document:** `WP_SAAS_01_GATE_B2_DEDICATED_TEST_CLUSTER_DESIGN.md`  
**Date:** 2026-11-21  
**Operating Mode:** READ-ONLY OS AUDIT & ISOLATED CLUSTER ARCHITECTURAL DESIGN  
**Target Repository:** `E:\real projects\DArrow\NewDArrow\d-arrow-business`  
**Current Branch:** `main`  
**Verified HEAD Commit:** `068d160de3735bdac931b71bb672666f472a72c7`  
**Auditor:** Principal Enterprise Infrastructure & Database Security Specialist  

---

# 1. Executive Summary

In Gate B and Gate B.1, forensic audits established that the running local PostgreSQL cluster (`postgresql-x64-18`, port 5432, data directory `C:\Program Files\PostgreSQL\18\data`) is a **shared development cluster** actively configured for at least 5 distinct local projects (`companyos`, `POS`, `personal_life_os`, `ahkam_dev`, `darrow_dev`). Consequently, running destructive migration tests, DDL changes, or trial concurrency tests against that cluster violates isolation and safety principles.

**Gate B.2** delivers a complete architectural design and environmental readiness assessment for a **Dedicated, 100% Isolated PostgreSQL Test Cluster**. 

### Summary of Key Findings & Design Decisions:
1. **Docker is Unavailable:** `docker` is not installed on the system.
2. **WSL is Incomplete:** WSL 2 is registered, but zero Linux distributions are installed.
3. **Native PostgreSQL 18.4 Binaries are Fully Available:** Standard administrative binaries (`initdb.exe`, `pg_ctl.exe`, `postgres.exe`, `createdb.exe`, `dropdb.exe`, `pg_controldata.exe`) exist on the host in `C:\Program Files\PostgreSQL\18\bin`.
4. **Severe Storage Constraint on Drive C:** Drive C has only **169 MB (0.16 GB) free space**, making any initialization on C: unsafe and prone to disk exhaustion. Drive E has **54.97 GB free space**.
5. **Port Availability:** TCP port **5433** is completely free, unbound, and unmapped.
6. **Recommended Architecture (Option A):** A standalone native PostgreSQL 18 instance initialized on Drive E (`E:\pg_isolated_test_cluster\data`), bound exclusively to `127.0.0.1:5433`, running as an unprivileged user process via `pg_ctl`.
7. **Database Isolation:** Ephemeral per-run databases adhering strictly to regex `^darrow_test_iso_\d{10}_[a-f0-9]{8}$`.
8. **Prisma Compatibility:** Full dynamic datasource override compatibility with Prisma 6.19.3.

---

# 2. Existing Shared Cluster Risk Analysis

Executing test migrations or DDL operations on the existing port 5432 cluster introduces unacceptable hazards:
- **Cross-Project Corruption:** Databases for `companyos`, `POS`, `personal_life_os`, `ahkam_dev`, and `darrow_dev` share the catalog and storage in `C:\Program Files\PostgreSQL\18\data`.
- **Locking & Concurrency Collisions:** Concurrency tests could acquire global locks or exhaust shared connection limits (`max_connections = 100`).
- **Disk Exhaustion Risk:** The shared cluster resides on Drive C, which currently has only **169 MB free**. Any heavy test migration or WAL activity on C: could cause a catastrophic disk-full condition affecting the operating system and existing databases.
- **Accidental Drop Risk:** A failure in an automated test teardown script could drop development data if names are misconfigured.

**Conclusion:** Complete physical and logical separation from the port 5432 cluster is non-negotiable.

---

# 3. Candidate Isolation Options Comparison

| Attribute | Option A: Native Second Instance (Port 5433, Drive E) | Option B: Docker Container | Option C: WSL 2 Instance |
| :--- | :--- | :--- | :--- |
| **Environmental Availability** | **AVAILABLE (PostgreSQL 18.4 binaries installed)** | **BLOCKED (Docker CLI / Engine not installed)** | **BLOCKED (WSL installed, 0 distros installed)** |
| **Physical Isolation** | Complete (Separate disk directory, separate port, separate PID) | Complete (Container namespace, separate port) | Moderate (Linux VM translation layer) |
| **Safety & Blast Radius** | Zero impact on port 5432; isolated on Drive E (55 GB free) | High safety, but blocked by missing prerequisite | High safety, but blocked by missing distro |
| **Storage Safety** | Placed on Drive E (avoids critical 169 MB limit on Drive C) | Requires container layers on Drive C | Requires rootfs on Drive C |
| **Reproducibility** | Deterministic via explicit scripted `initdb` & `pg_ctl` | Deterministic via Dockerfile/compose | Requires Linux package management |
| **Prisma Compatibility** | 100% Native Windows TCP loopback (`localhost:5433`) | Native TCP loopback | Port translation & bridge overhead |
| **Operational Complexity** | Low (Single user-mode command line) | High (Requires Docker Desktop installation) | High (Requires distro install & config) |
| **Recommendation** | **RECOMMENDED (SELECTED)** | **REJECTED (Not installed)** | **REJECTED (Not installed)** |

---

# 4. Local Environment Evidence (Read-Only Audit)

### 4.1 Binaries Inspection
- **Directory:** `C:\Program Files\PostgreSQL\18\bin`
- **Verified Binaries:**
  - `initdb.exe` (246,784 bytes, v18.4)
  - `pg_ctl.exe` (133,120 bytes, v18.4)
  - `postgres.exe` (10,241,536 bytes, v18.4)
  - `createdb.exe` (135,168 bytes, v18.4)
  - `dropdb.exe` (133,632 bytes, v18.4)
  - `pg_controldata.exe` (108,032 bytes, v18.4)

### 4.2 Port Availability Check
- **Command:** `Get-NetTCPConnection -State Listen | Where-Object { $_.LocalPort -in 5432, 5433, 5434, 5435 }`
- **Output:** Only port 5432 is listening (PID 4956).
- **Finding:** Ports **5433, 5434, and 5435 are completely free and unallocated**.

### 4.3 Storage Capacity Audit
- **Command:** `Get-PSDrive C, E`
- **Results:**
  - `Drive C:` Free = **169,152,512 bytes (0.16 GB)** — **CRITICAL SHORTAGE**
  - `Drive E:` Free = **59,023,777,792 bytes (54.97 GB)** — **AMPLE CAPACITY**
- **Finding:** The test cluster data directory **MUST be located on Drive E**.

### 4.4 Container & Virtualization Audit
- `docker --version`: Command not found (Docker not installed).
- `wsl --status`: WSL version 2 present, but `Windows Subsystem for Linux has no installed distributions`.

### 4.5 Execution Identity & Permissions
- **Current User:** `DESKTOP-O7PPLEM\ibrah`
- Running a second instance as a user process via `pg_ctl` on Drive E does not require Administrator privileges and does not require creating or altering Windows Services.

---

# 5. Recommended Architecture (Dedicated Test Cluster)

```
+==================================================================================================+
|                        ARCHITECTURAL SEPARATION & ISOLATION TOPOLOGY                             |
+==================================================================================================+

   [ EXISTING SHARED CLUSTER ]                               [ DEDICATED TEST CLUSTER ]
  =============================                             ============================
   Port:        5432                                         Port:        5433
   Data Dir:    C:\Program Files\PostgreSQL\18\data          Data Dir:    E:\pg_isolated_test_cluster\data
   Drive:       Drive C (169 MB free - UNTOUCHED)            Drive:       Drive E (55 GB free - SAFE)
   Runner:      Windows Service (postgresql-x64-18)          Runner:      User-mode Process (pg_ctl)
   Service PID: 4044 (pg_ctl.exe)                            Process PID: Dedicated test PID
   Databases:   darrow_dev, companyos, POS, ...             Databases:   darrow_test_iso_<timestamp>_<hex>
   Status:      RUNNING UNTOUCHED                            Status:      ON-DEMAND / EPHEMERAL
```

### 5.1 Technical Specifications
- **PostgreSQL Version:** 18.4 (Matching the installed production binary version exactly).
- **Instance Model:** Independent second cluster initialized via `initdb`.
- **Target Port:** `5433`.
- **Target Data Directory:** `E:\pg_isolated_test_cluster\data` (Completely outside the git repository to avoid file pollution or git tracking issues).
- **Process Model:** User-mode daemon spawned and stopped via `pg_ctl` under user `ibrah`.
- **Binding Address:** Explicitly restricted to `127.0.0.1` (`-o "-p 5433 -c listen_addresses='127.0.0.1'"`), ensuring zero remote network exposure.

### 5.2 Ephemeral Database Naming Guard
Every test run generates a unique database name strictly matching the regex:
```regex
^darrow_test_iso_\d{10}_[a-f0-9]{8}$
```
*Example:* `darrow_test_iso_1763739600_a1b2c3d4`

**Automated Guard Rail:**
Any teardown or cleanup script MUST validate this regex before issuing a `DROP DATABASE`. If the target name does not match the regex, the script aborts immediately. Under no circumstances can `darrow_dev` or any other database be dropped.

### 5.3 Prisma 6.19.3 Integration Strategy
In `d-arrow-business/backend`, Prisma 6.19.3 is used. The test harness connects directly using an explicit runtime URL:
```typescript
const testDbUrl = `postgresql://postgres:${encodedPassword}@localhost:5433/${isolatedDbName}?schema=public`;

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: testDbUrl,
    },
  },
});
```
For CLI operations (e.g. `prisma migrate diff` or baseline verification), `DATABASE_URL` is passed strictly in the process environment of that specific test command, leaving the repo's `.env` files completely unmodified.

---

# 6. Security & Safety Boundaries

The dedicated test cluster design enforces strict safety invariants:
1. **Zero Impact on Port 5432:** All commands explicitly specify `-p 5433` and `-D "E:\pg_isolated_test_cluster\data"`.
2. **Drive C Protection:** Zero data files or WAL segments are created on Drive C.
3. **No Service Alterations:** No Windows service is registered; `services.exe` and `postgresql-x64-18` are never queried or modified.
4. **No Firewall Modifications:** Because the listener binds strictly to `127.0.0.1`, no inbound firewall rules are needed or created.
5. **No Repository Pollution:** The data directory resides in `E:\pg_isolated_test_cluster`, completely isolated from `E:\real projects\DArrow\NewDArrow\d-arrow-business`.

---

# 7. Provisioning Plan (Conceptual Execution Steps for Later Gate)

> **IMPORTANT:** The steps below are design documentation only. They are NOT executed during Gate B.2.

```powershell
# Step 1: Create isolated directory on Drive E
New-Item -ItemType Directory -Path "E:\pg_isolated_test_cluster\data" -Force

# Step 2: Initialize dedicated cluster with UTF-8 encoding and SCRAM-SHA-256
& "C:\Program Files\PostgreSQL\18\bin\initdb.exe" `
    -D "E:\pg_isolated_test_cluster\data" `
    -U postgres `
    -A scram-sha-256 `
    -E UTF8 `
    --pwfile="E:\pg_isolated_test_cluster\pwd.txt"

# Step 3: Configure strict localhost and port 5433 in postgresql.conf
# Set: port = 5433
# Set: listen_addresses = '127.0.0.1'

# Step 4: Start test cluster daemon via pg_ctl
& "C:\Program Files\PostgreSQL\18\bin\pg_ctl.exe" `
    -D "E:\pg_isolated_test_cluster\data" `
    -l "E:\pg_isolated_test_cluster\cluster.log" `
    start

# Step 5: Verify cluster identity and port binding
# pg_controldata verifies unique system identifier on port 5433
# Get-NetTCPConnection verifies PID and 127.0.0.1:5433 listener
```

---

# 8. Gate C Preconditions Checklist

Before proceeding to Gate C (Temporary Database Creation & Baseline DDL Validation), all of the following conditions must be satisfied:

1. [ ] **Owner Authorization:** Explicit Product Owner approval to provision the dedicated test cluster on Port 5433.
2. [ ] **Dedicated Directory Verified:** `E:\pg_isolated_test_cluster\data` exists exclusively on Drive E.
3. [ ] **Dedicated Port Verified:** Port 5433 confirmed active and owned by the test `postgres.exe` process.
4. [ ] **Cluster Identity Verified:** `pg_controldata` confirms a distinct `Database system identifier` different from `7662037995115047368`.
5. [ ] **Zero Shared Directory:** Zero paths touch `C:\Program Files\PostgreSQL\18\data`.
6. [ ] **Existing Shared Cluster Untouched:** Port 5432 verified running with unchanged PID and state.
7. [ ] **Naming Guard Verified:** Ephemeral test database name strictly adheres to `^darrow_test_iso_\d{10}_[a-f0-9]{8}$`.
8. [ ] **Prisma Runtime Override Verified:** Connection URL targets `localhost:5433`.
9. [ ] **Git Working Tree Intact:** `git status --short` confirms zero modifications to repository code.
10. [ ] **Teardown & Cleanup Plan Verified:** Teardown script validated to drop only the ephemeral test database and leave the cluster stopped when done.

---

# 9. Final Gate B.2 Verdict

# **READY FOR DEDICATED CLUSTER PROVISIONING**

### Rationale:
- Environmental audit proves that Native PostgreSQL 18.4 binaries are fully available.
- Drive E has 55 GB free space, completely eliminating the severe Drive C disk space constraint (169 MB).
- Port 5433 is completely unbound and free.
- Docker and WSL are not installed, making Option A (Native Second Instance) the unambiguous, safest, and highest-performing path.
- The architectural design, naming guards, security boundaries, and Prisma 6.19.3 integration strategy are fully established.

---

# 10. Final Git & Safety Confirmations

- **Git Status:** Re-verified with `git status --short`.
- **Files Added:** Exactly one file: `WP_SAAS_01_GATE_B2_DEDICATED_TEST_CLUSTER_DESIGN.md`.
- **Modifications to Existing Files:** ZERO.
- **Database Operations Executed:** ZERO connections, ZERO queries, ZERO database creations, ZERO DDL, ZERO cluster starts, ZERO service modifications.
- **Current Posture:** Strictly stopped. Awaiting Product Owner explicit instructions.
