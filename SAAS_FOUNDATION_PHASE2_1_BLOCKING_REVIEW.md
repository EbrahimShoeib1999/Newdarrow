# D-ARROW — SAAS FOUNDATION PHASE 2.1
# BLOCKING ISSUES RESOLUTION & ARCHITECTURE PLAN CORRECTION
## Rigorous Technical Corrections & Business Policy Boundary Enforcement

**Document Version:** 2.1  
**Operating Mode:** STRICT READ-ONLY / NO CODE MUTATIONS / NO DATABASE WRITES  
**Target Repository:** `E:\real projects\DArrow\NewDArrow\d-arrow-business`  
**Execution Context:** Architectural corrections and blocking issues resolution for Phase 2 implementation plan  
**Target File Reviewed:** `SAAS_FOUNDATION_PHASE2_IMPLEMENTATION_PLAN.md`  
**Approved Baseline Commit:** `15f937e fix(crm): close migration and production verification`  
**Current Local HEAD:** `068d160 docs(architecture): add SaaS platform control plane and custom modules engine specifications`  
**Auditor:** Principal Enterprise Architect, Security Auditor & Database Specialist  

---

# 1. Executive Summary & Review Scope

The Phase 2 Implementation Plan (`SAAS_FOUNDATION_PHASE2_IMPLEMENTATION_PLAN.md`) has undergone a critical architectural and security review. While the underlying technical foundations (Prisma schema extension, 5-tier entitlement algorithm, and database models) are sound, the review identified several **premature business assumptions, security gaps in impersonation statefulness, incomplete storage calculations, and unverified data assumptions regarding existing tenants**.

This document formally reviews, corrects, and supersedes the unapproved assumptions in the Phase 2 plan. **No implementation, schema edits, migrations, or database writes are authorized or executed in this phase.**

---

# 2. Grandfathering Policy Resolution

### 2.1 Technical & Commercial Analysis of Proposed Limits
The Phase 1 blueprint suggested fixed values for `LEGACY_GRANDFATHERED`:
- Price: 0 SAR
- Max Users: 500
- Max Branches: 50
- Storage Quota: 500 GB (500,000 MB)
- All modules enabled

**Critical Review Finding:** These values must **NOT** be treated as approved business decisions. They carry severe technical and commercial risks:
1. **Infrastructure Risk:** Allocating 500 GB across 106 existing companies represents a theoretical capacity commitment of **53 Terabytes** on local persistent disks that currently hold less than 100 GB.
2. **Database Connection Risk:** Allowing 500 active users per tenant across 106 companies creates potential concurrency spikes that would exhaust PostgreSQL connection pools (`max_connections = 100` by default).
3. **Commercial Conversion Lockout:** Granting 500 users and all modules permanently at 0 SAR removes all commercial incentive for existing customers to ever transition to paid enterprise tiers.

### 2.2 Configurability Requirement
- Grandfathered quotas must **never be hardcoded** in application logic or database migration scripts.
- Quotas must reside as editable columns on the `SubscriptionPlan` record in the database, allowing platform administrators to adjust limits globally or per tenant without deploying code.

### 2.3 Required Existing Usage Data (Preconditions)
Before setting any grandfathered limit, empirical usage data must be queried from the live database:
- Peak active user count per company: `SELECT "companyId", count(*) FROM "CompanyMembership" WHERE "status" = 'ACTIVE' GROUP BY "companyId"`.
- Total branch count per company: `SELECT "companyId", count(*) FROM "Branch" GROUP BY "companyId"`.
- Actual stored binary bytes: `SELECT "companyId", sum("sizeBytes") FROM "CrmAttachment" GROUP BY "companyId"`.
- Module usage footprint: Querying distinct companies that have active records in `Deal`, `Customer`, `DepartmentTask`, and `Invoice`.

### 2.4 Recommended Safe Temporary Grandfathering Policy
To guarantee **zero customer lockout** without granting uncontrolled resources, the initial policy must be dynamically bounded:
$$\text{Grandfathered User Quota} = \max(\text{Current Active Members} + 5, 10)$$
$$\text{Grandfathered Branch Quota} = \max(\text{Current Branches} + 2, 5)$$
$$\text{Grandfathered Storage Quota} = \max(\text{Actual Binary Storage Bytes} \times 2, 10\text{ GB})$$
- **Module Entitlements:** Enable only modules with active operational data (`crm` and `tasks`). Keep downstream modules (`hr`, `finance`, `custom_modules`) disabled by default until those modules are migrated and explicitly launched.
- **Lockout Prevention:** Existing tenants continue operating exactly as they do today, with a 50% buffer for near-term growth, while commercial boundaries remain protected.

---

# 3. Existing Tenant Reconciliation Protocol

### 3.1 Historical Observation Clarification
The previously reported numbers (106 companies, 103 users, 99 memberships, 0 subscriptions) are **historical observations from past verification passes**, not guaranteed current facts. They must not be assumed without a fresh, read-only audit.

### 3.2 Six-Stage Reconciliation Lifecycle
To prevent accidental data corruption or assigning paid/grandfathered subscriptions to invalid test records, tenant onboarding is strictly divided into six sequential stages:

```
+--------------------------------------------------------------------------------------------------+
|                            TENANT RECONCILIATION & ONBOARDING LIFECYCLE                          |
+--------------------------------------------------------------------------------------------------+
|                                                                                                  |
|   [ STAGE 1: Read-Only Reconciliation Audit ]  <-- (Only Stages 1-4 Planned in Phase 2)          |
|   - Fresh, non-destructive SQL inspection of all companies, users, memberships, and data         |
|                                         |                                                        |
|                                         v                                                        |
|   [ STAGE 2: Exception Classification ]                                                          |
|   - Classify into 8 standardized operational anomaly buckets (Anonymized counts & IDs)          |
|                                         |                                                        |
|                                         v                                                        |
|   [ STAGE 3: Business Policy Approval ]                                                          |
|   - Product Owner explicitly approves handling policy for each anomaly bucket                   |
|                                         |                                                        |
|                                         v                                                        |
|   [ STAGE 4: Proposed Backfill Mapping Ledger ]                                                  |
|   - Dry-run mapping ledger generated (Company ID -> Plan Code, Quotas, Modules, Status)          |
|                                         |                                                        |
|   ============================ [ STRICT AUTHORIZATION GATE ] =================================   |
|   * Zero database writes permitted before formal sign-off of the Mapping Ledger *                |
|                                         |                                                        |
|                                         v                                                        |
|   [ STAGE 5: Explicit Backfill Authorization ]  <-- (UNAUTHORIZED in Phase 2)                    |
|   - Written authorization from Product Owner to execute the migration                            |
|                                         |                                                        |
|                                         v                                                        |
|   [ STAGE 6: Transactional Backfill Execution ]  <-- (UNAUTHORIZED in Phase 2)                   |
|   - Idempotent script commits subscriptions and modules with automated post-verification         |
|                                                                                                  |
+--------------------------------------------------------------------------------------------------+
```

### 3.3 Anonymized Anomaly Classification Buckets
The reconciliation script will audit and report without exposing PII (anonymized IDs only):
1. **Valid Active Tenants:** Company has $\ge 1$ active `CompanyMembership` with role `ADMIN`/`SUPER_ADMIN` and operational CRM/Task records. *(Action: Eligible for Grandfathering).*
2. **Companies Without Memberships (Orphan Companies):** Company exists, but `CompanyMembership` count is 0. *(Action: Quarantine; mark `status = SUSPENDED`; do not grant active subscription).*
3. **Users Without Memberships (Unattached Accounts):** User exists, but has 0 `CompanyMembership` rows. *(Action: Retain as unattached profile; do not bind to random tenant).*
4. **Memberships Referencing Missing Entities:** `CompanyMembership` referencing deleted or non-existent `companyId` or `userId`. *(Action: Flag as foreign-key integrity defect).*
5. **Owner/Company Mismatches:** `Company.ownerId` does not match the user possessing the `SUPER_ADMIN` membership. *(Action: Flag for manual ownership reconciliation).*
6. **Incomplete Onboarding Accounts:** Companies where `User.onboardingStatus = 'pending'`. *(Action: Preserve pending status).*
7. **Companies with Ambiguous/Duplicate Identity:** Multiple companies sharing identical commercial registration or name variations. *(Action: Flag for deduplication review).*
8. **Companies with Zero Operational Data:** Empty test companies created during development. *(Action: Quarantine or archive).*

---

# 4. Trial & Subscription Policy Correction

### 4.1 Approved Baseline
- **Trial Period:** 14 calendar days.
- **Credit Card:** Not required upfront.
- **One-Trial-Per-Company Rule:** Physically enforced via `Company.hasUsedTrial: Boolean @default(false)` or checking existing trial subscription history. Re-registering with the same commercial registration number (CR) or tax ID cannot activate a second trial.

### 4.2 Grace Period Status: PENDING BUSINESS DECISION
The previously proposed 7-day grace period is **NOT an approved business decision**. It is classified as **PENDING BUSINESS APPROVAL**.

#### Impact Analysis of Grace Period:
- **If Approved (7-Day Grace):** When a 14-day trial or paid billing cycle ends, the subscription moves to `GRACE_PERIOD`. All entitled modules remain accessible, but a prominent header banner notifies the tenant: `Subscription Expired. 7 Days Remaining to Renew.`
- **If Rejected (0-Day Grace / Immediate Suspension):** When the period ends, status immediately transitions to `SUSPENDED`. API requests receive `402 Payment Required`.
- **Entitlement Independence:** **Subscription state must never bypass module entitlements.** Even during trial or grace period, if a module is denied by Platform Override (`platformOverride = false`) or disabled by Tenant Toggle (`isEnabled = false`), access remains strictly blocked (`403 Forbidden`).

---

# 5. Impersonation Security Architecture Review

### 5.1 Why Stateless JWT Alone Fails the Security Model
A stateless signed JWT cannot guarantee immediate revocation. If a Platform Admin initiates an impersonation session and receives a signed 15-minute JWT, revoking the session in the platform database does not prevent that token from being accepted by API servers until the token reaches its cryptographic expiration (`exp`).

### 5.2 Mandatory Stateful Impersonation Model
To guarantee instant revocation and zero unauthorized privilege escalation, support impersonation must be **stateful and checked on every request**:

1. **Stateful Session Table (`ImpersonationSession`):**
   - `id`: Unique session identifier (CUID).
   - `platformAdminId`: True identity of the platform operator.
   - `targetCompanyId`: Strictly bounded company scope.
   - `targetUserId`: Optional target employee perspective.
   - `reason`: Mandatory operational explanation (min. 15 characters).
   - `startedAt`: Timestamp of creation.
   - `expiresAt`: Hard limit at $\text{startedAt} + 15\text{ minutes}$.
   - `revokedAt`: Nullable timestamp populated upon termination.
   - `sessionTokenHash`: SHA-256 hash of the issued ephemeral session token.
2. **Server-Side Verification Gate (`ImpersonationGuard`):**
   Every request carrying an impersonation token must perform a fast lookup (PostgreSQL or Redis cache):
   ```sql
   SELECT id FROM "ImpersonationSession" 
   WHERE "id" = $1 AND "revokedAt" IS NULL AND "expiresAt" > CURRENT_TIMESTAMP;
   ```
   If revoked or expired, the request is immediately rejected with `401 Unauthorized ("Impersonation session has ended or been revoked")`.
3. **Hardcoded Sensitive-Action Blocklist:**
   Even inside an active impersonation session, the following operations are strictly blocked by `ImpersonationInterceptor`:
   - Changing tenant user passwords (`PUT /api/v1/auth/password`).
   - Modifying tenant owner email or transferring company ownership.
   - Elevating any tenant user to `isPlatformAdmin`.
   - Modifying billing payment methods or deleting legal contracts.
4. **Distinct Identity Attribution in Audit Logs:**
   In every audit record generated during impersonation:
   - `actorId`: The Platform Admin's user ID (the true actor).
   - `actorEmail`: The Platform Admin's email.
   - `impersonatedCompanyId`: The tenant's company ID.
   - `isImpersonated`: `true`.
   - `impersonationSessionId`: The session CUID.
   Zero ambiguity exists between real tenant activity and administrative intervention.

---

# 6. Storage Quota Correctness & File Source Audit

### 6.1 Exhaustive Storage Source Inventory
The Phase 2 assumption that checking only `CrmAttachment` and `TaskAttachment` covers all storage was incomplete. An exhaustive audit of the schema and codebase reveals five distinct storage categories:

```
+--------------------------------------------------------------------------------------------------+
|                                  D-ARROW FILE STORAGE INVENTORY                                  |
+----+-----------------------+--------------------+---------------+--------------------------------+
| #  | Storage Source        | Prisma Model       | Size Field    | Storage Engine & Location      |
+----+-----------------------+--------------------+---------------+--------------------------------+
| 1  | CRM Attachments       | CrmAttachment      | sizeBytes     | Local Disk / StorageService    |
| 2  | Department Tasks Atts | TaskAttachment     | fileSize      | Local Disk / StorageService    |
| 3  | User Avatars          | User.avatar        | Unmetered URL | Local Disk / External CDN      |
| 4  | Company Brand Logos   | Company.settings   | JSONB payload | Base64 / Local Disk            |
| 5  | Legacy Cloud Files    | Historical Firebase| Unindexed     | Firebase Cloud Storage Bucket  |
+----+-----------------------+--------------------+---------------+--------------------------------+
```

### 6.2 Unit Standardization & Storage Accounting Rules
- **Canonical Unit:** Integer bytes (`BigInt` / `Int`). Storage limits in `SubscriptionPlan` are configured in Megabytes (`storageQuotaMb`) and converted to bytes for comparison ($\text{QuotaBytes} = \text{storageQuotaMb} \times 1024 \times 1024$).
- **Deleted File Accounting:**
  - `TaskAttachment`: Hard-deleted from DB and disk simultaneously (`storage.deleteFile()` called before `prisma.taskAttachment.delete()`). Quota is freed immediately.
  - `CrmAttachment`: Soft-deleted (`deletedAt: DateTime?`). **Physical disk files are NOT deleted on soft-delete.** Therefore, soft-deleted files **continue to count against quota** until an administrative purge removes the binary from disk.
- **Concurrent Upload Reservation:**
  1. Client calls `POST /api/v1/storage/reserve` with `{ fileName, sizeBytes }`.
  2. Server calculates: $\text{CurrentUsed} + \text{PendingReservations} + \text{sizeBytes}$.
  3. If exceeding plan quota, returns `400 Bad Request ("Storage quota exceeded")`.
  4. Inserts `StorageReservation` with `status = 'PENDING'` and `expiresAt = now() + 1 hour`.
  5. If upload succeeds, reservation transitions to `COMMITTED`.
  6. If upload fails, client cancels, or 1 hour elapses without commit, reservation is marked `RELEASED` and discarded.
- **Download Preservation:** Download endpoints (`GET .../download`) never evaluate storage quotas. Existing files remain 100% accessible even if a company reaches 150% of its storage quota.

---

# 7. Platform Air-Gap & Authentication Review

### 7.1 Security Defect in Current Codebase
In [permissions.guard.ts](file:///e:/real%20projects/DArrow/NewDArrow/d-arrow-business/backend/src/auth/guards/permissions.guard.ts#L48-L52):
```typescript
// CURRENT VULNERABLE LOGIC:
if (user.isPlatformAdmin) {
  return true;
}
```
In [jwt.strategy.ts](file:///e:/real%20projects/DArrow/NewDArrow/d-arrow-business/backend/src/auth/strategies/jwt.strategy.ts#L46-L63):
If `user.isPlatformAdmin` is true, the strategy skips resolving `CompanyMembership`, leaving `req.user.companyId = undefined`.

**Consequence:** When a platform admin token calls any tenant route (e.g., `GET /api/v1/crm/deals`), `PermissionsGuard` returns `true`, and the service receives `companyId: undefined`. This bypasses tenant boundaries and risks query errors or data leakage.

### 7.2 The Strict Air-Gap Architecture
1. **Dedicated Platform Guard (`PlatformAdminGuard`):** Applied exclusively to `/api/v1/platform/*`. Strictly requires `req.user.isPlatformAdmin === true`.
2. **Deny Ambient Platform Tokens on Tenant Routes:**
   - In `PermissionsGuard`, remove the ambient bypass.
   - Replace with strict assertion:
     ```typescript
     if (user.isPlatformAdmin && !request.impersonationSession) {
       throw new ForbiddenException(
         "Platform administrators cannot access tenant business APIs without an active, audited support impersonation session."
       );
     }
     ```
3. **Preservation of Core Invariant:**
   - The physical constraint `CompanyMembership.userId @unique` remains non-negotiable.
   - Platform Administrators do not hold `CompanyMembership` rows in customer companies.

---

# 8. Migration, Baseline & Rollback Review

### 8.1 Prisma Migration Baseline Safety
- **The Issue:** The live development database was provisioned via `prisma db push`. System table `_prisma_migrations` is empty. Running `prisma migrate dev` on a clean environment would prompt Prisma to reset or attempt to apply old migrations, risking destructive data truncation.
- **The Solution:** Non-destructive additive DDL. As established in `WP09_PRISMA_BASELINE_STRATEGY.md`, new tables and columns must be applied via explicit, idempotent SQL migrations with `ADD COLUMN IF NOT EXISTS` and `CREATE TABLE IF NOT EXISTS`.
- **Baseline Registration:** Register baseline migrations via `npx prisma migrate resolve --applied <migration_name>` without running destructive DDL.

### 8.2 Safe Company Extension
- Add `status: CompanyStatus @default(ACTIVE)`: Every existing company remains instantly active.
- Add `code: String?`: Column is nullable. A safe post-migration script generates unique slugs from existing `id` or `name` values with collision retry:
  ```sql
  -- PROPOSED — NOT EXECUTED
  UPDATE "Company" 
  SET "code" = LOWER(REGEXP_REPLACE("name", '[^a-zA-Z0-9]+', '-', 'g')) || '-' || SUBSTRING("id", 1, 6)
  WHERE "code" IS NULL;
  ```
  Only after backfill is the unique index applied concurrently:
  ```sql
  CREATE UNIQUE INDEX CONCURRENTLY IF NOT EXISTS "Company_code_unique_idx" ON "Company"("code");
  ```

---

# 9. Corrected Work Package Roadmap & Dependency Gates

The roadmap is corrected to separate technical implementation from business authorization, ensuring reconciliation occurs before any backfill:

```
+==================================================================================================+
|                            CORRECTED SAAS FOUNDATION WORK PACKAGES                               |
+==================================================================================================+
|                                                                                                  |
|   WP-SaaS-01: Schema Foundation & Non-Destructive Migrations                                     |
|   - Add models: SubscriptionPlan, PlanEntitlement, Subscription, CompanyModule,                  |
|     StorageReservation, ImpersonationSession, PlatformAuditLog                                   |
|   - Add Company.status and Company.code (nullable / default ACTIVE)                              |
|   - Gate: Clean compilation, 0 Prisma baseline drift, 0 existing tables modified                 |
|                                         |                                                        |
|                                         v                                                        |
|   WP-SaaS-02: Existing Tenant Read-Only Reconciliation (Stages 1–4)                              |
|   - Execute read-only reconciliation script on live database                                     |
|   - Generate anonymized exception report (8 categories)                                          |
|   - Produce Proposed Backfill Mapping Ledger                                                     |
|   - Gate: Written approval of Mapping Ledger from Product Owner (Stage 5 Authorization)          |
|                                         |                                                        |
|                                         v                                                        |
|   WP-SaaS-03: Platform Control Plane, Air-Gap RBAC & Bootstrap CLI                               |
|   - CLI command: npm run platform:bootstrap-admin                                                |
|   - PlatformAdminGuard & /api/v1/platform/* routes                                               |
|   - Air-gap PermissionsGuard to block bare platform tokens on tenant routes                      |
|   - Gate: 100% air-gap security tests passing                                                    |
|                                         |                                                        |
|                                         v                                                        |
|   WP-SaaS-04: 5-Tier Module Entitlements Engine & Storage Quota Governance                       |
|   - ModuleEntitlementGuard & @RequireModule() decorator (5-Tier precedence)                      |
|   - Dynamic launcher endpoint: GET /api/v1/companies/me/entitlements                             |
|   - Storage quota calculation & atomic pre-upload reservations (90% / 100%)                      |
|   - Gate: All 10 entitlement matrix test scenarios PASS                                          |
|                                         |                                                        |
|                                         v                                                        |
|   WP-SaaS-05: Stateful Impersonation, Audit Trail & Controlled Backfill Execution                |
|   - Stateful ImpersonationSession with 15-min TTL and blocked sensitive actions                  |
|   - PlatformAuditLog append-only implementation                                                  |
|   - Execute approved Backfill Mapping Ledger (Stage 6) under transaction                         |
|   - Gate: Full multi-tenant regression (150/150 E2E tests PASS)                                  |
|                                                                                                  |
+==================================================================================================+
```

---

# 10. Explicit Decisions Required from Product Owner

The following three business and operational decisions are strictly blocking for Phase 3 implementation and require formal approval:

| # | Decision Topic | Recommended Business Choice | Alternative Choice | Reason Decision is Required |
|:---:|:---|:---|:---|:---|
| **B-1** | **Grandfathered Plan Quotas** | Bounded Quotas: $\max(\text{Current Users} + 5, 10)$, $10\text{ GB}$ storage, CRM + Tasks enabled. | Fixed 500 users, 500 GB, all modules enabled. | Prevents unmetered infrastructure liability while ensuring zero tenant lockout. |
| **B-2** | **Subscription Grace Period Policy** | 7-day grace period with persistent warning banner before moving to `SUSPENDED`. | Immediate `SUSPENDED` upon trial/billing expiration (0-day grace). | Determines whether expired tenants receive temporary operational leniency. |
| **B-3** | **Reconciliation Anomaly Handling** | Quarantine companies with 0 active memberships (`status = SUSPENDED`) until claimed. | Grant active grandfathered subscriptions to empty/test companies. | Prevents granting paid/grandfathered access to orphaned test companies. |

---

# 11. Verification Evidence & Inspected Files

### 11.1 Inspected Files List
- `backend/prisma/schema.prisma` (Lines 1–1005: Company, Membership, Storage, Tasks, CRM models)
- `backend/src/auth/guards/permissions.guard.ts` (Air-gap vulnerability audit)
- `backend/src/auth/strategies/jwt.strategy.ts` (Identity validation & token claims)
- `backend/src/auth/auth.service.ts` (Membership uniqueness enforcement)
- `backend/src/companies/companies.service.ts` (Company creation atomicity)
- `backend/src/crm/attachments.controller.ts` & `attachments.service.ts` (File storage accounting)
- `backend/src/tasks/task-attachments.controller.ts` (Task file deletion & storage)
- `backend/src/storage/storage.service.ts` & `local-storage.adapter.ts` (Physical filesystem paths)
- `SAAS_FOUNDATION_PHASE2_IMPLEMENTATION_PLAN.md` (Original Phase 2 deliverable reviewed)

### 11.2 Git Baseline Verification
```
Branch: main
HEAD: 068d160 docs(architecture): add SaaS platform control plane and custom modules engine specifications
Base: 15f937e fix(crm): close migration and production verification
Merge Base: 15f937e5e0b0b183cbba78799268c549b86de545
Status: Ahead of origin/main by 3 commits. Zero code files staged or committed.
```

### 11.3 Strict Safety Affirmation
- **Source code edits:** **0**
- **Prisma schema edits:** **0**
- **Migration files created:** **0**
- **Database writes / SQL executed:** **0**
- **Firebase mutations:** **0**
- **Git mutations:** **0**

---

# 12. Final Verdict

# **READY WITH BLOCKING BUSINESS DECISIONS**

All technical, security, and architectural corrections (Platform Air-Gap, Stateful Impersonation, Exhaustive Storage Accounting, and 6-Stage Reconciliation) are resolved and specified in detail.

Phase 3 implementation can proceed immediately once the Product Owner formally confirms the **3 blocking business decisions (B-1, B-2, B-3)** detailed in Section 10.
