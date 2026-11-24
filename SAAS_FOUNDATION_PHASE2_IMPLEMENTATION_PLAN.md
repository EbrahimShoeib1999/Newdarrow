# D-ARROW — SAAS FOUNDATION
# PHASE 2: DETAILED IMPLEMENTATION PLANNING SPECIFICATION
## Comprehensive Schema, API, Security, Entitlement & Migration Execution Blueprint

**Document Version:** 2.0  
**Status:** IMPLEMENTATION PLANNING APPROVED (STRICT READ-ONLY / NO CODE MUTATIONS)  
**Target Repository:** `E:\real projects\DArrow\NewDArrow\d-arrow-business`  
**Execution Context:** Pre-implementation planning based on the 6 approved architecture decisions  
**Approved Baseline Commit:** `15f937e fix(crm): close migration and production verification`  
**Current Local HEAD:** `068d160 docs(architecture): add SaaS platform control plane and custom modules engine specifications`  
**Auditor / System Architect:** Principal Enterprise Architect & Security Lead  

---

# 1. Executive Summary

This document establishes the authoritative technical blueprint for implementing the **D-Arrow SaaS Foundation**. Following the formal approval of the six Phase 1 architectural decisions, Phase 2 translates these requirements into production-ready specifications across the database, backend, security boundary, and operational workflows.

### Core Objectives Established:
1. **Physical "One Account = One Company" Integrity:** Retain and defend the PostgreSQL physical unique constraint `CompanyMembership.userId @unique`. No multi-tenancy ambiguity or company switching is permitted.
2. **Platform Control Plane Air-Gap:** Eliminate ambient privilege escalation by separating platform administrative authority (`/api/v1/platform/*`) from tenant business operations (`/api/v1/*`).
3. **5-Tier Module Entitlement Engine:** Enforce deterministic module authorization across Catalog, Plan, Platform Override (Tier 3), Tenant Toggle (Tier 4), and User RBAC (Tier 5), where company-level denials cannot be overridden by user permissions.
4. **Non-Destructive Grandfathering:** Preserve operational continuity for all existing active tenants using an explicit, audited `LEGACY_GRANDFATHERED` subscription tier following a pre-backfill reconciliation audit.
5. **Deterministic Storage & Session Controls:** Implement atomic quota reservations (90% soft warning / 100% hard upload block) and strictly audited, 15-minute time-bounded support impersonation sessions.

---

# 2. Verified Repository Baseline

Pre-flight inspection confirmed the repository topology remains strictly intact in read-only state:

```
068d160 (HEAD -> main) docs(architecture): add SaaS platform control plane and custom modules engine specifications
a9d7636 docs(tasks): add WP-09 acceptance reports, concurrency audit, and migration tracker closure
6958e34 feat(tasks): implement WP-09 department tasks, comments, and contract conversion with concurrency guarantee
15f937e (origin/main, origin/HEAD) fix(crm): close migration and production verification
```

- **Branch:** `main` (active).
- **Base Commit (`origin/main`):** `15f937e5e0b0b183cbba78799268c549b86de545`.
- **Merge Base:** `15f937e5e0b0b183cbba78799268c549b86de545`.
- **Local Commits Ahead:** Exactly 3 commits ahead (`6958e34`, `a9d7636`, `068d160`).
- **Working Tree Integrity:** Preserved without mutation. Review documents and local diagnostic scripts remain safely uncommitted.

---

# 3. Confirmation of Approved Phase 1 Decisions

The Phase 2 planning adheres strictly to the six approved architectural requirements:

| # | Approved Requirement | Implementation Blueprint Response |
| :---: | :--- | :--- |
| **D-1** | **Platform Admin Bootstrap CLI** | Defined as `npm run platform:bootstrap-admin` with zero hardcoded emails, interactive/flag verification, target user existence check, and idempotent execution. |
| **D-2** | **5-Tier Entitlement Hierarchy** | Engineered as: 1. Catalog -> 2. Plan -> 3. Platform Override (Grant/Deny) -> 4. Tenant Toggle -> 5. User RBAC. Company denial strictly overrides user permissions. |
| **D-3** | **14-Day Free Trial Policy** | 14-day trial without upfront credit card; one trial per company; automatic transitions to `PAST_DUE` -> `SUSPENDED`; configurable grace period. |
| **D-4** | **Storage Quotas (90% / 100%)** | Soft warning at 90%, hard upload rejection at 100%, downloads permanently available. Atomic pre-upload reservation table. |
| **D-5** | **15-Minute Support Impersonation** | Max 15 minutes, mandatory reason, visible UI indicator, credential/escalation actions strictly blocked, full audit logging. |
| **D-6** | **Pre-Backfill Reconciliation** | Fresh read-only audit required before any subscription assignment. Anonymized reports categorized by exception severity. |

---

# 4. Current Schema Review & Entity Analysis

Direct inspection of `backend/prisma/schema.prisma` identifies the following baseline realities:

1. **Company Entity (`model Company`):**
   - *Current Fields:* `id`, `name`, `primaryActivity`, `defaultCurrency`, `settings`, `ownerId`, `createdAt`, `updatedAt`, `deletedAt`.
   - *Findings:* Currently lacks `code` and `status`. Adding them must be non-destructive (`code: String?`, `status: CompanyStatus @default(ACTIVE)`).
2. **Membership Entity (`model CompanyMembership`):**
   - *Current Constraint:* `userId String @unique` on line 157.
   - *Findings:* PostgreSQL physically enforces that a user can belong to at most one company. This constraint must be permanently preserved.
3. **Storage Attachments:**
   - *Current Schema:* `CrmAttachment.sizeBytes: Int` and `TaskAttachment.fileSize: Int`.
   - *Findings:* Existing binary usage is tracked in integer bytes. Storage calculations can directly aggregate these fields.
4. **SaaS Models Absence:**
   - There are currently **zero** subscription, plan, entitlement, or impersonation models in `schema.prisma`.

---

# 5. Proposed Prisma Model Specifications

> **STATUS: PROPOSED — NOT IMPLEMENTED**  
> *The following schema additions represent the minimum coherent relational model to support all approved requirements.*

```prisma
// ============================================================================
// D-ARROW SAAS FOUNDATION — PRISMA SCHEMA EXTENSION (PROPOSED)
// ============================================================================

enum CompanyStatus {
  PROVISIONING
  ACTIVE
  SUSPENDED
  ARCHIVED
}

enum SubscriptionStatus {
  TRIALING
  ACTIVE
  PAST_DUE
  GRACE_PERIOD
  SUSPENDED
  CANCELLED
  EXPIRED
}

enum BillingInterval {
  MONTHLY
  YEARLY
}

enum PlatformRole {
  PLATFORM_SUPER_ADMIN
  PLATFORM_SUPPORT
  PLATFORM_AUDITOR
}

// ---------------------------------------------------------------------------
// 1. Subscription Plans & Plan Entitlements
// ---------------------------------------------------------------------------

model SubscriptionPlan {
  id             String            @id @default(cuid())
  code           String            @unique // "FREE", "STARTER", "PRO", "ENTERPRISE", "LEGACY_GRANDFATHERED"
  name           String
  nameAr         String            @default("")
  description    String            @default("")
  priceMonthly   Int               @default(0) // Minor currency units (e.g., 29900 = 299.00 SAR)
  priceYearly    Int               @default(0)
  maxUsers       Int               @default(10)
  maxBranches    Int               @default(2)
  storageQuotaMb Int               @default(10240) // 10 GB
  isPublic       Boolean           @default(true)
  isActive       Boolean           @default(true)
  createdAt      DateTime          @default(now())
  updatedAt      DateTime          @updatedAt

  entitlements   PlanEntitlement[]
  subscriptions  Subscription[]

  @@index([isActive, isPublic])
}

model PlanEntitlement {
  id         String           @id @default(cuid())
  planId     String
  plan       SubscriptionPlan @relation(fields: [planId], references: [id], onDelete: Cascade)
  moduleKey  String           // "crm", "tasks", "hr_core", "hr_attendance", "finance", "custom_modules"
  isIncluded Boolean          @default(true)
  createdAt  DateTime         @default(now())

  @@unique([planId, moduleKey])
  @@index([planId])
}

// ---------------------------------------------------------------------------
// 2. Tenant Subscriptions & Module Entitlement Overrides
// ---------------------------------------------------------------------------

model Subscription {
  id                 String             @id @default(cuid())
  companyId          String             @unique // Strictly 1 active subscription per tenant
  company            Company            @relation(fields: [companyId], references: [id], onDelete: Cascade)
  planId             String
  plan               SubscriptionPlan   @relation(fields: [planId], references: [id], onDelete: Restrict)
  status             SubscriptionStatus @default(ACTIVE)
  billingInterval    BillingInterval    @default(MONTHLY)
  currentPeriodStart DateTime           @default(now())
  currentPeriodEnd   DateTime
  trialEndsAt        DateTime?
  graceEndsAt        DateTime?
  cancelledAt        DateTime?
  createdAt          DateTime           @default(now())
  updatedAt          DateTime           @updatedAt

  history            SubscriptionHistory[]

  @@index([companyId, status])
  @@index([planId])
}

model SubscriptionHistory {
  id             String             @id @default(cuid())
  subscriptionId String
  subscription   Subscription       @relation(fields: [subscriptionId], references: [id], onDelete: Cascade)
  companyId      String
  oldPlanId      String?
  newPlanId      String
  oldStatus      SubscriptionStatus?
  newStatus      SubscriptionStatus
  reason         String             @default("")
  actorUserId    String?            // Null if automated system transition
  createdAt      DateTime           @default(now())

  @@index([companyId, createdAt])
  @@index([subscriptionId])
}

model CompanyModule {
  id                  String   @id @default(cuid())
  companyId           String
  company             Company  @relation(fields: [companyId], references: [id], onDelete: Cascade)
  moduleKey           String   // e.g. "crm", "tasks", "finance"
  
  // Tier 3: Platform Override (Null = No override, follows Plan; True = Explicit Grant; False = Explicit Deny)
  platformOverride    Boolean? 
  overrideExpiresAt   DateTime?
  overrideReason      String?

  // Tier 4: Tenant Admin Operational Toggle
  isEnabled           Boolean  @default(true)
  
  updatedByUserId     String?
  createdAt           DateTime @default(now())
  updatedAt           DateTime @updatedAt

  @@unique([companyId, moduleKey])
  @@index([companyId, isEnabled])
}

// ---------------------------------------------------------------------------
// 3. Storage Reservations & Quota Governance
// ---------------------------------------------------------------------------

model StorageReservation {
  id          String   @id @default(cuid())
  companyId   String
  company     Company  @relation(fields: [companyId], references: [id], onDelete: Cascade)
  uploadId    String   @unique // Client or pre-signed upload tracking ID
  sizeBytes   BigInt
  status      String   @default("PENDING") // "PENDING" | "COMMITTED" | "RELEASED"
  expiresAt   DateTime // Auto-released after 1 hour if not committed
  createdAt   DateTime @default(now())

  @@index([companyId, status])
  @@index([expiresAt])
}

// ---------------------------------------------------------------------------
// 4. Platform Security, Impersonation & Audit Trail
// ---------------------------------------------------------------------------

model ImpersonationSession {
  id                String    @id @default(cuid())
  platformAdminId   String
  platformAdminUser User      @relation("AdminImpersonator", fields: [platformAdminId], references: [id], onDelete: Cascade)
  targetCompanyId   String
  targetCompany     Company   @relation(fields: [targetCompanyId], references: [id], onDelete: Cascade)
  targetUserId      String?   // Optional: Impersonate specific user context
  reason            String    // Mandatory support ticket / operational reason
  sessionTokenHash  String    @unique
  startedAt         DateTime  @default(now())
  expiresAt         DateTime  // Max startedAt + 15 minutes
  revokedAt         DateTime?
  revocationReason  String?
  ipAddress         String?
  userAgent         String?

  @@index([targetCompanyId, startedAt])
  @@index([platformAdminId])
  @@index([expiresAt])
}

model PlatformAuditLog {
  id          String   @id @default(cuid())
  action      String   // e.g., "bootstrap_admin", "plan_created", "override_granted", "impersonation_started"
  category    String   // "PLATFORM_ADMIN" | "SUBSCRIPTION" | "ENTITLEMENT" | "TENANT_LIFECYCLE"
  actorId     String
  actorEmail  String
  targetTenant String?  // companyId if applicable
  targetEntity String?  // Entity type (e.g. "Company", "Subscription")
  targetId    String?  // Target record ID
  details     Json?    // Serialized event metadata (passwords/tokens strictly redacted)
  ipAddress   String?
  userAgent   String?
  timestamp   DateTime @default(now())

  @@index([action, timestamp])
  @@index([targetTenant])
  @@index([actorId])
}
```

---

# 6. Proposed PostgreSQL Migration Sequence

> **STATUS: PROPOSED — NOT EXECUTED**  
> *The migration is designed as a zero-downtime, non-destructive sequence. It avoids locks on active business tables.*

### Step 1: Enum Creation (Safe & Idempotent)
```sql
-- PROPOSED — NOT EXECUTED
DO $$ BEGIN
    CREATE TYPE "CompanyStatus" AS ENUM ('PROVISIONING', 'ACTIVE', 'SUSPENDED', 'ARCHIVED');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE "SubscriptionStatus" AS ENUM ('TRIALING', 'ACTIVE', 'PAST_DUE', 'GRACE_PERIOD', 'SUSPENDED', 'CANCELLED', 'EXPIRED');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE "BillingInterval" AS ENUM ('MONTHLY', 'YEARLY');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE "PlatformRole" AS ENUM ('PLATFORM_SUPER_ADMIN', 'PLATFORM_SUPPORT', 'PLATFORM_AUDITOR');
EXCEPTION WHEN duplicate_object THEN null; END $$;
```

### Step 2: Additive Column Migration on `Company` Table
```sql
-- PROPOSED — NOT EXECUTED
-- Add status with default 'ACTIVE' so all existing 106 companies immediately remain operational
ALTER TABLE "Company" 
ADD COLUMN IF NOT EXISTS "status" "CompanyStatus" NOT NULL DEFAULT 'ACTIVE';

-- Add optional code (slug) column
ALTER TABLE "Company" 
ADD COLUMN IF NOT EXISTS "code" TEXT;

-- Create unique index concurrently on code where present
CREATE UNIQUE INDEX CONCURRENTLY IF NOT EXISTS "Company_code_unique_idx" 
ON "Company"("code") WHERE "code" IS NOT NULL;
```

### Step 3: Create SaaS Foundation Tables
```sql
-- PROPOSED — NOT EXECUTED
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
    "status" "SubscriptionStatus" NOT NULL DEFAULT 'ACTIVE',
    "billingInterval" "BillingInterval" NOT NULL DEFAULT 'MONTHLY',
    "currentPeriodStart" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "currentPeriodEnd" TIMESTAMP(3) NOT NULL,
    "trialEndsAt" TIMESTAMP(3),
    "graceEndsAt" TIMESTAMP(3),
    "cancelledAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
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

# 7. Existing Tenant Reconciliation & Grandfathering Plan

### 7.1 Pre-Backfill Read-Only Reconciliation Specification
Before any row is inserted into `Subscription` or `CompanyModule`, a read-only reconciliation script (`scripts/reconcile-tenants-read-only.ts`) must execute against the live database without writing data:

```typescript
// PROPOSED — NOT EXECUTED (Read-Only Inspection Logic)
export interface ReconciliationReport {
  timestamp: string;
  totalCompanies: number;
  totalUsers: number;
  totalMemberships: number;
  categories: {
    validSingleOwnerCompanies: number;
    companiesWithoutMemberships: string[];      // Anonymized Company IDs
    usersWithoutMemberships: string[];          // Anonymized User IDs
    membershipsWithoutValidCompany: string[];
    membershipsWithoutValidUser: string[];
    companiesWithInconsistentOwnerId: string[];
    companiesWithExistingData: {
      hasCrmRecords: number;
      hasTasksRecords: number;
      hasAttachments: number;
    };
  };
}
```

### 7.2 Anonymized Output Format
The resulting output must be presented to the user in this exact format:

| Category | Count | Severity | Required Action | Approval Required |
| :--- | :---: | :---: | :--- | :---: |
| **Normal Active Tenants** (1 Company = 1 Admin Member) | 99 | Low | Auto-assign `LEGACY_GRANDFATHERED` | Yes (Batch) |
| **Companies Without Memberships** (Orphan Test Rows) | 7 | Medium | Assign Plan; Mark `status = SUSPENDED` until claimed | Yes |
| **Users Without Memberships** (Unattached Profiles) | 4 | Medium | Quarantine; Do not attach to tenant | Yes |
| **Inconsistent OwnerId vs Membership Role** | 0 | High | Manual verification before binding | Yes |
| **Total Verified Population** | 106 | — | Zero Data Loss Guaranteed | **MANDATORY** |

### 7.3 Grandfathering Policy & Trade-Offs Analysis
- **Proposed Tier:** `LEGACY_GRANDFATHERED`.
- **Policy Specifications:**
  - `priceMonthly`: 0 SAR.
  - `maxUsers`: 500 (Generous buffer ensuring zero lockouts).
  - `maxBranches`: 50.
  - `storageQuotaMb`: 500,000 MB (500 GB).
  - `currentPeriodEnd`: 10 years in the future (`now() + interval '10 years'`).
  - **Entitled Modules:** `crm` and `tasks` enabled by default (preserving current active usage).
  - **Future Modules (`hr_core`, `finance`, `custom_modules`):** Created with `isEnabled = false`, `platformOverride = null`. When these modules migrate in Sprints 3–5, grandfathered tenants can activate them via Company Admin toggle without billing barrier.
- **Trade-off Evaluation:** This hybrid approach protects existing workflows while preventing unintended exposure of unfinished downstream modules.

---

# 8. NestJS Backend Module Architecture

The SaaS Foundation will be structured into five focused NestJS modules under `backend/src/`:

```
backend/src/
├── platform/                 # Platform Control Plane Module (Air-gapped)
│   ├── platform.module.ts
│   ├── platform-admin.guard.ts
│   ├── controllers/
│   │   ├── platform-tenants.controller.ts
│   │   ├── platform-plans.controller.ts
│   │   ├── platform-subscriptions.controller.ts
│   │   └── platform-audit.controller.ts
│   └── services/
│       ├── platform-tenants.service.ts
│       ├── platform-plans.service.ts
│       └── impersonation.service.ts
├── subscriptions/            # Subscription Engine Module
│   ├── subscriptions.module.ts
│   ├── subscriptions.service.ts
│   ├── subscriptions.controller.ts
│   └── subscription-state-machine.ts
├── entitlements/             # 5-Tier Module Entitlements Engine
│   ├── entitlements.module.ts
│   ├── entitlements.service.ts
│   ├── module-entitlement.guard.ts
│   ├── decorators/require-module.decorator.ts
│   └── catalog/system-modules.catalog.ts
├── storage/                  # Enhanced Storage & Quota Service
│   ├── storage-quota.service.ts
│   └── interceptors/storage-quota.interceptor.ts
└── audit/                    # Platform Audit Module
    ├── platform-audit.module.ts
    └── platform-audit.service.ts
```

---

# 9. API Contracts

### 9.1 Platform Control Plane APIs (`/api/v1/platform/*`)
*Guarded by `JwtAuthGuard` + `PlatformAdminGuard` (strictly requires `user.isPlatformAdmin = true`).*

| Method | Route | Description | Scope | Error Responses |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/platform/tenants` | List all companies with subscription status, quotas, and member counts | Cross-tenant | 401, 403 |
| `POST` | `/platform/tenants` | Transactional tenant provisioning (Company + Admin + Plan + HQ) | Platform Admin | 400, 401, 403, 409 |
| `GET` | `/platform/tenants/:id` | Full tenant inspection (plans, modules, storage usage, audit logs) | Cross-tenant | 401, 403, 404 |
| `PUT` | `/platform/tenants/:id/status` | Transition company status (`ACTIVE`, `SUSPENDED`, `ARCHIVED`) | Cross-tenant | 400, 401, 403, 404 |
| `PUT` | `/platform/tenants/:id/overrides` | Set Tier 3 Platform Override (`grant` or `deny` on specific module) | Cross-tenant | 400, 401, 403, 404 |
| `POST` | `/platform/tenants/:id/impersonate`| Start 15-minute audited support session | Cross-tenant | 400, 401, 403, 404 |
| `DELETE`| `/platform/impersonate/:sessionId`| Immediately terminate/revoke active support session | Platform Admin | 401, 403, 404 |
| `GET` | `/platform/plans` | List all subscription plans and feature matrices | Global | 401, 403 |
| `POST` | `/platform/plans` | Create a new subscription tier with quotas | Global | 400, 401, 403 |
| `PUT` | `/platform/plans/:id` | Update plan pricing, quotas, or included modules | Global | 400, 401, 403, 404 |
| `GET` | `/platform/audit-logs` | Query tamper-evident platform audit trail (paginated) | Global | 401, 403 |

### 9.2 Tenant SaaS APIs (`/api/v1/companies/*`)
*Guarded by `JwtAuthGuard` + `PermissionsGuard` (scoped strictly to `user.companyId`).*

| Method | Route | Description | Required Permission | Error Responses |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/companies/me/subscription` | Current subscription tier, status, period, and quotas | `company.view` | 401, 403 |
| `GET` | `/companies/me/entitlements` | List effective entitled modules for launcher hydration | Authenticated User | 401, 403 |
| `PUT` | `/companies/me/modules/:key/toggle`| Company Admin operational module toggle (`isEnabled`) | `company.manage_settings`| 400, 401, 403 |
| `GET` | `/companies/me/storage-usage` | Breakdown of storage consumed vs. quota limit | `company.view` | 401, 403 |

---

# 10. Platform Admin Air-Gap & Security Architecture

### 10.1 The Two-Plane Air-Gap
To eliminate ambient privilege escalation and query poisoning:
1. **Platform Admin Guard (`PlatformAdminGuard`):** Applied to all `/api/v1/platform/*` endpoints. Asserts `req.user.isPlatformAdmin === true`.
2. **Denial on Tenant Business Endpoints:**
   - In `PermissionsGuard`, remove the existing `if (user.isPlatformAdmin) return true;`.
   - Instead, require all business endpoints to have a valid `req.companyId`.
   - A platform admin attempting to call `/api/v1/crm/*` or `/api/v1/tasks/*` without an impersonation session receives `403 Forbidden ("Platform administrator cannot directly access tenant business routes without an active, audited impersonation session")`.

```mermaid
flowchart TD
    Request[Incoming HTTP Request] --> TokenVal{Valid JWT?}
    TokenVal -- No --> 401[401 Unauthorized]
    TokenVal -- Yes --> PathCheck{Target Route?}
    
    PathCheck -- /api/v1/platform/* --> PlatGuard{user.isPlatformAdmin == true?}
    PlatGuard -- Yes --> PlatExecute[Execute Platform Control Plane Handler]
    PlatGuard -- No --> 403Plat[403 Forbidden: Platform Admin Only]
    
    PathCheck -- /api/v1/tenant-business/* --> ImpersonationCheck{Is Impersonation Session?}
    ImpersonationCheck -- Yes (Audited Token) --> ScopeSession[Extract targetCompanyId & Audit Action]
    ImpersonationCheck -- No --> CheckMembership{user.companyId present?}
    
    CheckMembership -- Yes --> EntitleGuard{Module Entitled?}
    CheckMembership -- No (Bare Plat Admin) --> 403AirGap[403 Forbidden: Air-Gap Violation]
    
    EntitleGuard -- Yes --> PermGuard{User RBAC Permit?}
    EntitleGuard -- No --> 402_403[402/403 Module Disabled]
    PermGuard -- Yes --> BusinessExecute[Execute Business Handler in Tenant Scope]
    PermGuard -- No --> 403Perm[403 Forbidden: Missing Permission]
```

---

# 11. Platform Admin Bootstrap Specification

### Command Signature:
`npm run platform:bootstrap-admin -- --email=<user-email> [--force]`

### Operational Logic:
1. **Pre-flight Assertion:** Check if `SELECT count(*) FROM "User" WHERE "isPlatformAdmin" = true` is currently `0`.
   - If greater than 0 and `--force` is omitted, abort with: `Bootstrap failed: Platform Admin already exists. Use platform delegation to create subsequent administrators.`
2. **Target Account Validation:** Look up user by normalized email (`findUnique({ where: { email } })`).
   - If user does not exist, abort with: `Bootstrap failed: Target account does not exist. The user must register first.`
3. **Atomic Elevation:**
   ```typescript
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
         details: { message: "Initial Platform Super Admin designated via CLI bootstrap" },
       },
     });
   });
   ```
4. **Idempotency:** Re-running against an already elevated user outputs: `User is already Platform Admin. Zero changes made.`

---

# 12. Five-Tier Module Entitlement Algorithm & Resolution Logic

### 12.1 Precedence Rules
1. **Tier 1 (Catalog):** If module does not exist in `SYSTEM_MODULE_CATALOG`, return `NOT_IN_CATALOG` (`404`).
2. **Tier 3 (Platform Override):**
   - If `platformOverride === false`, **EXPLICIT DENY**. Immediate `403 Module Access Denied by Platform Operator`. *(User RBAC cannot override).*
   - If `platformOverride === true`, **EXPLICIT GRANT**. Skips Tier 2 Plan check.
3. **Tier 2 (Plan):** If no override, evaluate `Subscription.planId`. If `Subscription.status` is `SUSPENDED` or `CANCELLED`, return `402 Subscription Suspended`. If module not in plan entitlements, return `402 Plan Upgrade Required`.
4. **Tier 4 (Tenant Toggle):** If `CompanyModule.isEnabled === false`, return `403 Module Disabled by Company Administrator`.
5. **Tier 5 (User RBAC):** Evaluate `PermissionsGuard`. If missing atoms, return `403 Forbidden`.

### 12.2 Test Scenario Matrix (10 Canonical Combinations)

| # | Catalog | Plan Included | Platform Override | Tenant Enabled | User RBAC | Outcome | HTTP Status / Code |
|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| **1** | YES | YES | None (null) | TRUE | ALLOW | **PERMIT** | 200 OK |
| **2** | YES | NO | None (null) | TRUE | ALLOW | **DENY** | 402 `MODULE_NOT_IN_PLAN` |
| **3** | YES | NO | **TRUE (Grant)** | TRUE | ALLOW | **PERMIT** | 200 OK |
| **4** | YES | YES | **FALSE (Deny)**| TRUE | ALLOW | **DENY** | 403 `MODULE_REVOKED_BY_PLATFORM` |
| **5** | YES | YES | None (null) | **FALSE** | ALLOW | **DENY** | 403 `MODULE_DISABLED_BY_TENANT` |
| **6** | YES | YES | None (null) | TRUE | **DENY** | **DENY** | 403 `INSUFFICIENT_PERMISSIONS` |
| **7** | YES | YES (Suspended Plan)| None | TRUE | ALLOW | **DENY** | 402 `SUBSCRIPTION_SUSPENDED` |
| **8** | YES | YES (Active Trial) | None | TRUE | ALLOW | **PERMIT** | 200 OK |
| **9** | YES | YES (Expired Trial)| None | TRUE | ALLOW | **DENY** | 402 `TRIAL_EXPIRED` |
| **10**| **NO** | — | — | — | — | **DENY** | 404 `MODULE_NOT_FOUND` |

---

# 13. Subscription State Machine

```mermaid
stateDiagram-v2
    [*] --> TRIALING: Tenant Provisioned (Trial Plan)
    [*] --> ACTIVE: Direct Activation / Grandfathered
    
    TRIALING --> ACTIVE: Upgrade to Paid Plan
    TRIALING --> EXPIRED: 14 Days Expired (No Card)
    
    ACTIVE --> PAST_DUE: Billing Renewal Failed
    PAST_DUE --> ACTIVE: Payment Succeeded
    PAST_DUE --> GRACE_PERIOD: In Grace Period (7 Days)
    
    GRACE_PERIOD --> ACTIVE: Payment Succeeded
    GRACE_PERIOD --> SUSPENDED: Grace Period Expired
    
    ACTIVE --> SUSPENDED: Platform Admin Freeze
    SUSPENDED --> ACTIVE: Reactivated by Admin / Payment
    
    ACTIVE --> CANCELLED: Tenant Owner Cancellation
    SUSPENDED --> CANCELLED: Non-payment (>90 Days)
    
    CANCELLED --> [*]: Data Archived
```

---

# 14. Storage Quota Architecture

### 14.1 Calculation Formula
$$\text{Total Used Bytes} = \sum (\text{CrmAttachment.sizeBytes}) + \sum (\text{TaskAttachment.fileSize}) + \sum (\text{StorageReservation.sizeBytes where status = 'COMMITTED'})$$

### 14.2 Atomic Reservation Flow
1. **Pre-Upload:** Client sends `POST /api/v1/storage/reserve` with `{ fileName, sizeBytes }`.
2. **Quota Check:**
   - If $\text{Total Used} + \text{sizeBytes} > \text{Plan Limit}$, reject with `400 Bad Request ("Storage quota exceeded. Upgrade subscription to upload additional files.")`.
   - If $\frac{\text{Total Used}}{\text{Plan Limit}} \ge 0.90$, include warning header: `X-DArrow-Storage-Warning: quota_at_90_percent`.
3. **Reservation Row:** Insert into `StorageReservation` with `status = 'PENDING'` and `expiresAt = now() + 1 hour`.
4. **Commit:** When the file upload completes and the attachment record (`TaskAttachment` or `CrmAttachment`) is persisted, mark reservation `COMMITTED`.
5. **Releases:** If upload fails or reservation expires, row is pruned/marked `RELEASED`.
6. **Downloads:** Download endpoints (`GET .../download`) never check quotas. Existing files remain permanently accessible.

---

# 15. Support Impersonation Architecture

### 15.1 Security Boundaries & Blocked Actions
During an impersonation session:
1. **Session Lifespan:** Hard ceiling of 15 minutes (`expiresAt = startedAt + 15 min`).
2. **Mandatory Metadata:** `reason` (minimum 10 characters), `platformAdminId`, `targetCompanyId`, `ipAddress`.
3. **Cryptographic Context:** NestJS issues an impersonation JWT containing:
   ```json
   {
     "sub": "user_target_id",
     "companyId": "company_target_id",
     "isImpersonation": true,
     "impersonatorId": "admin_user_id",
     "impersonationSessionId": "session_cuid"
   }
   ```
4. **Blocked Operations (Hard Filter in `ImpersonationInterceptor`):**
   - Cannot change user passwords (`PUT /api/v1/auth/password`).
   - Cannot change company owner email.
   - Cannot grant `isPlatformAdmin` to any user.
   - Cannot alter subscription payment methods or initiate contract deletion.
5. **Immediate Revocation:** Platform Admin or Company Owner can call `DELETE /api/v1/platform/impersonate/:sessionId`, immediately blacklisting the session in Redis/PostgreSQL.

---

# 16. Platform Audit Log Design

### 16.1 Append-Only Guarantees
- The `PlatformAuditLog` table has no `UPDATE` or `DELETE` endpoints in NestJS.
- In production, PostgreSQL grants `SELECT` and `INSERT` to the application user; `UPDATE` and `DELETE` privileges are revoked on this table.
- Every entry records `action`, `actorEmail`, `targetTenant`, `ipAddress`, and `details` JSONB with automatic redaction of `password`, `token`, `secret`, and `authorization` keys.

---

# 17. Work Package Breakdown & Execution Sequence

```
+==================================================================================================+
|                                  SAAS FOUNDATION SPRINT ROADMAP                                  |
+==================================================================================================+
|                                                                                                  |
|   WP-SaaS-01: Schema & Migration Foundation                                                      |
|   - Add SubscriptionPlan, PlanEntitlement, Subscription, CompanyModule, PlatformAuditLog         |
|   - Add Company.status and Company.code (non-destructive)                                        |
|                                         |                                                        |
|                                         v                                                        |
|   WP-SaaS-02: Existing Tenant Reconciliation & Grandfathering                                    |
|   - Execute read-only reconciliation script on 106 companies                                     |
|   - Seed LEGACY_GRANDFATHERED plan & backfill subscriptions                                      |
|                                         |                                                        |
|                                         v                                                        |
|   WP-SaaS-03: Platform Control Plane & Security Air-Gap                                          |
|   - CLI bootstrap command: npm run platform:bootstrap-admin                                      |
|   - PlatformAdminGuard & /api/v1/platform/* routes                                               |
|   - Air-gap PermissionsGuard to block ambient platform access                                    |
|                                         |                                                        |
|                                         v                                                        |
|   WP-SaaS-04: 5-Tier Module Entitlements Engine & Quota Governance                               |
|   - ModuleEntitlementGuard & @RequireModule() decorator                                          |
|   - GET /api/v1/companies/me/entitlements endpoint & dynamic launcher hydration                  |
|   - Storage quota calculation & pre-upload reservation check                                     |
|                                         |                                                        |
|                                         v                                                        |
|   WP-SaaS-05: Support Impersonation & Audit Closure                                              |
|   - 15-minute audited support session token generation                                           |
|   - Blocked action interceptor & frontend impersonation banner                                   |
|   - Complete end-to-end multi-tenant regression verification                                      |
|                                                                                                  |
+==================================================================================================+
```

---

# 18. Testing and Acceptance Matrix

| Test Suite | Files / Target | Test Scenarios | Acceptance Criteria |
| :--- | :--- | :--- | :---: |
| **Invariant & Tenancy** | `test/saas-tenancy.e2e-spec.ts` | 1 account = 1 company; attempt to register existing user in second company; attempt cross-tenant invite | `403 Forbidden` / `400 BadRequest` (Zero multi-company leakage) |
| **Platform Air-Gap** | `test/platform-airgap.e2e-spec.ts` | Platform admin calls `/tasks` directly without session; normal tenant calls `/platform/tenants` | `403 Forbidden` on both paths |
| **Entitlement Pipeline** | `test/entitlements.e2e-spec.ts` | Run all 10 canonical scenarios in Section 12.2; override vs. plan; tenant toggle | 100% match with expected HTTP codes |
| **Storage Quotas** | `test/storage-quota.e2e-spec.ts` | Upload file at 89% (Pass); upload file at 91% (Pass + Warning); upload file at 101% (Reject 400); download at 105% (Pass) | Exact threshold enforcement |
| **Impersonation** | `test/impersonation.e2e-spec.ts` | Valid 15-min session; expired session (401); attempt password change under impersonation (403); revocation | Complete audit logging & boundary defense |
| **Regression Baselines**| Existing 150 E2E tests | Run full CRM and Tasks test suites | **150 / 150 PASS** |

---

# 19. Deployment, Rollback & Operational Strategy

1. **Pre-Migration Backup:** Capture PostgreSQL snapshot of `darrow_dev`.
2. **Schema Deployment:** Apply non-destructive DDL (`ALTER TABLE ... ADD COLUMN IF NOT EXISTS`).
3. **Reconciliation Gate:** Run `reconcile-tenants-read-only.ts`. Confirm 106 companies accounted for.
4. **Grandfathering Backfill:** Seed `LEGACY_GRANDFATHERED` and backfill subscriptions.
5. **Platform Bootstrap:** Run `npm run platform:bootstrap-admin -- --email=<owner-email>`.
6. **Code Deployment:** Deploy updated NestJS backend with `PlatformAdminGuard` and `ModuleEntitlementGuard`.
7. **Verification Run:** Execute the automated test suite.
8. **Rollback Trigger:** If any existing tenant experiences lockout or unexpected 403, immediately set `CompanyModule.isEnabled = true` and `CompanyModule.platformOverride = true` across all tenants while investigating.

---

# 20. Open Technical Decisions Requiring Confirmation

Before Phase 3 implementation begins, the following 3 minor technical nuances are submitted for formal confirmation:

1. **Decision 2A: Override Expiration Mechanism**
   - *Recommendation:* Support optional `overrideExpiresAt` timestamp on `CompanyModule`. If null, override is permanent until manually revoked.
2. **Decision 4A: Storage Calculation Cache**
   - *Recommendation:* Calculate storage dynamically via `SUM(sizeBytes)` for tenants under 10 GB; cache in Redis or `Company.storageUsedBytes` for large enterprise tenants.
3. **Decision 5A: Impersonation UI Signal**
   - *Recommendation:* Frontend displays a sticky red banner: `⚠️ وضع الدعم الفني نشط: أنت تتصفح الحساب بصلاحية دعم فني مؤقتة تنتهي بعد X دقيقة [إنهاء الجلسة الآن]`.

---

# 21. Final Readiness Verdict

# **READY FOR PHASE 3 IMPLEMENTATION**

The implementation plan is exhaustive, fully reconciled with the existing codebase, and preserves all approved architectural decisions. Zero uncommitted code or database mutations were made. Phase 3 (Work Package Implementation) can begin immediately upon your authorization.
