# D-ARROW — PHASE 3: SAAS FOUNDATION
# WP-SaaS-01 — Gate B.1: Read-Only Local PostgreSQL Exposure & Usage Assessment
## Independent Network Exposure, Multi-Project Usage & Environmental Security Audit
### STRICT READ-ONLY INSPECTION — ZERO DATABASE SOCKETS — ZERO CONNECTIONS

**Document:** `WP_SAAS_01_GATE_B1_EXPOSURE_USAGE_ASSESSMENT.md`  
**Date:** 2026-11-21  
**Operating Mode:** STRICT READ-ONLY NETWORK, FIREWALL, SERVICE & PROJECT CONFIGURATION AUDIT  
**Target Repository:** `E:\real projects\DArrow\NewDArrow\d-arrow-business`  
**Current Branch:** `main`  
**Verified HEAD Commit:** `068d160de3735bdac931b71bb672666f472a72c7`  
**Auditor:** Principal Enterprise Infrastructure & Database Security Specialist  

---

# 1. Executive Summary

Following the forensic identification of the local PostgreSQL cluster in Gate B (`WP_SAAS_01_GATE_B_LOCAL_CLUSTER_VERIFICATION.md`), **Gate B.1** was performed to answer two pivotal safety questions before any temporary test database provisioning or migration test could be authorized:
1. **Network Exposure:** Is the local PostgreSQL listener (`0.0.0.0:5432` / `[::]:5432`) exposed to inbound traffic from remote or external hosts across the network?
2. **Multi-Project Usage:** Is this PostgreSQL cluster a dedicated instance for D-Arrow, or is it a shared development engine utilized by other projects on this host?

### Key Discoveries:
1. **External Network Exposure is Blocked at Two Independent Layers:**
   - **Layer 1 (Windows Firewall):** The inbound firewall rule `PostgreSQL Server` allows traffic to `postgres.exe` exclusively on the **Private** network profile. The host machine's active network adapter (`Ethernet`, InterfaceIndex 15) is classified under the **Public** network profile (`NetworkCategory: Public`). Consequently, Windows Firewall actively drops external inbound packets directed at port 5432.
   - **Layer 2 (PostgreSQL Host-Based Access Control - `pg_hba.conf`):** The cluster configuration file `C:\Program Files\PostgreSQL\18\data\pg_hba.conf` exclusively permits authentication from `127.0.0.1/32` (IPv4 loopback) and `::1/128` (IPv6 loopback). All non-loopback connections are rejected at the daemon handshake level, even if packets bypassed the firewall.
2. **Active Network Connections:**
   - TCP port 5432 has **zero active client connections** (0 inbound, 0 outbound). Only the local listening sockets (`0.0.0.0:5432` and `[::]:5432`) owned by Postmaster PID 4956 exist.
3. **Multi-Project Shared Cluster Confirmed:**
   - Forensic configuration scanning of local development projects across `E:\real projects` discovered that this identical PostgreSQL instance (`localhost:5432`) is actively configured as the database host for at least **5 distinct software projects**:
     - `D-Arrow`: Database `darrow_dev`
     - `componyOs`: Database `companyos`
     - `Restaurant-POS-ERP-Project`: Database `POS`
     - `TODO` (Personal Life OS): Database `personal_life_os`
     - `ZAI-Project`: Database `ahkam_dev`
4. **Primary Risk & Classification:**
   - Because this cluster is a **shared development environment** hosting or configured to host databases for other active projects, it is **not dedicated to D-Arrow testing**. Any cluster-wide action (such as restarts, cluster re-initialization, or global configuration alterations) would directly impact multiple local projects.

---

# 2. Windows Firewall Exposure Findings

### 2.1 Firewall Rule Audit for Port 5432 & PostgreSQL
Inspection of Windows Advanced Firewall configuration via `netsh advfirewall firewall show rule` identified two matching active inbound rules targeting PostgreSQL:

```text
Rule Name:                            PostgreSQL Server
----------------------------------------------------------------------
Description:                          PostgreSQL Server
Enabled:                              Yes
Direction:                            In
Profiles:                             Private
Grouping:                             
LocalIP:                              Any
RemoteIP:                             Any
Protocol:                             TCP
LocalPort:                            Any
RemotePort:                           Any
Program:                              C:\program files\postgresql\18\bin\postgres.exe
Action:                               Allow

Rule Name:                            PostgreSQL Server
----------------------------------------------------------------------
Description:                          PostgreSQL Server
Enabled:                              Yes
Direction:                            In
Profiles:                             Private
Grouping:                             
LocalIP:                              Any
RemoteIP:                             Any
Protocol:                             UDP
LocalPort:                            Any
RemotePort:                           Any
Program:                              C:\program files\postgresql\18\bin\postgres.exe
Action:                               Allow
```

### 2.2 Active Host Network Profile Verification
- **Command:** `Get-NetConnectionProfile`
- **Output:**
  ```yaml
  Name:                     WE_646D34
  InterfaceAlias:           Ethernet
  InterfaceIndex:           15
  NetworkCategory:          Public
  DomainAuthenticationKind: None
  IPv4Connectivity:         Internet
  IPv6Connectivity:         NoTraffic
  ```

### 2.3 Distinction: Listening Socket vs. Firewall Exposure
- In `postgresql.conf`, the directive `listen_addresses = '*'` causes the Postmaster (PID 4956) to bind to `0.0.0.0:5432` and `[::]:5432`.
- However, binding to all interfaces does **not** create an open network vulnerability unless the host firewall permits traffic.
- **Finding:** Because the active network interface is bound to the **Public** profile, and the `PostgreSQL Server` allow-rule is restricted strictly to the **Private** profile, inbound network traffic from remote hosts across the local LAN or the internet is blocked by Windows Firewall.

### 2.4 Internal Daemon Access Control (`pg_hba.conf`)
Read-only inspection of `C:\Program Files\PostgreSQL\18\data\pg_hba.conf` revealed the following active host records:
```text
host    all             all             127.0.0.1/32            scram-sha-256
host    all             all             ::1/128                 scram-sha-256
host    replication     all             127.0.0.1/32            scram-sha-256
host    replication     all             ::1/128                 scram-sha-256
```
- **Finding:** No remote IP subnet or wildcard (`0.0.0.0/0`) exists in `pg_hba.conf`. Even if a network interface profile were switched to Private, the PostgreSQL daemon would immediately reject any connection attempt originating from an IP address other than IPv4 `127.0.0.1` or IPv6 `::1`.

---

# 3. Active Network Connections Audit

### 3.1 Port 5432 TCP State
- **Command:** `Get-NetTCPConnection | Where-Object { $_.LocalPort -eq 5432 -or $_.RemotePort -eq 5432 }`
- **Output:**
  ```text
  LocalAddress LocalPort RemoteAddress RemotePort State  OwningProcess
  ------------ --------- ------------- ---------- -----  -------------
  ::           5432      ::            0          Listen 4956
  0.0.0.0      5432      0.0.0.0       0          Listen 4956
  ```
- **Result:** There are **0 ESTABLISHED, 0 TIME_WAIT, 0 CLOSE_WAIT, and 0 SYN_SENT** connections to or from port 5432.
- **Finding:** No application, background service, or remote client is currently connected to the PostgreSQL cluster.

### 3.2 Connections Owned by PostgreSQL Processes
- All 10 running PostgreSQL processes (Postmaster PID 4956 and background worker PIDs 4224, 5180, 5188, 5196, 5204, 5212, 6340, 6348, 6356) were queried.
- **Finding:** None of the worker processes maintain any outbound or external network connections.

---

# 4. PostgreSQL Service & Process Tree Findings

### 4.1 Process Tree Lineage
The process tree remains completely stable and identical to Gate B:
```text
[PID 652]  services.exe (Windows Service Control Manager)
    └── [PID 4044] pg_ctl.exe (Service runner for postgresql-x64-18)
            └── [PID 4956] postgres.exe (Postmaster Listener on Port 5432)
                    ├── [PID 4224] postgres.exe (Worker Backend / Idle)
                    ├── [PID 5180] postgres.exe (Checkpointer)
                    ├── [PID 5188] postgres.exe (Background Writer)
                    ├── [PID 5196] postgres.exe (WAL Writer)
                    ├── [PID 5204] postgres.exe (Autovacuum Launcher)
                    ├── [PID 5212] postgres.exe (Logical Replication Launcher)
                    ├── [PID 6340] postgres.exe (Worker Backend / Idle)
                    ├── [PID 6348] postgres.exe (Worker Backend / Idle)
                    ├── [PID 6356] postgres.exe (Worker Backend / Idle)
                    └── [PID 4976] conhost.exe
```

### 4.2 Other Local Application Processes
Inspection of running application servers on the host identified:
- Node.js processes PID 5748 & 12960 running Next.js development server for `E:\real projects\naqer-menu` on port 3000.
- Audit of `naqer-menu` configuration confirmed that it connects to an external AWS Neon serverless pooler (`ep-sparkling-glitter...`), and does not connect to the local PostgreSQL cluster.

---

# 5. Local Project Configuration References

A read-only forensic scan across configuration files (`.env*`) was performed to evaluate cluster ownership.

> **Security Note:** In strict adherence to safety guidelines, all passwords, usernames, secret keys, tokens, and query parameters have been completely excluded.

| Project Name | Configuration File Path | Target Host | Target Port | Configured Database |
| :--- | :--- | :--- | :--- | :--- |
| **D-Arrow Business** | `E:\real projects\DArrow\NewDArrow\d-arrow-business\backend\.env` | `localhost` | `5432` | `darrow_dev` |
| **CompanyOS** | `E:\real projects\componyOs\.env` | `127.0.0.1` | `5432` | `companyos` |
| **Workspace Clone** | `E:\real projects\workspace-8be39183-d3c6-45bb-9e67-c734b2b10fa6\.env` | `127.0.0.1` | `5432` | `companyos` |
| **Restaurant POS** | `E:\real projects\Restaurant-POS-ERP-Project\server\.env` | `localhost` | `5432` | `POS` |
| **Restaurant POS (Example)**| `E:\real projects\Restaurant-POS-ERP-Project\server\.env.example` | `localhost` | `5432` | `posdb` |
| **Personal Life OS (TODO)** | `E:\real projects\TODO\.env` | `localhost` | `5432` | `personal_life_os` |
| **ZAI Project** | `E:\real projects\ZAI-Project\.env` | `localhost` | `5432` | `ahkam_dev` |
| **Calahaus Server** | `E:\real projects\Calahaus-server\.env.example` | `localhost` | `5432` | `calahaus` |

### Critical Finding:
The local PostgreSQL cluster on port 5432 is a **shared multi-tenant local development cluster** utilized across multiple distinct repositories on this workstation.

---

# 6. Security Risks & Threat Analysis

1. **Shared Cluster Collision Risk (High Impact):**
   - Because databases for `companyos`, `POS`, `personal_life_os`, `ahkam_dev`, and `darrow_dev` coexist or are configured on this cluster, any operation that touches global cluster resources (e.g. `DROP DATABASE`, cluster restart, changing global roles, modifying `pg_hba.conf`, running blanket DDL) could damage other projects.
2. **Migration Cross-Contamination Risk (Medium Impact):**
   - If a test migration is run against the default or existing database (`darrow_dev`) without strict database isolation, uncommitted development data for D-Arrow could be corrupted or lost.
3. **Network Exposure Risk (Low / Mitigated):**
   - Inbound exposure is currently blocked by Windows Firewall (Public profile mismatch) and by `pg_hba.conf` (loopback-only restriction).
   - *Residual Risk:* If the host's network profile is toggled to Private by Windows or the user, the firewall rule would become active; however, `pg_hba.conf` would still reject all non-loopback connections.

---

# 7. Limitations (What Remains Unknown Without DB Connection)

In strict observance of Gate B and Gate B.1 rules, **zero database connections were opened and zero SQL queries were executed**. Therefore, the following cannot be proven without an authorized database connection:
1. **Catalog Existence:** We cannot verify which of the configured databases (`companyos`, `POS`, `personal_life_os`, `ahkam_dev`, `darrow_dev`) actually exist in `pg_database`.
2. **Current Database Sizes & Activity:** We cannot inspect table schemas, transaction logs, or row counts within those databases.
3. **Database-Level Roles & Permissions:** We cannot verify what roles own each database or whether the connecting user has superuser privileges.

---

# 8. Final Verdict

# **CONDITIONAL — ADDITIONAL ISOLATION REQUIRED**

### Rationale:
1. **Exposure:** The port is safely isolated from external network traffic by both the Windows Firewall profile boundary and `pg_hba.conf` loopback rules.
2. **Usage:** The cluster is **NOT a dedicated testing instance**. It is a shared workstation development engine referenced by at least 5 different local projects.
3. **Mandatory Conditions Before Gate C / Testing:**
   - **Condition 1 (Strict DB Name Isolation):** Any future testing must create and use a dedicated, uniquely-named temporary database (e.g. `darrow_migration_test_temp_38592`) and MUST NEVER touch `darrow_dev`, `companyos`, `POS`, `personal_life_os`, or `ahkam_dev`.
   - **Condition 2 (Zero Cluster-Level Mutations):** No cluster restarts, no role alterations, no configuration changes, and no global catalog drops are permitted.
   - **Condition 3 (Explicit Owner Authorization):** The Product Owner must acknowledge that the cluster is shared across local projects and formally authorize creating the isolated temporary database.

---

# 9. Final Git & Safety Confirmations

- **Git Working Tree Status:** Re-verified with `git status --short`.
- **Files Added:** Exactly one new report: `WP_SAAS_01_GATE_B1_EXPOSURE_USAGE_ASSESSMENT.md`.
- **Modifications to Existing Files:** ZERO.
- **Database Operations Executed:** ZERO connections, ZERO queries, ZERO migrations, ZERO mutations.
- **Operating Posture:** Strictly stopped. Awaiting Product Owner explicit instructions.
