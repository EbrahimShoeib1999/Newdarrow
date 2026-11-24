# D-ARROW — SAAS FOUNDATION PHASE 2.2
# FINAL ARCHITECTURE DECISION LOCK & IMPLEMENTATION BLUEPRINT
## Authoritative Technical Specification, Security Architecture, Schema Extension & Execution Roadmap
### STRICT READ-ONLY — ZERO CODE MUTATIONS — ZERO DATABASE WRITES

**Document Version:** 2.2  
**Operating Mode:** STRICT READ-ONLY ARCHITECTURAL SPECIFICATION  
**Target Repository:** `E:\real projects\DArrow\NewDArrow\d-arrow-business`  
**Execution Context:** Final architecture lock and corrected blueprint reconciling Phase 2 (`SAAS_FOUNDATION_PHASE2_IMPLEMENTATION_PLAN.md`) and Phase 2.1 (`SAAS_FOUNDATION_PHASE2_1_BLOCKING_REVIEW.md`)  
**Product Owner Mandate:** Apply all locked decisions as the target architecture; do not return routine technical/operational decisions for approval; eliminate ambient security vulnerabilities; establish strict non-destructive migration and tenant reconciliation baselines.  
**Approved Baseline Commit (`origin/main`):** `15f937e fix(crm): close migration and production verification`  
**Current Local HEAD:** `068d160 docs(architecture): add SaaS platform control plane and custom modules engine specifications`  
**System Architect & Security Auditor:** Principal Enterprise Architect, Security Auditor & Database Specialist  

---

# 1. Executive Summary

This document establishes the definitive, immutable architectural blueprint and implementation specification for the **D-Arrow SaaS Foundation**. Following the architectural reviews conducted in Phase 2 and Phase 2.1, this Phase 2.2 document formalizes the Product Owner's locked architecture decisions into a coherent, production-ready engineering plan.

All prior ambiguities, provisional assumptions, and open policy alternatives have been reconciled into locked architecture decisions. Routine technical and operational design decisions are closed. This blueprint governs the subsequent Phase 3 implementation work packages (WP-SaaS-01 through WP-SaaS-06).

### Summary of Reconciled & Locked Core Architectural Decisions:

1. **Physical "One Account = One Company" Invariant (Locked):**
   The PostgreSQL physical unique constraint `CompanyMembership.userId @unique` is permanently defended. Multi-company membership, cross-company account switching, and ambient cross-tenant association are strictly prohibited.
2. **Staged Company Status Compatibility (Locked):**
   The previously proposed `status CompanyStatus @default(ACTIVE)` is **completely rejected**. Adding an automatic `ACTIVE` default would risk implicitly certifying unreviewed legacy records. Instead, `Company.status` is introduced as **nullable (`CompanyStatus?`)**. Existing tenants retain `NULL` during the transition and are evaluated by the application layer as `LEGACY_UNREVIEWED`, ensuring 100% uninterrupted business operations without false commercial certification. Newly provisioned companies explicitly receive `PENDING_SETUP`.
3. **Non-Destructive Company Code (Locked):**
   A nullable unique company slug column `Company.code` is introduced without backfilling or forcing codes on existing tenants in the initial migration. Codes will be generated in a controlled, deterministic post-reconciliation step with collision safety, derived solely from public organization names and random suffixes, never from sensitive user PII.
4. **Dynamically Bounded Grandfathering Profile (Locked):**
   Existing active tenants will receive a temporary `LEGACY_GRANDFATHERED` entitlement profile. This is an operational compatibility layer, **not a permanent commercial subscription**. Quotas are dynamically calculated from verified empirical usage: Users = $\max(\text{active members} + 5, 10)$, Branches = $\max(\text{branches} + 2, 3)$, Storage = $\max(\text{actual physical usage} + \text{safety buffer}, 10\text{ GB})$ where safety buffer = $\max(20\%\text{ of usage}, 2\text{ GB})$, bounded by a configurable 100 GB default ceiling. Existing uploads are never blocked during transition, and no tenant quota is reduced below verified physical usage.
5. **Subscription & 14-Day Free Trial Policy (Locked):**
   14-day free trial without upfront credit card; strictly one trial per company; server-side duplicate trial prevention; a 7-day grace period with warning banners upon expiration or payment failure; subsequent transition to `SUSPENDED` where all tenant data and file downloads remain permanently preserved (zero data deletion); subscription state is strictly decoupled from and cannot override platform-level module denials.
6. **Zero Auto-Suspension Reconciliation Protocol (Locked):**
   Companies without active memberships will **never be automatically suspended** solely due to missing memberships. All companies are categorized across 7 standardized operational buckets. Data preservation is guaranteed. Manual review is mandated for ambiguous ownership and companies with operational data lacking an active owner.
7. **Mandatory Stateful Impersonation (Locked):**
   Stateless JWT impersonation is rejected as insecure due to the impossibility of immediate revocation. All support impersonation requires a stateful `ImpersonationSession` row, a 15-minute hard lifespan ceiling, mandatory operational reason, server-side validation on every single request, instant revocation capability, a hard blocklist of sensitive actions (passwords, email ownership, platform admin elevation, payment credentials), dual actor/effective-user audit attribution, and a sticky UI banner.
8. **Platform Control Plane Air-Gap & Vulnerability Elimination (Locked):**
   The ambient privilege escalation flaw in `PermissionsGuard` (where `user.isPlatformAdmin === true` bypasses checks while leaving `req.companyId` undefined, triggering global query leakage in Prisma) is completely eliminated. Platform administration (`/api/v1/platform/*`) and tenant operations (`/api/v1/*`) are separated by a strict two-plane air-gap. Ambient platform admin tokens are rejected on tenant routes; tenant tokens are rejected on platform routes. Platform admin access to tenant data requires an explicit, audited impersonation session.
9. **Atomic Storage Quota Governance (Locked):**
   Storage quota is enforced via a two-phase reservation protocol (`StorageReservation`) covering all file upload paths (CRM, Tasks, and future modules). Quota checks account for actual physical storage, pending reservations, and soft-delete states. Reaching 90% triggers an alert header; reaching 100% blocks new uploads; file downloads are permanently preserved.
10. **Six Gated Work Packages (Locked):**
    Implementation is strictly sequenced into WP-SaaS-01 (Schema Foundation), WP-SaaS-02 (Read-Only Tenant Reconciliation), WP-SaaS-03 (Platform Control Plane & Air-Gap), WP-SaaS-04 (5-Tier Entitlements & Storage Quotas), WP-SaaS-05 (Stateful Impersonation & Tamper-Evident Audit), and WP-SaaS-06 (Approved Tenant Backfill — strictly gated upon explicit authorization).

---

# 2. Inspected Repository Baseline

A comprehensive, non-destructive audit of the repository was performed across the codebase, schema, migration records, and git tree.

### 2.1 Git Topology & Commit History
```
* 068d160 (HEAD -> main) docs(architecture): add SaaS platform control plane and custom modules engine specifications
* a9d7636 docs(tasks): add WP-09 acceptance reports, concurrency audit, and migration tracker closure
* 6958e34 feat(tasks): implement WP-09 department tasks, comments, and contract conversion with concurrency guarantee
* 15f937e (origin/main, origin/HEAD) fix(crm): close migration and production verification
* 81045e7 feat(crm): implement persistent storage architecture for attachments and secure authenticated delivery
```

- **Active Branch:** `main`
- **Tracked Remote:** `origin/main`
- **Base Commit (`origin/main`):** `15f937e5e0b0b183cbba78799268c549b86de545`
- **Local Commits Ahead of Origin:** Exactly 3 local commits (`6958e34`, `a9d7636`, `068d160`).
- **Working Tree Status:** Clean with respect to tracked application code. Review and acceptance documentation files remain untracked or modified in working directory without staging.
- **Source Code Integrity:** 100% unmodified in this phase.

### 2.2 Baseline Database & Migration State
- Direct inspection of `backend/prisma/migrations/`:
  - Contains exactly one historical migration directory: `20261112135100_enforce_one_membership_per_user/migration.sql`.
  - Contents of `migration.sql`:
    ```sql
    CREATE UNIQUE INDEX "CompanyMembership_userId_key" ON "CompanyMembership"("userId");
    ```
- **Prisma Baseline Situation:** The live development database (`darrow_dev`) was provisioned via `prisma db push` / direct DDL during earlier sprint development. As established in `WP09_PRISMA_BASELINE_STRATEGY.md`, the internal Prisma migration tracking table `_prisma_migrations` is either absent or lacks baseline tracking.
- **Safety Directive:** Executing `prisma migrate dev` or `prisma migrate reset` in this state would risk catastrophic data loss by attempting to drop and recreate existing tables. All new migrations must follow a safe, non-destructive, additive DDL pattern with `ADD COLUMN IF NOT EXISTS` and `CREATE TABLE IF NOT EXISTS`, followed by baseline registration via `npx prisma migrate resolve --applied`.

---

# 3. Locked Architecture Decisions

The following table summarizes the reconciliation between the Phase 2 proposal, the Phase 2.1 review findings, and the final Phase 2.2 locked target architecture:

| Area | Phase 2 Proposal | Phase 2.1 Review Finding | Phase 2.2 Locked Decision |
| :--- | :--- | :--- | :--- |
| **Tenancy Invariant** | 1 Account = 1 Company | Fully endorsed; must defend DB constraint | **LOCKED:** Preserve `CompanyMembership.userId @unique`. Zero company switching. |
| **Company Status** | Add `status CompanyStatus @default(ACTIVE)` | Flagged as risk: silently certifies all existing companies | **LOCKED:** Add `status CompanyStatus?` (nullable). Existing = `NULL` (`LEGACY_UNREVIEWED`). New = `PENDING_SETUP`. |
| **Company Code** | Add `code String?` and backfill immediately | Risk of collision and PII exposure in slugs | **LOCKED:** Add `code String? @unique` (nullable). Do not generate in migration. Generate post-reconciliation from public names. |
| **Grandfathering** | Fixed 500 users, 50 GB storage, all modules | Massive infrastructure risk (53 TB theoretical); commercial lockout | **LOCKED:** Dynamic formula: Users = $\max(N+5, 10)$, Branches = $\max(B+2, 3)$, Storage = $\max(S + \text{buffer}, 10\text{ GB})$ with 100 GB ceiling. CRM & Tasks only. |
| **Trial Policy** | 14-day trial; 7-day grace period | 7-day grace questioned as unapproved business decision | **LOCKED:** 14-day trial, 1 per company, no CC upfront, 7-day grace period with warning banner, move to `SUSPENDED`. Zero data deletion. |
| **Orphan Companies** | Assign plan, mark `status = SUSPENDED` | Risk of suspending valid companies without active admin | **LOCKED:** Never auto-suspend solely for missing memberships. Categorize into 7 buckets. Preserve data. Manual review. |
| **Impersonation** | Stateless signed JWT with 15-min TTL | Insecure: cannot revoke signed JWT immediately | **LOCKED:** Stateful `ImpersonationSession` in DB/cache. Checked on every request. Instant revocation. Hard action blocklist. |
| **Storage Governance** | Check `CrmAttachment` + `TaskAttachment` DB rows | Incomplete file sources; metadata $\ne$ physical disk; soft-delete leak | **LOCKED:** Atomic reservations (`StorageReservation`). Multi-source accounting. Soft-deleted files counted until purged. 90% warn, 100% block. Downloads preserved. |
| **Platform Air-Gap** | `PlatformAdminGuard` on `/platform/*` | Vulnerability: `PermissionsGuard` ambient bypass leaves `companyId = undefined` | **LOCKED:** Complete removal of ambient bypass. Strict two-plane air-gap. Platform admin requires impersonation session for tenant access. |

---

# 4. Company Status Compatibility Strategy

### 4.1 Rejection of Default `ACTIVE`
The initial proposal to add `status CompanyStatus NOT NULL DEFAULT 'ACTIVE'` to the `Company` table is strictly rejected. In a multi-tenant database with 106 existing companies—many of which are legacy migration artifacts, test environments, or incomplete on-boardings—automatically stamping all rows as `ACTIVE` would:
1. Implicitly certify unreviewed, orphaned, or unverified tenants as commercially compliant.
2. Prematurely subject legacy accounts to new billing lifecycle events (e.g., automated suspension jobs).
3. Obscure the boundary between verified active customers and legacy artifacts during reconciliation.

### 4.2 Staged Compatibility Architecture
To achieve 100% operational continuity without false classification:

```
+--------------------------------------------------------------------------------------------------+
|                                COMPANY STATUS LIFECYCLE & RESOLUTION                             |
+--------------------------------------------------------------------------------------------------+
|                                                                                                  |
|   [ Existing Tenants in DB ]                             [ New Tenants via API ]                 |
|   status: NULL                                           status: PENDING_SETUP                   |
|         |                                                           |                            |
|         v                                                           v                            |
|   App Interpretation:                                    App Interpretation:                     |
|   LEGACY_UNREVIEWED                                      Restricted Onboarding Access            |
|   - Full operational access to CRM & Tasks               - Can access setup/onboarding endpoints |
|   - Bypasses new entitlement blocks in compatibility     - Business endpoints return 403         |
|   - Flagged for reconciliation audit (WP-SaaS-02)                    |                            |
|         |                                                           v                            |
|         | (Post-Reconciliation & Approval)               (Onboarding Completed)                  |
|         +---------------------------> ACTIVE <----------------------+                            |
|                                         |                                                        |
|                                         | (Payment failure / Admin freeze)                       |
|                                         v                                                        |
|                                     SUSPENDED                                                    |
|                                     - Write operations blocked (402/403)                         |
|                                     - Historical read & download preserved                       |
|                                         |                                                        |
|                                         | (Explicit decommissioning)                             |
|                                         v                                                        |
|                                      ARCHIVED                                                    |
|                                     - Fully read-only / frozen                                   |
|                                                                                                  |
+--------------------------------------------------------------------------------------------------+
```

### 4.3 Behavioral Matrix Across System Layers

| Status Value | Database State | Application Layer Evaluation | Business Endpoint Behavior | Guard & RBAC Handling | Frontend UI Presentation |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`NULL`** | `Company.status IS NULL` | **`LEGACY_UNREVIEWED`** | **Permitted.** Operates in legacy compatibility mode. | `PermissionsGuard` permits normal access; bypasses `ModuleEntitlementGuard` during transition. | Normal application dashboard; Platform Admin console displays `Legacy (Unreviewed)` tag. |
| **`PENDING_SETUP`** | `Company.status = 'PENDING_SETUP'` | Newly provisioned tenant | **Blocked.** Cannot access CRM, Tasks, or operational APIs. | Returns `403 Forbidden` (`TENANT_SETUP_INCOMPLETE`). Setup endpoints permitted. | Redirects user to initial onboarding / organization configuration wizard. |
| **`ACTIVE`** | `Company.status = 'ACTIVE'` | Fully verified, active tenant | **Permitted.** Subject to standard 5-tier entitlement and quota checks. | Full enforcement of `PermissionsGuard` and `ModuleEntitlementGuard`. | Full access to entitled modules and features. |
| **`SUSPENDED`** | `Company.status = 'SUSPENDED'` | Delinquent or administratively frozen | **Writes Blocked.** Mutating requests (`POST`, `PUT`, `PATCH`, `DELETE`) return `402 Payment Required` or `403 Tenant Suspended`. | Reads allowed for export; file downloads allowed; writes blocked. | Persistent red notification banner: "Account Suspended. Contact billing or support." Read-only mode. |
| **`ARCHIVED`** | `Company.status = 'ARCHIVED'` | Decommissioned tenant | **All Blocked.** All business requests rejected with `403 Tenant Archived`. | All tenant access denied. | "Account Archived" screen; contact platform administrator. |

---

# 5. Company Code Strategy

### 5.1 Relational Definition & Constraints
A new column `code` will be added to `Company`:
```prisma
model Company {
  // ... existing fields
  code String? @unique
}
```
- In PostgreSQL:
  ```sql
  -- PROPOSED — NOT EXECUTED
  ALTER TABLE "Company" ADD COLUMN IF NOT EXISTS "code" TEXT;
  CREATE UNIQUE INDEX CONCURRENTLY IF NOT EXISTS "Company_code_unique_idx" 
  ON "Company"("code") WHERE "code" IS NOT NULL;
  ```
- **Nullable by Design:** Existing company rows remain `NULL`. The migration will **not** attempt an in-line backfill, avoiding migration locks and table scan timeouts on active databases.

### 5.2 Deterministic Slug Generation Algorithm
When company codes are assigned (during WP-SaaS-06 or new company provisioning):
1. **Source Material:** The legal commercial name (`Company.name`).
2. **Sanitization:** Normalize to lowercase, replace non-alphanumeric characters with hyphens, collapse consecutive hyphens, and strip leading/trailing hyphens.
   $$\text{slug} = \text{RegexReplace}(\text{LowerCase}(\text{Company.name}), \text{"[^a-z0-9]+"}, \text{"-"})$$
3. **Collision Handling:**
   - If `slug` is unique, assign `slug`.
   - If `slug` conflicts with an existing company, append a deterministic suffix derived from the first 6 characters of the company's CUID or UUID: `slug-a1b2c3`.
   - If still conflicting, append an incremental counter: `slug-a1b2c3-2`.
4. **PII Protection Invariant:** Under no circumstances may a company code be derived from owner email addresses, owner personal names, phone numbers, or national identification numbers. Company codes are public routing slugs.

---

# 6. Grandfathering Policy (`LEGACY_GRANDFATHERED`)

### 6.1 Purpose and Nature of the Profile
The `LEGACY_GRANDFATHERED` entitlement profile is a **temporary operational compatibility layer**, engineered specifically to ensure that existing paying and operational customers experience zero disruption during the SaaS billing transition. It is **not** a permanent commercial subscription and must not be confused with a free-for-life tier or a commercial plan.

### 6.2 Dynamic Quota Calculation Formula
Rather than arbitrary static allocations (such as 500 users / 500 GB), the grandfathered quota for each existing tenant is calculated dynamically during reconciliation:

$$\text{User Quota} = \max(\text{Current Active Members} + 5, 10)$$
$$\text{Branch Quota} = \max(\text{Current Active Branches} + 2, 3)$$
$$\text{Storage Safety Buffer} = \max(20\%\text{ of Verified Physical Storage Usage}, 2\text{ GB})$$
$$\text{Storage Quota} = \max(\text{Verified Physical Storage Usage} + \text{Storage Safety Buffer}, 10\text{ GB})$$

### 6.3 Ceilings, Protections, and Exceptions
- **Default Storage Ceiling:** A baseline ceiling of **100 GB** is established for the grandfathered profile.
- **Current Usage Defense:** A tenant's storage quota will **never** be configured below its verified, current physical usage.
- **Quota Exception Review:** If a tenant's verified physical usage currently exceeds 100 GB, the system will set its quota to $\text{Verified Usage} + 10\text{ GB}$ and immediately flag the tenant in the Platform Control Plane for **Quota Exception Review**, preventing accidental upload lockouts while queuing commercial review.
- **Configurability:** All grandfathered quotas reside as editable columns on the `SubscriptionPlan` and `Subscription` database records. They are fully configurable via the Platform Control Plane without code redeployment.
- **Initial Entitled Modules:** Grandfathered tenants receive access to `crm` and `tasks` (the modules currently active in production). Downstream unreleased modules (`hr_core`, `finance`, `custom_modules`) remain unentitled until formally released.

---

# 7. Trial & Subscription Lifecycle

### 7.1 Target Trial Policy
- **Duration:** Exactly 14 calendar days from tenant provisioning.
- **Upfront Payment:** Zero upfront credit card or payment method required.
- **One Trial Per Company:** Enforced server-side. Checked against:
  1. `Company.hasUsedTrial` boolean flag.
  2. Historical entries in `SubscriptionHistory` matching the company ID.
  3. Commercial Registration (CR) number / Tax ID uniqueness where registered.
- **Module Access During Trial:** Trials inherit the entitlements of the trial plan (by default, CRM and Tasks). Platform-level module denials (`platformOverride = false`) strictly supersede trial status.

### 7.2 Grace Period & Lifecycle State Machine
- **Grace Period Duration:** Exactly 7 calendar days following trial expiration or recurring payment failure.
- **State Transition Flow:**
  $$\text{TRIALING} \xrightarrow{14\text{ days}} \text{GRACE_PERIOD} \xrightarrow{7\text{ days}} \text{SUSPENDED}$$
  $$\text{ACTIVE} \xrightarrow{\text{Payment Failure}} \text{PAST_DUE} \xrightarrow{3\text{ retries / 7 days}} \text{GRACE_PERIOD} \xrightarrow{7\text{ days}} \text{SUSPENDED}$$
- **Notifications During Grace Period:**
  - Automated warning banner returned in API responses and visible on frontend: `Subscription expired. 7 days remaining in grace period before write access is suspended.`
  - Daily email reminders sent to company owner.
- **Suspension Invariants:**
  - When transitioning to `SUSPENDED`, mutating API endpoints (`POST`, `PUT`, `PATCH`, `DELETE`) are blocked with `402 Payment Required`.
  - **Data Preservation:** Company data, CRM contacts, deals, tasks, comments, and historical records are **never deleted** due to subscription expiration.
  - **Download Preservation:** File download endpoints (`GET /api/v1/crm/attachments/:id/content` and `GET /api/v1/tasks/:taskId/attachments/:id/download`) remain **100% accessible** during suspension.
- **Reactivation Protocol:**
  - Upgrading to a paid plan or administrative reactivation immediately resets status to `ACTIVE`.
  - Reactivation is idempotent and restores existing company access without duplicating subscriptions, resetting tenant IDs, or triggering a new trial.

---

# 8. Tenant Reconciliation Categories

To guarantee that no tenant is improperly classified, orphaned, or locked out, the read-only reconciliation audit (WP-SaaS-02) will inspect 100% of the live database records and classify them into exactly **seven standardized anomaly categories**.

### The Seven Operational Reconciliation Buckets:

```
+--------------------------------------------------------------------------------------------------+
|                              7 TENANT RECONCILIATION CATEGORIES                                  |
+---+-----------------------------------+--------------------------------+-------------------------+
| # | Category Name                     | Diagnostic Criteria            | Required Action         |
+---+-----------------------------------+--------------------------------+-------------------------+
| 1 | Confirmed Active Tenant           | >= 1 active member, valid      | Stage for grandfathered |
|   |                                   | owner, operational records     | profile assignment      |
+---+-----------------------------------+--------------------------------+-------------------------+
| 2 | Incomplete Onboarding             | User registered, company       | Retain PENDING_SETUP;   |
|   |                                   | created, onboarding pending    | no subscription yet     |
+---+-----------------------------------+--------------------------------+-------------------------+
| 3 | Operational Data / Missing Owner  | Active CRM/Tasks data exists,  | PRESERVE DATA; Queue for|
|   |                                   | but ownerId is null or invalid | manual owner binding    |
+---+-----------------------------------+--------------------------------+-------------------------+
| 4 | Orphan Company                    | 0 memberships, 0 operational   | Quarantine; DO NOT      |
|   |                                   | records, unreferenced          | auto-suspend; review    |
+---+-----------------------------------+--------------------------------+-------------------------+
| 5 | Test / Development Company        | Explicit test names/emails     | Flag for operator       |
|   |                                   | (e.g. '@darrow.test', 'seed')  | decommissioning review  |
+---+-----------------------------------+--------------------------------+-------------------------+
| 6 | Ambiguous Ownership               | Multiple super_admins, ownerId | Manual investigation    |
|   |                                   | mismatch with membership role  | before subscription     |
+---+-----------------------------------+--------------------------------+-------------------------+
| 7 | Invalid / Inconsistent Records    | Foreign key integrity defect,  | Database integrity fix  |
|   |                                   | orphaned membership rows       | proposal (no drop)      |
+---+-----------------------------------+--------------------------------+-------------------------+
```

### Absolute Reconciliation Safety Rules:
1. **Zero Automatic Suspensions:** A company will **never** be automatically suspended simply because it currently lacks an active membership row.
2. **Data Preservation Guarantee:** All existing company records, CRM leads, deals, customers, department tasks, task comments, and attachments are preserved without modification.
3. **Manual Review Mandate:** Categories 3 (Operational Data with Missing Owner) and 6 (Ambiguous Ownership) strictly require manual human review by platform administrators before any subscription or status assignment.

---

# 9. Schema Model Inventory

This inventory evaluates and specifies the complete relational schema extension for the SaaS Foundation. It includes eight core models plus an explicit analysis of platform overrides.

### 9.1 Model Specifications

#### 1. `SubscriptionPlan`
- **Purpose:** Defines commercial and compatibility subscription tiers, pricing, and resource quotas.
- **Required Fields:**
  - `id`: `String @id @default(cuid())`
  - `code`: `String @unique` (e.g., `STARTER`, `PRO`, `ENTERPRISE`, `LEGACY_GRANDFATHERED`)
  - `name`: `String`
  - `nameAr`: `String @default("")`
  - `description`: `String @default("")`
  - `priceMonthly`: `Int @default(0)` (in minor currency units, e.g. SAR halalas)
  - `priceYearly`: `Int @default(0)`
  - `maxUsers`: `Int @default(10)`
  - `maxBranches`: `Int @default(2)`
  - `storageQuotaMb`: `Int @default(10240)` (10 GB)
  - `isPublic`: `Boolean @default(true)`
  - `isActive`: `Boolean @default(true)`
  - `createdAt`: `DateTime @default(now())`
  - `updatedAt`: `DateTime @updatedAt`
- **Relations:** `entitlements PlanEntitlement[]`, `subscriptions Subscription[]`
- **Tenant Scope:** Global / System-wide.
- **Unique Constraints:** `@@unique([code])`
- **Indexes:** `@@index([isActive, isPublic])`
- **Retention & Deletion:** Permanent catalog records. Deletion is restricted (`onDelete: Restrict`) if referenced by active subscriptions. Soft-disable via `isActive = false`.
- **Implementation Stage:** WP-SaaS-01.

#### 2. `PlanEntitlement`
- **Purpose:** Maps subscription plans to entitled system modules.
- **Required Fields:**
  - `id`: `String @id @default(cuid())`
  - `planId`: `String`
  - `moduleKey`: `String` (e.g., `crm`, `tasks`, `hr_core`, `finance`)
  - `isIncluded`: `Boolean @default(true)`
  - `createdAt`: `DateTime @default(now())`
- **Relations:** `plan SubscriptionPlan @relation(fields: [planId], references: [id], onDelete: Cascade)`
- **Tenant Scope:** Global / Plan-scoped.
- **Unique Constraints:** `@@unique([planId, moduleKey])`
- **Indexes:** `@@index([planId])`
- **Retention & Deletion:** Cascades when a plan is deleted.
- **Implementation Stage:** WP-SaaS-01.

#### 3. `Subscription`
- **Purpose:** Binds a company tenant to an active subscription plan and manages billing lifecycle.
- **Required Fields:**
  - `id`: `String @id @default(cuid())`
  - `companyId`: `String @unique` (Strictly 1 subscription per company)
  - `planId`: `String`
  - `status`: `SubscriptionStatus @default(TRIALING)`
  - `billingInterval`: `BillingInterval @default(MONTHLY)`
  - `currentPeriodStart`: `DateTime @default(now())`
  - `currentPeriodEnd`: `DateTime`
  - `trialEndsAt`: `DateTime?`
  - `graceEndsAt`: `DateTime?`
  - `cancelledAt`: `DateTime?`
  - `createdAt`: `DateTime @default(now())`
  - `updatedAt`: `DateTime @updatedAt`
- **Relations:**
  - `company Company @relation(fields: [companyId], references: [id], onDelete: Cascade)`
  - `plan SubscriptionPlan @relation(fields: [planId], references: [id], onDelete: Restrict)`
  - `history SubscriptionHistory[]`
- **Tenant Scope:** Tenant-scoped (`companyId`).
- **Unique Constraints:** `@@unique([companyId])`
- **Indexes:** `@@index([companyId, status])`, `@@index([planId])`
- **Retention & Deletion:** Retained for the lifespan of the company. Cascades if company is hard-purged.
- **Implementation Stage:** WP-SaaS-01.

#### 4. `SubscriptionHistory`
- **Purpose:** Tamper-evident audit trail of all subscription tier and lifecycle transitions.
- **Required Fields:**
  - `id`: `String @id @default(cuid())`
  - `subscriptionId`: `String`
  - `companyId`: `String`
  - `oldPlanId`: `String?`
  - `newPlanId`: `String`
  - `oldStatus`: `SubscriptionStatus?`
  - `newStatus`: `SubscriptionStatus`
  - `reason`: `String @default("")`
  - `actorUserId`: `String?` (Null for automated cron transitions)
  - `createdAt`: `DateTime @default(now())`
- **Relations:** `subscription Subscription @relation(fields: [subscriptionId], references: [id], onDelete: Cascade)`
- **Tenant Scope:** Tenant-scoped (`companyId`).
- **Unique Constraints:** None.
- **Indexes:** `@@index([companyId, createdAt])`, `@@index([subscriptionId])`
- **Retention & Deletion:** Append-only ledger. Preserved for statutory financial audit retention (7 years).
- **Implementation Stage:** WP-SaaS-01.

#### 5. `CompanyModule` (Tier 3 Override & Tier 4 Toggle)
- **Purpose:** Manages company-level operational module toggles (Tier 4) and platform administrator overrides (Tier 3).
- **Required Fields:**
  - `id`: `String @id @default(cuid())`
  - `companyId`: `String`
  - `moduleKey`: `String`
  - `platformOverride`: `Boolean?` (Null = Follow Plan; True = Explicit Grant; False = Explicit Deny)
  - `overrideExpiresAt`: `DateTime?`
  - `overrideReason`: `String?`
  - `isEnabled`: `Boolean @default(true)` (Tenant Admin toggle)
  - `updatedByUserId`: `String?`
  - `createdAt`: `DateTime @default(now())`
  - `updatedAt`: `DateTime @updatedAt`
- **Relations:** `company Company @relation(fields: [companyId], references: [id], onDelete: Cascade)`
- **Tenant Scope:** Tenant-scoped (`companyId`).
- **Unique Constraints:** `@@unique([companyId, moduleKey])`
- **Indexes:** `@@index([companyId, isEnabled])`
- **Retention & Deletion:** Cascades on company deletion.
- **Implementation Stage:** WP-SaaS-01.

#### 6. `StorageReservation`
- **Purpose:** Provides atomic concurrency safety for file uploads, preventing race conditions that exceed quota.
- **Required Fields:**
  - `id`: `String @id @default(cuid())`
  - `companyId`: `String`
  - `uploadId`: `String @unique` (Client UUID / pre-signed tracking ID)
  - `sizeBytes`: `BigInt`
  - `status`: `String @default("PENDING")` (`PENDING` | `COMMITTED` | `RELEASED`)
  - `expiresAt`: `DateTime` (TTL 1 hour)
  - `createdAt`: `DateTime @default(now())`
- **Relations:** `company Company @relation(fields: [companyId], references: [id], onDelete: Cascade)`
- **Tenant Scope:** Tenant-scoped (`companyId`).
- **Unique Constraints:** `@@unique([uploadId])`
- **Indexes:** `@@index([companyId, status])`, `@@index([expiresAt])`
- **Retention & Deletion:** Ephemeral. Pruned/released via automated cron after expiration.
- **Implementation Stage:** WP-SaaS-01.

#### 7. `ImpersonationSession`
- **Purpose:** Stateful management, tracking, and instantaneous revocation of Platform Admin support sessions.
- **Required Fields:**
  - `id`: `String @id @default(cuid())`
  - `platformAdminId`: `String`
  - `targetCompanyId`: `String`
  - `targetUserId`: `String?`
  - `reason`: `String` (Mandatory, minimum 15 characters)
  - `sessionTokenHash`: `String @unique` (SHA-256 hash of ephemeral session token)
  - `startedAt`: `DateTime @default(now())`
  - `expiresAt`: `DateTime` (startedAt + max 15 minutes)
  - `revokedAt`: `DateTime?`
  - `revocationReason`: `String?`
  - `ipAddress`: `String?`
  - `userAgent`: `String?`
- **Relations:**
  - `platformAdminUser User @relation("AdminImpersonations", fields: [platformAdminId], references: [id], onDelete: Cascade)`
  - `targetCompany Company @relation(fields: [targetCompanyId], references: [id], onDelete: Cascade)`
- **Tenant Scope:** Cross-tenant platform bridge; strictly bounded by `targetCompanyId`.
- **Unique Constraints:** `@@unique([sessionTokenHash])`
- **Indexes:** `@@index([targetCompanyId, startedAt])`, `@@index([platformAdminId])`, `@@index([expiresAt])`
- **Retention & Deletion:** Preserved permanently for compliance auditing.
- **Implementation Stage:** WP-SaaS-01.

#### 8. `PlatformAuditLog`
- **Purpose:** Immutable, tamper-evident log of all administrative, security, and billing events.
- **Required Fields:**
  - `id`: `String @id @default(cuid())`
  - `action`: `String` (e.g., `bootstrap_admin`, `override_granted`, `impersonation_started`)
  - `category`: `String` (`PLATFORM_ADMIN` | `SUBSCRIPTION` | `ENTITLEMENT` | `TENANT_LIFECYCLE` | `SECURITY`)
  - `actorId`: `String`
  - `actorEmail`: `String`
  - `targetTenant`: `String?` (`companyId`)
  - `targetEntity`: `String?`
  - `targetId`: `String?`
  - `details`: `Json?`
  - `ipAddress`: `String?`
  - `userAgent`: `String?`
  - `timestamp`: `DateTime @default(now())`
- **Relations:** None (Loose coupling to preserve log integrity even if users/companies are purged).
- **Tenant Scope:** Global and tenant-referencing.
- **Unique Constraints:** None.
- **Indexes:** `@@index([action, timestamp])`, `@@index([targetTenant])`, `@@index([actorId])`
- **Retention & Deletion:** Append-only. No application `UPDATE` or `DELETE` endpoints. Database user grants restrict mutations.
- **Implementation Stage:** WP-SaaS-01.

### 9.2 Dedicated Platform Override Model Evaluation
*Architectural Evaluation:* Should Tier 3 Platform Overrides reside in a separate table (`PlatformTenantOverride`) or remain on `CompanyModule`?
- **Analysis:** A separate `PlatformTenantOverride` table would require a second database join during every entitlement check, increasing latency on high-frequency API routes. Conversely, placing `platformOverride: Boolean?`, `overrideExpiresAt: DateTime?`, and `overrideReason: String?` directly on `CompanyModule` provides an atomic composite key `[companyId, moduleKey]`.
- **Conclusion:** The single-model design in `CompanyModule` is locked. It guarantees atomic evaluation in a single SQL query: `SELECT "platformOverride", "isEnabled", "overrideExpiresAt" FROM "CompanyModule" WHERE "companyId" = $1 AND "moduleKey" = $2`.

---

# 10. Five-Tier Entitlement Engine

The D-Arrow SaaS Foundation enforces a deterministic 5-tier entitlement evaluation engine. Authorization resolves sequentially from Tier 1 to Tier 5:

```
+==================================================================================================+
|                                5-TIER ENTITLEMENT RESOLUTION FLOW                                |
+==================================================================================================+
|                                                                                                  |
|   [ Request: Access Module M in Company C by User U ]                                            |
|                                         |                                                        |
|   ========================== [ TIER 1: GLOBAL CATALOG ] ======================================== |
|   Is module M present & active in SYSTEM_MODULE_CATALOG?                                         |
|   ├── NO  --> REJECT: 404 Not Found ("Module does not exist in platform catalog")                |
|   └── YES --> Proceed to Tier 2 / 3                                                              |
|                                         |                                                        |
|   ========================== [ TIER 3: PLATFORM OVERRIDE ] ===================================== |
|   Does Company C have a CompanyModule record with platformOverride != null?                      |
|   ├── platformOverride == FALSE (Explicit DENY)                                                  |
|   │     └── REJECT: 403 Forbidden ("Module access revoked by platform operator")                 |
|   │         (ABSOLUTE DENY: Overrides Plan, Tenant Toggle, and User RBAC)                        |
|   ├── platformOverride == TRUE (Explicit GRANT)                                                  |
|   │     └── Check expiration: If not expired, SKIP TIER 2 and proceed to Tier 4                  |
|   └── platformOverride == NULL (No Override)                                                     |
|         └── Proceed to Tier 2                                                                    |
|                                         |                                                        |
|   ========================== [ TIER 2: SUBSCRIPTION PLAN ] ===================================== |
|   Evaluate Company C's active Subscription and SubscriptionPlan:                                 |
|   ├── Subscription status == SUSPENDED / CANCELLED / EXPIRED                                     |
|   │     └── REJECT: 402 Payment Required ("Subscription is suspended or delinquent")             |
|   ├── Module M not included in PlanEntitlement (or plan inactive)                                |
|   │     └── REJECT: 402 Payment Required ("Module not included in current subscription plan")    |
|   └── Module M is included & Subscription is active / trialing / grace                           |
|         └── Proceed to Tier 4                                                                    |
|                                         |                                                        |
|   ========================== [ TIER 4: TENANT OPERATIONAL TOGGLE ] ============================= |
|   Has Company C's Administrator disabled module M (isEnabled == false)?                          |
|   ├── isEnabled == FALSE                                                                         |
|   │     └── REJECT: 403 Forbidden ("Module disabled by company administrator")                   |
|   └── isEnabled == TRUE (or row absent, defaults to true)                                        |
|         └── Proceed to Tier 5                                                                    |
|                                         |                                                        |
|   ========================== [ TIER 5: USER RBAC ] ============================================= |
|   Does User U hold required permission atoms for the specific action in Company C?               |
|   ├── Missing required permission atoms                                                          |
|   │     └── REJECT: 403 Forbidden ("Insufficient permissions for this operation")                |
|   └── Permissions satisfied                                                                      |
|         └── PERMIT: Execute requested business controller handler                                |
|                                                                                                  |
+==================================================================================================+
```

### 10.1 Deterministic Precedence Rules
1. **Explicit Platform DENY Wins:** A Tier 3 platform denial (`platformOverride = false`) is absolute. Neither a paid enterprise plan, nor a tenant admin toggle, nor a company owner role can bypass it.
2. **Explicit Platform GRANT Cannot Enable Invalid Modules:** A Tier 3 platform grant cannot bypass Tier 1 (if a module is absent or disabled globally in the catalog, it cannot be run).
3. **Tenant Toggle Cannot Override Platform DENY:** A company admin cannot toggle a module to `isEnabled = true` if `platformOverride = false`.
4. **User RBAC Cannot Override Company-Level Denial:** A user possessing `SUPER_ADMIN` or full custom permission atoms cannot access a module that is unentitled at the plan or company level.
5. **Fail-Closed Principle:** Any missing, corrupted, or unresolvable entitlement record for an enforced tenant must immediately fail closed (`403 Forbidden` / `402 Payment Required`).
6. **Legacy Compatibility Exemption:** During the transition phase, tenants evaluated as `LEGACY_UNREVIEWED` retain access to CRM and Tasks under compatibility mode until explicitly migrated in WP-SaaS-06.

### 10.2 Canonical Combination Resolution Matrix

| # | Tier 1: Catalog | Tier 2: Plan Included | Tier 3: Platform Override | Tier 4: Tenant Toggle | Tier 5: User RBAC | Final Outcome | HTTP Status / Machine Code |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **1** | Valid | Included (Active) | None (`null`) | `true` | Allowed | **PERMIT** | `200 OK` |
| **2** | Valid | Not Included | None (`null`) | `true` | Allowed | **DENY** | `402 MODULE_NOT_IN_PLAN` |
| **3** | Valid | Not Included | **`true` (Grant)** | `true` | Allowed | **PERMIT** | `200 OK` (Override active) |
| **4** | Valid | Included (Active) | **`false` (Deny)**| `true` | Allowed | **DENY** | `403 MODULE_REVOKED_BY_PLATFORM` |
| **5** | Valid | Included (Active) | None (`null`) | **`false`** | Allowed | **DENY** | `403 MODULE_DISABLED_BY_TENANT` |
| **6** | Valid | Included (Active) | None (`null`) | `true` | **Denied** | **DENY** | `403 INSUFFICIENT_PERMISSIONS` |
| **7** | Valid | Included (Suspended)| None (`null`) | `true` | Allowed | **DENY** | `402 SUBSCRIPTION_SUSPENDED` |
| **8** | Valid | Included (Trialing)| None (`null`) | `true` | Allowed | **PERMIT** | `200 OK` (Active trial) |
| **9** | Valid | Included (Expired) | None (`null`) | `true` | Allowed | **DENY** | `402 TRIAL_EXPIRED` |
| **10**| **Invalid**| — | — | — | — | **DENY** | `404 MODULE_NOT_FOUND` |
| **11**| **Invalid**| — | `true` (Grant) | `true` | Allowed | **DENY** | `404 MODULE_NOT_FOUND` (Catalog wins) |
| **12**| Valid | Included (Active) | `false` (Deny) | `true` | **Owner Role**| **DENY** | `403 MODULE_REVOKED_BY_PLATFORM` |

---

# 11. Platform Control Plane Architecture

The Platform Control Plane manages all administrative, commercial, and supervisory functions of the multi-tenant platform.

### 11.1 Dedicated Platform Modules & Routes
All platform administrative APIs are isolated under the `/api/v1/platform/*` route prefix and guarded by a dedicated `PlatformAdminGuard`:
- `backend/src/platform/guards/platform-admin.guard.ts`
- `backend/src/platform/controllers/platform-tenants.controller.ts`
- `backend/src/platform/controllers/platform-plans.controller.ts`
- `backend/src/platform/controllers/platform-subscriptions.controller.ts`
- `backend/src/platform/controllers/platform-audit.controller.ts`
- `backend/src/platform/services/platform-tenants.service.ts`
- `backend/src/platform/services/platform-plans.service.ts`
- `backend/src/platform/services/impersonation.service.ts`

### 11.2 Platform Admin Bootstrap Specification
A deterministic, secure CLI command will be implemented to elevate the initial platform administrator without hardcoded credentials or unverified mutations:

- **Command:** `npm run platform:bootstrap-admin -- --email=<operator-email> [--force]`
- **Pre-flight Assertion:** Queries `SELECT count(*) FROM "User" WHERE "isPlatformAdmin" = true`. If count $> 0$ and `--force` is omitted, aborts with: `Bootstrap aborted: Platform administrator already exists. Use platform management APIs to delegate roles.`
- **Identity & Account Verification:** Looks up the target user by normalized email (`findUnique({ where: { email } })`). If the user does not exist, aborts: `Bootstrap failed: Target user account does not exist. The user must register first.`
- **Atomic Elevation & Audit:**
  ```typescript
  // PROPOSED — NOT EXECUTED
  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { email },
      data: { isPlatformAdmin: true },
    });
    await tx.platformAuditLog.create({
      data: {
        action: "bootstrap_admin",
        category: "PLATFORM_ADMIN",
        actorId: "SYSTEM_CLI",
        actorEmail: email,
        details: { message: "Initial Platform Super Admin elevated via CLI bootstrap" },
      },
    });
  });
  ```
- **Security & Idempotency:** Zero exposure of passwords or JWTs in terminal stdout/stderr. Re-running against an already elevated user outputs: `User is already a Platform Administrator. Zero mutations performed.`

---

# 12. Platform Air-Gap Security Architecture

### 12.1 Vulnerability Elimination in Existing Codebase
Direct analysis of `backend/src/auth/guards/permissions.guard.ts` and `jwt.strategy.ts` identified an ambient privilege escalation vulnerability:
```typescript
// EXISTING VULNERABLE CODE in permissions.guard.ts:
if (user.isPlatformAdmin) {
  return true; // Bypass all checks!
}
```
In `jwt.strategy.ts`, when `user.isPlatformAdmin === true`, the strategy skips resolving `CompanyMembership`, leaving `req.user.companyId = undefined`. Consequently, when a platform admin calls a tenant business route (e.g., `GET /api/v1/crm/deals`), `PermissionsGuard` returns `true`, and the controller executes queries where `companyId` is `undefined`. In Prisma, `where: { companyId: undefined }` ignores the filter and returns all records across all tenants.

### 12.2 Strict Two-Plane Air-Gap Implementation
The vulnerability is resolved by establishing two completely air-gapped security boundaries:

```mermaid
flowchart TD
    Req[Incoming HTTP Request] --> AuthCheck{Valid JWT Bearer?}
    AuthCheck -- No --> 401[401 Unauthorized]
    AuthCheck -- Yes --> RouteType{Target Route Prefix?}
    
    RouteType -- /api/v1/platform/* --> PlatGuard{user.isPlatformAdmin == true?}
    PlatGuard -- Yes --> PlatExec[Execute Platform Control Plane Handler]
    PlatGuard -- No --> 403Plat[403 Forbidden: Platform Admin Only]
    
    RouteType -- /api/v1/* (Tenant Business) --> ImpersonationCheck{Is Impersonation Session Active?}
    ImpersonationCheck -- Yes (Validated in DB) --> ImpersonationContext[Bind req.companyId = session.targetCompanyId]
    ImpersonationCheck -- No --> CheckTenantToken{user.isPlatformAdmin == true?}
    
    CheckTenantToken -- Yes (Bare Plat Token) --> 403AirGap[403 Forbidden: Air-Gap Violation - Platform Admin cannot directly access tenant routes]
    CheckTenantToken -- No --> TenantMembership{Resolve CompanyMembership by userId}
    
    TenantMembership -- None / Inactive --> 403Member[403 Forbidden: No Active Company Membership]
    TenantMembership -- Active --> EntitlementCheck{5-Tier Entitlement Guard}
    
    ImpersonationContext --> EntitlementCheck
    EntitlementCheck -- Denied --> 402_403[402 / 403 Entitlement Denied]
    EntitlementCheck -- Permitted --> PermCheck{User RBAC PermissionsGuard}
    PermCheck -- Denied --> 403Perm[403 Forbidden: Missing Permission Atoms]
    PermCheck -- Permitted --> BusinessExec[Execute Business Handler in Tenant Scope]
```

1. **`PlatformAdminGuard`:** Applied to all `/api/v1/platform/*` endpoints. Strictly requires `user.isPlatformAdmin === true`. Rejects tenant tokens with `403 Forbidden`.
2. **Elimination of Ambient Bypass in `PermissionsGuard`:**
   ```typescript
   // PROPOSED REPLACEMENT in permissions.guard.ts:
   if (user.isPlatformAdmin && !request.impersonationSession) {
     throw new ForbiddenException(
       "Air-Gap Violation: Platform administrators cannot directly access tenant business routes without an active, audited support impersonation session."
     );
   }
   ```
3. **No Implicit Privilege Escalation:** Platform administrators do not hold `CompanyMembership` rows in customer companies. All access to customer data requires an explicit, audited impersonation session.

---

# 13. Support Impersonation Architecture

### 13.1 Why Stateless JWT Alone Fails
A stateless signed JWT cannot be immediately revoked. If a compromised or rogue platform administrator obtains a 15-minute JWT, invalidating a database record does not prevent an API gateway from accepting the cryptographically valid JWT until its expiration timestamp (`exp`).

### 13.2 Stateful Support Session Model
All support impersonation must be **stateful and verified against PostgreSQL/Redis on every HTTP request**:

1. **Session Creation (`POST /api/v1/platform/tenants/:id/impersonate`):**
   - Requires valid Platform Admin token.
   - Requires mandatory operational `reason` (minimum 15 characters).
   - Generates cryptographically secure ephemeral token $T$ and stores SHA-256 hash $H(T)$ in `ImpersonationSession`.
   - Sets `expiresAt = startedAt + 15 minutes` (Hard 15-minute ceiling).
2. **Server-Side Validation Gate (`ImpersonationGuard`):**
   On every request carrying an impersonation token:
   ```sql
   -- Fast indexed lookup
   SELECT "id", "platformAdminId", "targetCompanyId", "targetUserId"
   FROM "ImpersonationSession"
   WHERE "sessionTokenHash" = $1 
     AND "revokedAt" IS NULL 
     AND "expiresAt" > CURRENT_TIMESTAMP;
   ```
   If no record matches, immediately reject with `401 Unauthorized ("Impersonation session has ended or been revoked")`.
3. **Immediate Revocation (`DELETE /api/v1/platform/impersonate/:sessionId`):**
   - Populates `revokedAt = CURRENT_TIMESTAMP` and `revocationReason`.
   - Takes effect instantaneously across all API worker nodes.
4. **Hardcoded Sensitive-Action Blocklist (`ImpersonationInterceptor`):**
   The following operations are permanently blocked during impersonation, returning `403 Forbidden ("Action forbidden during support impersonation")`:
   - `PUT /api/v1/auth/password` (Password mutation)
   - Changing company owner email or transferring company ownership
   - Modifying billing payment credentials or banking details
   - Elevating any user to `isPlatformAdmin`
   - Deleting company contracts or statutory records
5. **Dual Identity & Audit Trail:**
   All logs recorded during impersonation capture both identities:
   - `actorId`: Platform Admin user ID (the true caller).
   - `actorEmail`: Platform Admin email.
   - `impersonatedCompanyId`: Tenant company ID.
   - `isImpersonated`: `true`.
   - `impersonationSessionId`: Session CUID.
6. **Frontend Visual Indicator:**
   Frontend displays a permanent, sticky top banner: `⚠️ Support Mode Active: You are inspecting tenant [Company Name] under audited support session. Session expires in MM:SS. [End Session Now]`.

---

# 14. Storage Inventory & Accounting

An exhaustive audit of the codebase identifies five distinct categories of files and binaries across the D-Arrow platform.

### 14.1 Exhaustive File Storage Inventory

```
+==================================================================================================+
|                                    D-ARROW STORAGE INVENTORY                                     |
+---+-----------------------+---------------------+---------------+--------------------------------+
| # | File Category         | Prisma Model        | Size Field    | Storage Engine & Location      |
+---+-----------------------+---------------------+---------------+--------------------------------+
| 1 | CRM Attachments       | CrmAttachment       | sizeBytes     | Local Disk / StorageService    |
| 2 | Department Tasks Atts | TaskAttachment      | fileSize      | Local Disk / StorageService    |
| 3 | User Avatars          | User.avatar         | Unmetered     | Local Disk / External CDN      |
| 4 | Company Brand Logos   | Company.settings    | Unmetered     | JSONB payload / Base64         |
| 5 | Legacy Cloud Files    | Historical Firebase | Unindexed     | Firebase Cloud Storage Bucket  |
| 6 | In-Flight Uploads     | StorageReservation  | sizeBytes     | Ephemeral reservation tracking |
+---+-----------------------+---------------------+---------------+--------------------------------+
```

### 14.2 Authoritative Usage Accounting Strategy
1. **Canonical Unit:** Integer bytes (`BigInt` / `Int`). Storage limits configured in megabytes on `SubscriptionPlan` are converted to bytes for comparison: $\text{LimitBytes} = \text{storageQuotaMb} \times 1024 \times 1024$.
2. **Metadata vs. Physical Reality:**
   - Database metadata cannot be assumed to equal physical storage.
   - In `attachments.service.ts`, `CrmAttachment` uses soft-deletes (`deletedAt: DateTime?`). When `remove()` is called, if `storageKey` is present, `storageService.deleteFile()` deletes the physical disk file, but older attachments may have null `storageKey` (Firebase legacy).
   - For authoritative physical accounting, the reconciliation process (WP-SaaS-02) audits physical storage on disk and reconciles against database records.
3. **Usage Calculation Formula:**
   $$\text{Total Used Bytes} = \sum (\text{CrmAttachment.sizeBytes where deletedAt IS NULL}) + \sum (\text{TaskAttachment.fileSize}) + \sum (\text{StorageReservation.sizeBytes where status = 'PENDING'})$$
4. **Deleted-but-Retained vs. Purged:**
   - Hard-deleted records (`TaskAttachment`) immediately free quota.
   - Soft-deleted CRM records whose physical file was removed free quota. Soft-deleted CRM records whose physical file was retained continue to count against quota until an administrative purge executes.
5. **Orphan & Missing Binaries:**
   - Records pointing to missing disk binaries are flagged during reconciliation.
   - Physical disk files lacking database records (orphans) are inventoried and scheduled for quarantine cleanup.

---

# 15. Storage Quota Enforcement Algorithm

Quota enforcement uses a strict two-phase atomic reservation protocol to eliminate concurrency race conditions.

```mermaid
sequenceDiagram
    autonumber
    actor Client
    participant API as Storage Controller
    participant Service as StorageQuotaService
    participant DB as PostgreSQL
    participant Disk as Physical Storage

    Client->>API: POST /storage/reserve { fileName, sizeBytes }
    API->>Service: reserveStorage(companyId, sizeBytes)
    Service->>DB: Calculate Total Used + Pending Reservations
    
    alt Total + sizeBytes > Quota Limit
        Service-->>API: QuotaExceededException (100% threshold)
        API-->>Client: 400 Bad Request ("Storage quota exceeded")
    else Total + sizeBytes <= Quota Limit
        Service->>DB: INSERT INTO StorageReservation (uploadId, sizeBytes, PENDING, expiresAt)
        Service-->>API: Reservation Approved (Warning header if >= 90%)
        API-->>Client: 201 Created { uploadId, reservationExpiresAt }
        
        Client->>API: POST /crm/attachments/upload (with file & uploadId)
        API->>Disk: Save Binary to Disk
        API->>DB: INSERT INTO CrmAttachment & UPDATE StorageReservation -> COMMITTED
        API-->>Client: 200 OK (Attachment Created)
    end
```

### 15.1 Enforcement Rules
1. **Pre-Upload Reservation:** Every upload path must request a reservation before accepting large binary payloads.
2. **Soft Warning Threshold (90%):** When $\frac{\text{Total Used}}{\text{Quota Limit}} \ge 0.90$, API responses include the header:
   `X-DArrow-Storage-Warning: quota_at_90_percent`
3. **Hard Upload Block (100%):** When $\text{Total Used} + \text{sizeBytes} > \text{Quota Limit}$, uploads are rejected with:
   `400 Bad Request ("Storage quota exceeded. Please upgrade your subscription.")`
4. **Download Preservation:** File download and export endpoints **never evaluate storage quotas**. Tenants at 150% quota retain permanent, unhindered download access to all existing assets.
5. **Reservation Lifecycle & Pruning:**
   - Pending reservations expire automatically after 1 hour (`expiresAt = now() + 1 hour`).
   - An hourly cron job marks expired `PENDING` reservations as `RELEASED`, preventing phantom quota leaks from aborted uploads.
6. **Legacy Compatibility Mode:** Tenants evaluated as `LEGACY_UNREVIEWED` operate with unblocked storage until reconciliation and grandfathered profile assignment are approved.

---

# 16. Migration & Baseline Strategy

### 16.1 Baseline Adoption & Risk Mitigation
- **The Core Risk:** `_prisma_migrations` is empty; the database was provisioned via `prisma db push`. Running `prisma migrate dev` would prompt Prisma to reset the database, resulting in total data loss.
- **The Mitigation Strategy:**
  1. No `prisma migrate dev` or `prisma db push` on production or live development environments.
  2. All DDL changes are written as explicit, idempotent SQL migrations.
  3. Tables and columns use `IF NOT EXISTS`.
  4. Unique indexes are created with `CREATE UNIQUE INDEX CONCURRENTLY IF NOT EXISTS`.
  5. Migrations are registered in Prisma's tracking table using `npx prisma migrate resolve --applied <migration_name>` without executing destructive commands.

### 16.2 Safe Additive SQL DDL Sequence
```sql
-- PROPOSED — NOT EXECUTED
-- Step 1: Idempotent Enum Creation
DO $$ BEGIN
    CREATE TYPE "CompanyStatus" AS ENUM ('PROVISIONING', 'PENDING_SETUP', 'ACTIVE', 'SUSPENDED', 'ARCHIVED');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE "SubscriptionStatus" AS ENUM ('TRIALING', 'ACTIVE', 'PAST_DUE', 'GRACE_PERIOD', 'SUSPENDED', 'CANCELLED', 'EXPIRED');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE "BillingInterval" AS ENUM ('MONTHLY', 'YEARLY');
EXCEPTION WHEN duplicate_object THEN null; END $$;

-- Step 2: Additive Columns on Company (Nullable — Zero Locking)
ALTER TABLE "Company" ADD COLUMN IF NOT EXISTS "status" "CompanyStatus";
ALTER TABLE "Company" ADD COLUMN IF NOT EXISTS "code" TEXT;

-- Step 3: Concurrent Safe Unique Index on Company Code
CREATE UNIQUE INDEX CONCURRENTLY IF NOT EXISTS "Company_code_unique_idx" 
ON "Company"("code") WHERE "code" IS NOT NULL;

-- Step 4: SaaS Foundation Tables (Idempotent Creation)
CREATE TABLE IF NOT EXISTS "SubscriptionPlan" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "code" TEXT NOT NULL UNIQUE,
    "name" TEXT NOT NULL,
    "nameAr" TEXT NOT NULL DEFAULT '',
    "description" TEXT NOT NULL DEFAULT '',
    "priceMonthly" INTEGER NOT NULL DEFAULT 0,
    "priceYearly" INTEGER NOT NULL DEFAULT 0,
    "maxUsers" INTEGER NOT NULL DEFAULT 10,
    "maxBranches" INTEGER NOT NULL DEFAULT 2,
    "storageQuotaMb" INTEGER NOT NULL DEFAULT 10240,
    "isPublic" BOOLEAN NOT NULL DEFAULT true,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "PlanEntitlement" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "planId" TEXT NOT NULL REFERENCES "SubscriptionPlan"("id") ON DELETE CASCADE,
    "moduleKey" TEXT NOT NULL,
    "isIncluded" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PlanEntitlement_planId_moduleKey_key" UNIQUE ("planId", "moduleKey")
);

CREATE TABLE IF NOT EXISTS "Subscription" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "companyId" TEXT NOT NULL UNIQUE REFERENCES "Company"("id") ON DELETE CASCADE,
    "planId" TEXT NOT NULL REFERENCES "SubscriptionPlan"("id") ON DELETE RESTRICT,
    "status" "SubscriptionStatus" NOT NULL DEFAULT 'TRIALING',
    "billingInterval" "BillingInterval" NOT NULL DEFAULT 'MONTHLY',
    "currentPeriodStart" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "currentPeriodEnd" TIMESTAMP(3) NOT NULL,
    "trialEndsAt" TIMESTAMP(3),
    "graceEndsAt" TIMESTAMP(3),
    "cancelledAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "SubscriptionHistory" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "subscriptionId" TEXT NOT NULL REFERENCES "Subscription"("id") ON DELETE CASCADE,
    "companyId" TEXT NOT NULL,
    "oldPlanId" TEXT,
    "newPlanId" TEXT NOT NULL,
    "oldStatus" "SubscriptionStatus",
    "newStatus" "SubscriptionStatus" NOT NULL,
    "reason" TEXT NOT NULL DEFAULT '',
    "actorUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "CompanyModule" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "companyId" TEXT NOT NULL REFERENCES "Company"("id") ON DELETE CASCADE,
    "moduleKey" TEXT NOT NULL,
    "platformOverride" BOOLEAN,
    "overrideExpiresAt" TIMESTAMP(3),
    "overrideReason" TEXT,
    "isEnabled" BOOLEAN NOT NULL DEFAULT true,
    "updatedByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CompanyModule_companyId_moduleKey_key" UNIQUE ("companyId", "moduleKey")
);

CREATE TABLE IF NOT EXISTS "StorageReservation" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "companyId" TEXT NOT NULL REFERENCES "Company"("id") ON DELETE CASCADE,
    "uploadId" TEXT NOT NULL UNIQUE,
    "sizeBytes" BIGINT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "ImpersonationSession" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "platformAdminId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
    "targetCompanyId" TEXT NOT NULL REFERENCES "Company"("id") ON DELETE CASCADE,
    "targetUserId" TEXT,
    "reason" TEXT NOT NULL,
    "sessionTokenHash" TEXT NOT NULL UNIQUE,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "revocationReason" TEXT,
    "ipAddress" TEXT,
    "userAgent" TEXT
);

CREATE TABLE IF NOT EXISTS "PlatformAuditLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "action" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "actorId" TEXT NOT NULL,
    "actorEmail" TEXT NOT NULL,
    "targetTenant" TEXT,
    "targetEntity" TEXT,
    "targetId" TEXT,
    "details" JSONB,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
```

---

# 17. Corrected Work Package Roadmap (WP-SaaS-01 through WP-SaaS-06)

```
+==================================================================================================+
|                              SAAS FOUNDATION WORK PACKAGE ROADMAP                                |
+==================================================================================================+
|                                                                                                  |
|   WP-SaaS-01: Schema Foundation & Additive Migrations                                            |
|   - Add models: SubscriptionPlan, PlanEntitlement, Subscription, SubscriptionHistory,            |
|     CompanyModule, StorageReservation, ImpersonationSession, PlatformAuditLog                   |
|   - Add nullable Company.status and nullable Company.code                                        |
|   - Acceptance: 0 destructive DDL changes; existing tenant queries 100% operational              |
|                                         |                                                        |
|                                         v                                                        |
|   WP-SaaS-02: Read-Only Tenant Reconciliation & Usage Audit                                      |
|   - Execute non-destructive audit script against live database                                  |
|   - Classify all tenants into the 7 operational anomaly buckets                                  |
|   - Measure physical storage binaries vs DB metadata                                             |
|   - Produce Proposed Backfill Mapping Ledger                                                     |
|   - Acceptance: 100% of tenants categorized; 0 database writes; formal ledger report             |
|                                         |                                                        |
|                                         v                                                        |
|   WP-SaaS-03: Platform Control Plane, Air-Gap & Bootstrap CLI                                    |
|   - Implement PlatformAdminGuard & /api/v1/platform/* routes                                     |
|   - Remove ambient bypass in PermissionsGuard; eliminate undefined companyId leakage             |
|   - Implement idempotent CLI bootstrap: npm run platform:bootstrap-admin                        |
|   - Acceptance: 100% air-gap direct API tests pass; zero privilege escalation                    |
|                                         |                                                        |
|                                         v                                                        |
|   WP-SaaS-04: 5-Tier Entitlements Engine & Storage Quota Governance                              |
|   - Implement 5-tier ModuleEntitlementGuard & @RequireModule() decorator                         |
|   - Implement atomic pre-upload reservations (StorageReservation) & quota calculator             |
|   - Support compatibility mode for LEGACY_UNREVIEWED tenants                                     |
|   - Acceptance: All 12 canonical matrix scenarios pass; concurrent upload reservation tests pass |
|                                         |                                                        |
|                                         v                                                        |
|   WP-SaaS-05: Stateful Support Impersonation & Tamper-Evident Audit                              |
|   - Implement stateful ImpersonationSession with 15-min TTL & instant server-side revocation     |
|   - Enforce hardcoded sensitive-operation blocklist (passwords, emails, admin elevation)        |
|   - Implement append-only PlatformAuditLog service with dual actor/effective identity            |
|   - Acceptance: Instant revocation verified; blocked actions reject 403; audit completeness     |
|                                         |                                                        |
|   ============================ [ STRICT AUTHORIZATION GATE ] =================================== |
|   * Product Owner formal review and sign-off on WP-SaaS-02 Reconciliation Mapping Ledger *       |
|                                         |                                                        |
|                                         v                                                        |
|   WP-SaaS-06: Approved Tenant Backfill (Explicitly Gated Package)                                |
|   - Execute chunked, idempotent backfill in small batches (e.g., 10 tenants/batch)               |
|   - Seed LEGACY_GRANDFATHERED plan with dynamic quotas                                           |
|   - Populate Company.code with collision-safe slugs                                              |
|   - Assign subscriptions and modules; checkpoint after each batch                                |
|   - Acceptance: 0 failed batches; 0 customer lockouts; 150/150 E2E tests pass                    |
|                                                                                                  |
+==================================================================================================+
```

---

# 18. API Design

### 18.1 Platform Control Plane Endpoints (`/api/v1/platform/*`)
*Guarded by `JwtAuthGuard` + `PlatformAdminGuard`.*

| Method | Route | Description | Scope | Errors |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/platform/tenants` | List all companies with status, subscriptions, quotas, and user counts | Global | 401, 403 |
| `POST` | `/platform/tenants` | Transactionally provision new company, owner, and trial subscription | Global | 400, 401, 403, 409 |
| `GET` | `/platform/tenants/:id` | Full inspection of tenant subscriptions, modules, quotas, and usage | Cross-tenant | 401, 403, 404 |
| `PUT` | `/platform/tenants/:id/status` | Transition company status (`ACTIVE`, `SUSPENDED`, `ARCHIVED`) | Cross-tenant | 400, 401, 403, 404 |
| `PUT` | `/platform/tenants/:id/overrides` | Set Tier 3 Platform Override (`grant` or `deny` on moduleKey) | Cross-tenant | 400, 401, 403, 404 |
| `POST` | `/platform/tenants/:id/impersonate`| Initiate 15-minute stateful support impersonation session | Cross-tenant | 400, 401, 403, 404 |
| `DELETE`| `/platform/impersonate/:sessionId`| Immediately revoke an active support impersonation session | Global | 401, 403, 404 |
| `GET` | `/platform/plans` | List all available subscription plans and entitlement matrices | Global | 401, 403 |
| `POST` | `/platform/plans` | Create a new subscription tier with quotas and pricing | Global | 400, 401, 403 |
| `PUT` | `/platform/plans/:id` | Update plan quotas, prices, or default entitled modules | Global | 400, 401, 403, 404 |
| `GET` | `/platform/audit-logs` | Query paginated, filterable platform audit trail | Global | 401, 403 |

### 18.2 Tenant Business & SaaS Endpoints (`/api/v1/*`)
*Guarded by `JwtAuthGuard` + `PermissionsGuard` (scoped strictly to `user.companyId`).*

| Method | Route | Description | Permission | Errors |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/companies/me/subscription` | Current subscription tier, status, period, and quotas | `company.view` | 401, 403 |
| `GET` | `/companies/me/entitlements` | List effective entitled modules for launcher hydration | Authenticated User | 401, 403 |
| `PUT` | `/companies/me/modules/:key/toggle`| Operational module toggle (`isEnabled = true/false`) | `company.manage_settings`| 400, 401, 403 |
| `GET` | `/companies/me/storage-usage` | Breakdown of consumed storage vs. quota limit | `company.view` | 401, 403 |
| `POST`| `/storage/reserve` | Atomic pre-upload reservation request | `crm.create` / `tasks.create` | 400, 401, 403 |

---

# 19. Security Threat Model (STRIDE)

| Threat Category | Potential Attack Vector | System Defense & Mitigation |
| :--- | :--- | :--- |
| **Spoofing** | Attacker crafts a forged JWT claiming `isPlatformAdmin = true` or `isImpersonation = true`. | Strong HMAC/RSA verification via `JwtStrategy`; impersonation tokens validated statefully against `ImpersonationSession` table in DB. |
| **Tampering** | Rogue admin alters `PlatformAuditLog` or resets subscription history. | PostgreSQL user permissions revoke `UPDATE` and `DELETE` on `PlatformAuditLog` and `SubscriptionHistory`; append-only application architecture. |
| **Repudiation** | Operator denies executing a destructive tenant suspension or override. | Full audit logging captures operator ID, email, IP address, user agent, target entity, and serialized parameters on every mutation. |
| **Information Disclosure** | Bare Platform Admin token accesses tenant routes, causing Prisma query without `companyId` filter to dump all tenant data. | **Eliminated by Air-Gap:** `PermissionsGuard` rejects bare Platform Admin tokens on tenant routes (`403 Forbidden`). |
| **Denial of Service** | Concurrent malicious uploads flood storage to exhaust disk space and exceed subscription quota. | Two-phase atomic pre-upload reservations (`StorageReservation`) track pending bytes; uploads reject at 100% quota limit. |
| **Elevation of Privilege** | Tenant user attempts to join a second company or modify `CompanyMembership` to acquire `SUPER_ADMIN`. | PostgreSQL physical unique constraint `CompanyMembership.userId @unique` guarantees 1 user = 1 company. Unalterable via API. |

---

# 20. Comprehensive Testing Matrix

The testing strategy validates the entire SaaS Foundation through real HTTP requests against the local PostgreSQL test database (`darrow_dev`). Existing tests will not be weakened or deleted.

| Test Category | Target Suite | Scenarios Tested | Expected Outcome |
| :--- | :--- | :--- | :--- |
| **Invariant & Tenancy** | `test/one-account-one-company.e2e-spec.ts` | 1. User registers Company A; attempts to register Company B.<br>2. Company owner attempts to accept invitation to Company C.<br>3. Direct DB insert of duplicate `userId` in `CompanyMembership`. | 1. `403 Forbidden`<br>2. `400 BadRequest`<br>3. DB unique constraint violation (`23505`). |
| **Platform Air-Gap** | `test/platform-airgap.e2e-spec.ts` | 1. Bare Platform Admin token calls `GET /api/v1/crm/deals`.<br>2. Tenant user calls `GET /api/v1/platform/tenants`.<br>3. Bare Platform Admin token calls `GET /api/v1/tasks`. | 1. `403 Forbidden (Air-gap violation)`<br>2. `403 Forbidden (Platform admin only)`<br>3. `403 Forbidden (Air-gap violation)`. |
| **Entitlement Precedence** | `test/entitlements.e2e-spec.ts` | 1. Run all 12 canonical combinations in Section 10.2.<br>2. Tier 3 explicit deny vs. Owner role.<br>3. Suspended subscription vs. entitled module. | 100% compliance with expected HTTP status codes (`200`, `402`, `403`, `404`). |
| **Storage Quotas** | `test/storage-quota.e2e-spec.ts` | 1. Upload at 85% quota (Pass).<br>2. Upload at 92% quota (Pass + warning header).<br>3. Upload exceeding 100% quota (Reject `400`).<br>4. Concurrent upload race condition.<br>5. File download at 120% quota. | 1. `201 Created`<br>2. `201 Created` + Warning header<br>3. `400 BadRequest`<br>4. Exactly 1 passes, 1 rejected<br>5. `200 OK` (Downloads never blocked). |
| **Stateful Impersonation** | `test/impersonation.e2e-spec.ts` | 1. Create 15-min session; make business calls.<br>2. Call `PUT /auth/password` during session.<br>3. Revoke session via platform API; re-test call.<br>4. Expired session (> 15 min). | 1. `200 OK` (Audited)<br>2. `403 Forbidden (Blocked action)`<br>3. `401 Unauthorized (Session revoked)`<br>4. `401 Unauthorized (Session expired)`. |
| **Regression Baselines** | Existing E2E test suites | Run full existing CRM and Tasks E2E test suites (150 tests). | **150 / 150 PASS** (Zero customer regression). |

---

# 21. Deployment Strategy

A phased expand-and-contract deployment model will be executed across three sequential deployment windows:

1. **Window 1 (Schema & Model Expansion):**
   - Apply additive PostgreSQL migration script (`ALTER TABLE ... ADD COLUMN IF NOT EXISTS`, `CREATE TABLE IF NOT EXISTS`).
   - Register migration baseline in Prisma tracking table.
   - Deploy backend code with SaaS models included in Prisma client.
   - Old backend instances remain 100% compatible (all new columns nullable).
2. **Window 2 (Platform Control Plane & Air-Gap Activation):**
   - Deploy NestJS backend containing `PlatformAdminGuard`, air-gapped `PermissionsGuard`, and `ModuleEntitlementGuard`.
   - Compatibility layer keeps existing `LEGACY_UNREVIEWED` tenants operational.
   - Run CLI bootstrap: `npm run platform:bootstrap-admin -- --email=<owner-email>`.
3. **Window 3 (Controlled Tenant Backfill & Entitlement Rollout):**
   - Execute approved Backfill Mapping Ledger (WP-SaaS-06) in small batches (10 tenants/batch) with automated checkpointing.
   - Enable full 5-tier entitlement enforcement.
   - Transition completed.

---

# 22. Rollback & Recovery Runbooks

| Failure Scenario | Trigger Condition | Automated / Manual Action | Recovery Time Objective (RTO) |
| :--- | :--- | :--- | :--- |
| **Schema Migration Failure** | DDL syntax error or lock timeout during DDL execution | Migration runs in explicit transaction block; rolls back automatically on error. Tables remain unchanged. | $< 1$ minute |
| **Accidental Legacy Tenant Lockout** | Existing tenant receives `402` or `403` on CRM/Tasks after deployment | **Emergency Rollback Toggle:** Execute SQL to restore compatibility mode: `UPDATE "CompanyModule" SET "platformOverride" = true WHERE "companyId" = $1;` | $< 5$ minutes |
| **Air-Gap False Positives** | Legitimate internal automated jobs blocked by air-gap guard | Whitelist internal system service tokens using dedicated machine identities (`actorId: "SYSTEM_WORKER"`). | $< 15$ minutes |
| **Storage Reservation Leak** | Phantom reservations consume tenant quota due to network failures | Run manual reservation purge: `UPDATE "StorageReservation" SET "status" = 'RELEASED' WHERE "status" = 'PENDING' AND "expiresAt" < NOW();` | $< 2$ minutes |

---

# 23. Remaining Technical Limitations

In accordance with project standards established in WP-09, the following technical limitations are explicitly documented:

1. **Prisma Baseline Tracking:** The development database was provisioned via `prisma db push`; Prisma's internal `_prisma_migrations` table does not reflect historical DDL. All future migrations must be additive and resolved via `prisma migrate resolve --applied`.
2. **Legacy Firebase Attachments:** Historical file attachments hosted on Google Firebase Cloud Storage have not been bulk-migrated to local persistent disk. Legacy Firebase URLs remain supported in read-only format; new attachments utilize the NestJS `StorageService`.
3. **Unmetered Profile Avatars & Logos:** User profile avatars and company logos stored in `Company.settings` (JSONB) are currently unmetered against the storage quota. Their footprint is negligible (< 2 MB per tenant), but formal metering will be incorporated in a future storage cleanup sprint.
4. **Task Notifications Dependency:** `task-notifications.service.ts` retains an active Firestore dependency for push notifications. This is scheduled for decoupling in WP-10.
5. **Gated Tenant Backfill:** WP-SaaS-06 cannot be executed until the Product Owner reviews and signs off on the WP-SaaS-02 Reconciliation Mapping Ledger.

---

# 24. Exact Files Inspected

The following 18 source, configuration, and documentation files were directly inspected in the repository:

1. `backend/prisma/schema.prisma` (Lines 1–1005: User, Company, Membership, Storage, CRM, Tasks models)
2. `backend/prisma/migrations/20261112135100_enforce_one_membership_per_user/migration.sql` (Lines 1–7)
3. `backend/src/auth/guards/permissions.guard.ts` (Lines 1–98: Ambient privilege escalation audit)
4. `backend/src/auth/strategies/jwt.strategy.ts` (Lines 1–75: JWT claims and companyId binding)
5. `backend/src/companies/companies.service.ts` (Lines 1–131: Tenant creation & membership binding)
6. `backend/src/companies/companies.controller.ts` (Lines 1–93: Tenant HTTP endpoints)
7. `backend/src/crm/attachments.controller.ts` (Lines 1–199: CRM attachment endpoints & upload handling)
8. `backend/src/crm/attachments.service.ts` (Lines 1–250: CRM attachment CRUD & physical file deletion)
9. `backend/src/tasks/task-attachments.controller.ts` (Lines 1–147: Task attachment uploads & validation)
10. `backend/src/storage/storage.service.ts` (Lines 1–47: Storage abstraction service)
11. `backend/src/storage/local-storage.adapter.ts` (Lines 1–82: Local filesystem adapter & traversal prevention)
12. `backend/src/storage/storage.interface.ts` (Lines 1–25: Storage adapter contracts)
13. `backend/test/one-account-one-company.e2e-spec.ts` (Lines 1–907: 1 account = 1 company test suite)
14. `SAAS_FOUNDATION_PHASE2_IMPLEMENTATION_PLAN.md` (Lines 1–807: Phase 2 blueprint)
15. `SAAS_FOUNDATION_PHASE2_1_BLOCKING_REVIEW.md` (Lines 1–363: Phase 2.1 blocking review)
16. `SAAS_FOUNDATION_IMPLEMENTATION_SCOPE.md` (Lines 1–220: SaaS Foundation scope specification)
17. `WP09_OFFICIAL_ACCEPTANCE_CLOSURE.md` (Lines 1–245: WP-09 acceptance baseline & documented limitations)
18. `promt.txt` (Lines 1–121: Acceptance closure instructions and historical context)

---

# 25. Git Baseline Verification

```
Repository Root: E:\real projects\DArrow\NewDArrow\d-arrow-business
Active Branch: main
Local HEAD Commit: 068d160 docs(architecture): add SaaS platform control plane and custom modules engine specifications
Origin HEAD Commit: 15f937e fix(crm): close migration and production verification
Merge Base: 15f937e5e0b0b183cbba78799268c549b86de545
Status Ahead: Exactly 3 commits ahead of origin/main (6958e34, a9d7636, 068d160).
Working Tree Status: Clean application source code. Zero staged changes.
```

---

# 26. Mutation and Safety Confirmation

As mandated by the strict read-only execution boundary for Phase 2.2:

- **Source code modifications:** **0** (Zero lines modified)
- **Prisma schema modifications:** **0** (Zero lines modified)
- **Migration files created or executed:** **0** (Zero migrations created)
- **SQL executed against database:** **0** (Zero SQL statements run)
- **Database writes performed:** **0** (Zero records inserted, updated, or deleted)
- **Firebase mutations:** **0** (Zero calls to Firebase)
- **Git mutations (commits, branch changes, resets, pushes):** **0** (Zero git mutations)
- **Deployment executions:** **0** (Zero deployments)

---

## Final Architecture Verdict

# **READY WITH DOCUMENTED TECHNICAL LIMITATIONS**

All architectural, security, relational, and operational requirements have been reconciled and locked into this definitive blueprint. Routine technical decisions are closed. 

Phase 3 implementation (commencing with WP-SaaS-01 Schema Foundation) is fully unblocked and ready for execution upon receiving explicit developer authorization.

**STOP — Awaiting authorization to begin Phase 3 implementation.**
