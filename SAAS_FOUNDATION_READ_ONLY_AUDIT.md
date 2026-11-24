# D-ARROW — SAAS FOUNDATION
## Comprehensive Read-Only Architecture Audit & Implementation Blueprint (Phase 1)

**Target Repository:** `E:\real projects\DArrow\NewDArrow\d-arrow-business`  
**Execution Mode:** STRICT READ-ONLY / NO CODE MUTATIONS / NO DATABASE WRITES  
**Audit Date:** November 21, 2026  
**Auditor:** Principal Enterprise Architect, Security Auditor & Database Architect  
**Approved Baseline:** `15f937e fix(crm): close migration and production verification`  
**Current Local HEAD:** `068d160 docs(architecture): add SaaS platform control plane and custom modules engine specifications`  

---

# 1. Executive Summary

This architecture audit evaluates the readiness of the D-Arrow codebase to implement the **Minimum Safe SaaS Foundation**. The goal is to establish enterprise multi-tenancy, subscription governance, and module entitlement enforcement before migrating downstream business domains (HR, Invoicing, Accounting, and Custom Modules).

### Key Empirical Findings:
1. **Physical "One Account = One Company" Invariant Verified:**
   In [schema.prisma](file:///e:/real%20projects/DArrow/NewDArrow/d-arrow-business/backend/prisma/schema.prisma#L157), `CompanyMembership.userId` has `@unique`. PostgreSQL physically guarantees that a user cannot belong to more than one company. Application logic in `AuthService` (`register`, `acceptInvitation`) and `CompaniesService` (`create`) strictly enforces this.
2. **Current Tenant Isolation Mechanism:**
   Tenant scoping is currently enforced through manual parameter propagation (`@CurrentUser() user.companyId`) from controllers to services (`where: { companyId }`). While verified 100% leak-free across 38 CRM and 6 Task security tests, it relies on developer vigilance. `AsyncLocalStorage` and automated Prisma query extensions are proposed blueprints, not existing code.
3. **Company Entity Gap:**
   Specifications in `TENANT_MANAGEMENT_ARCHITECTURE.md` assume `Company.code` and `Company.status` exist. In reality, `schema.prisma` currently lacks these fields. They must be added via a non-destructive migration with safe defaults (`ACTIVE`).
4. **Platform Admin Air-Gap Vulnerability:**
   In [permissions.guard.ts](file:///e:/real%20projects/DArrow/NewDArrow/d-arrow-business/backend/src/auth/guards/permissions.guard.ts#L50-L52), `if (user.isPlatformAdmin) return true;` bypasses all permission checks. When a platform admin token calls tenant business endpoints, `user.companyId` is `undefined`, creating potential query errors or un-scoped data access. A strict air-gap between the Platform Control Plane (`/api/v1/platform/*`) and Tenant Business APIs (`/api/v1/*`) is required.
5. **Existing Tenants Grandfathering:**
   The PostgreSQL database hosts 106 companies, 103 users, and 99 memberships. A zero-downtime onboarding migration using a `LEGACY_GRANDFATHERED` plan is essential to ensure zero operational disruption.

---

# 2. Git and Repository Baseline Verification

The repository topology was validated using read-only Git commands:

```
068d160 (HEAD -> main) docs(architecture): add SaaS platform control plane and custom modules engine specifications
a9d7636 docs(tasks): add WP-09 acceptance reports, concurrency audit, and migration tracker closure
6958e34 feat(tasks): implement WP-09 department tasks, comments, and contract conversion with concurrency guarantee
15f937e (origin/main, origin/HEAD) fix(crm): close migration and production verification
```

- **Branch:** `main` (active).
- **Base Commit (`origin/main`):** `15f937e5e0b0b183cbba78799268c549b86de545`.
- **Merge Base:** `15f937e5e0b0b183cbba78799268c549b86de545`.
- **Local Commits:** Exactly 3 local commits ahead of origin/main (`6958e34` code/tests, `a9d7636` WP-09 docs, `068d160` SaaS specifications).
- **Working Tree:** Preserved without modification. Excluded diagnostic scripts (`backend/prisma/check-*.ts`, `scripts/*.ts`) remain untracked.

---

# 3. Audit of All 17 SaaS Architecture Documents

Each of the 17 architectural documents introduced in commit `068d160` was cross-referenced against the codebase:

| Document | Purpose & Core Proposal | Assumptions & Gaps Identified | Alignment with Code |
| :--- | :--- | :--- | :---: |
| **1. SAAS_FOUNDATION_IMPLEMENTATION_SCOPE.md** | Defines minimum SaaS scope, 5-Tier Entitlement Pipeline, and 4 Prisma models (`SubscriptionPlan`, `PlanEntitlement`, `Subscription`, `CompanyModule`). | Assumes dynamic UI launcher is ready. Correctly notes that module deactivation must preserve data. | **[Proposed architecture]** (Blueprint ready) |
| **2. TENANT_MANAGEMENT_ARCHITECTURE.md** | Multi-tenancy isolation via shared DB, row-level isolation, and "One Account = One Company" invariant. | Assumes `AsyncLocalStorage` and `Company.code/status` exist in code today. | **[Verified in part]** (Invariant verified; ALS/code/status are proposals) |
| **3. TENANT_PROVISIONING_WORKFLOW.md** | Transactional 8-step tenant provisioning pipeline with master data seeding (HQ branch, departments). | Assumes `Company.code` uniqueness pre-flight checks. | **[Proposed architecture]** |
| **4. SUBSCRIPTION_ENGINE_ARCHITECTURE.md** | Plan tiers (Starter, Pro, Enterprise), quotas, and lifecycle state machine (Trial, Active, PastDue, Suspended). | Quotas for custom modules depend on Custom Modules engine not yet built. | **[Proposed architecture]** |
| **5. MODULE_ENTITLEMENT_ENGINE.md** | 4-Tier module entitlement filtering and metadata catalog. | Collapses Tier 3 (Company override) into Tier 2. Contradicts Document 1's 5-Tier model. | **[Proposed architecture]** (Needs 5-Tier alignment) |
| **6. PLATFORM_ADMIN_RBAC_MATRIX.md** | Two-tier security boundary separating Platform Control Plane from Tenant Application Plane. | Lists 4 platform roles (`PLATFORM_SUPER_ADMIN`, etc.), but `schema.prisma` only has boolean `User.isPlatformAdmin`. | **[Proposed architecture]** |
| **7. PLATFORM_CONTROL_PLANE_ARCHITECTURE.md** | Administrative API specifications (`/api/v1/platform/*`) for tenant and plan governance. | Requires dedicated `PlatformAdminGuard` not yet written. | **[Proposed architecture]** |
| **8. EXISTING_TENANTS_SAAS_ONBOARDING_PLAN.md** | Non-destructive onboarding plan for 106 existing companies via `LEGACY_GRANDFATHERED` plan. | Accurate reflection of 106 companies and 103 users in live DB. | **[Verified in database]** (Onboarding script is proposal) |
| **9. POST_AUDIT_VALIDATION_REPORT.md** | Empirical validation of audit claims against database, code, and test evidence. | Documents the 3 key discrepancies (`Company.code/status`, `AsyncLocalStorage`, 0 platform admins). | **[Verified in code & DB]** |
| **10. TENANT_ISOLATION_VERIFICATION_REPORT.md** | Security audit of 8 tenant leakage vectors and defense-in-depth model. | Accurately identifies parameter-based isolation in CRM/Tasks. | **[Verified in code & test]** |
| **11. D_ARROW_FIREBASE_DEPENDENCY_INVENTORY.md** | Comprehensive inventory of 32 Firestore collections and cutover roadmap. | Accurately maps CRM and Tasks as decoupled, with HR/Billing pending. | **[Verified in code]** |
| **12. D_ARROW_IMPLEMENTATION_ROADMAP.md** | 4-phase master roadmap (SaaS Foundation -> Business Migration -> Custom Modules -> Sunset). | Correctly schedules SaaS Foundation before HR and Accounting. | **[Approved Strategy]** |
| **13. FINAL_EXECUTION_SEQUENCE.md** | Dependency-driven execution gates across sprints. | Correctly identified WP-09 as immediate precursor (now completed). | **[Approved Strategy]** |
| **14. D_ARROW_CURRENT_STATE_AUDIT.md** | Comprehensive baseline audit of tech stack, DB tables, and ports. | Accurate technical inventory. | **[Verified in code]** |
| **15. CUSTOM_MODULES_ARCHITECTURE.md** | EAV/JSONB hybrid engine for dynamic tenant entities. | Highly complex; must not precede SaaS Foundation. | **[Proposed architecture]** (Phase 3 dependency) |
| **16. CUSTOM_MODULES_FINAL_DESIGN_DECISIONS.md** | Rejects pure EAV in favor of typed relational + JSONB payloads. | Sound architectural decision. | **[Approved Strategy]** (Phase 3) |
| **17. CUSTOM_MODULES_REFERENCE_ANALYSIS.md** | Evaluates Frappe/Odoo patterns for dynamic extensibility. | Contextual research. | **[Reference only]** |

---

# 4. Current Backend & Database Implementation Audit

### 4.1 Backend Module Structure
The NestJS backend (`backend/src/`) comprises:
- `app.module.ts`: Imports `ConfigModule`, `CommonModule`, `AuthModule`, `CompaniesModule`, `BranchesModule`, `CrmModule`, `TasksModule`, `HrModule`, `FinanceModule`, `HealthModule`, `StorageModule`.
- `auth/`: Houses `AuthService`, `JwtAuthGuard`, `PermissionsGuard`, and `JwtStrategy`.
- `common/`: Houses `PrismaService`, `LoggingInterceptor`, `ResponseEnvelopeInterceptor`, `HttpExceptionFilter`.
- `storage/`: Houses `StorageService` with local filesystem persistent storage.

### 4.2 Database Schema Inspection (`backend/prisma/schema.prisma`)
- **Tenant Anchor (`Company`):** Table contains 9 columns: `id`, `name`, `primaryActivity`, `defaultCurrency`, `settings`, `ownerId`, `createdAt`, `updatedAt`, `deletedAt`. **Missing:** `code`, `status`, `country`, `timezone`.
- **Identity (`User`):** Table contains 12 columns: `id`, `email`, `passwordHash`, `firebaseUid`, `name`, `nameAr`, `avatar`, `locale`, `isPlatformAdmin`, `onboardingStatus`, `country`, `createdAt`, `updatedAt`, `deletedAt`.
- **Tenancy Link (`CompanyMembership`):** Table contains `userId` with `@unique`. Enforces exactly one membership per user account.
- **SaaS Models:** There are currently **ZERO** SaaS models in `schema.prisma`. `SubscriptionPlan`, `PlanEntitlement`, `Subscription`, and `CompanyModule` do not exist.

---

# 5. Tenant Model & One-Company-Per-Account Assessment

### 5.1 Enforcement Evidence
In [schema.prisma](file:///e:/real%20projects/DArrow/NewDArrow/d-arrow-business/backend/prisma/schema.prisma#L157):
```prisma
model CompanyMembership {
  id        String   @id @default(cuid())
  userId    String   @unique // Physical PostgreSQL Unique Constraint
  companyId String
  role      RoleSlug
  ...
  @@unique([userId, companyId])
}
```

In [auth.service.ts](file:///e:/real%20projects/DArrow/NewDArrow/d-arrow-business/backend/src/auth/auth.service.ts#L216-L224):
```typescript
const existingMembership = await tx.companyMembership.findUnique({
  where: { userId: user.id },
});
if (existingMembership) {
  throw new ForbiddenException("Account already belongs to a company");
}
```

In [companies.service.ts](file:///e:/real%20projects/DArrow/NewDArrow/d-arrow-business/backend/src/companies/companies.service.ts#L29-L34):
```typescript
const existingMembership = await this.prisma.companyMembership.findUnique({
  where: { userId: ownerUserId },
});
if (existingMembership) {
  throw new ForbiddenException("User already belongs to a company");
}
```

### 5.2 Verification Findings:
1. **Can a user belong to multiple companies?** **NO.** Prevented at both application level and physical PostgreSQL engine level (`CompanyMembership_userId_key`).
2. **Can a user switch companies?** **NO.** No company switcher route, API, or JWT claim exists.
3. **Can an invitation create a second membership?** **NO.** Throws `403 ForbiddenException` if an existing user already has a membership, and `P2002` Prisma unique violation is caught as a fallback.
4. **Are company creation and initial admin assignment atomic?** **YES.** Wrapped in `this.prisma.$transaction(async (tx) => ...)`.

---

# 6. Tenant Isolation Security Audit

### 6.1 Query Scoping Analysis
- **CRM Module:** All controllers pass `@CurrentUser() user` into services. `CustomersService`, `DealsService`, `LeadsService`, `ContractsService`, etc., prepend `where: { companyId, deletedAt: null }`.
- **Tasks Module (WP-09):** `TasksService` strictly applies `where: { companyId }` on all reads, updates, and deletes. `TaskValidationService` verifies that assignees, parent tasks, sprints, deals, and contracts all belong to the caller's `companyId`.
- **Vulnerability Identified (Manual Reliance):** While CRM and Tasks are 100% covered by 44 IDOR tests, future modules could omit `companyId` if built manually.
- **Recommendation:** Implement `AsyncLocalStorage` and `TenantPrismaExtension` as an automated safety net (Ring 2 defense).

---

# 7. Platform Admin Security & Control Plane Isolation

### 7.1 Critical Security Vulnerability Identified
In [permissions.guard.ts](file:///e:/real%20projects/DArrow/NewDArrow/d-arrow-business/backend/src/auth/guards/permissions.guard.ts#L50-L52):
```typescript
if (user.isPlatformAdmin) {
  return true;
}
```
In [jwt.strategy.ts](file:///e:/real%20projects/DArrow/NewDArrow/d-arrow-business/backend/src/auth/strategies/jwt.strategy.ts#L46-L63):
If `user.isPlatformAdmin` is true, the strategy skips resolving `CompanyMembership`, leaving `req.user.companyId = undefined`.

**Consequences:**
1. If a Platform Admin invokes tenant business routes (e.g. `GET /api/v1/crm/customers`), the service executes `where: { companyId: undefined }`, which in Prisma 6 throws an unhandled exception or returns empty results.
2. If an endpoint fails to check `companyId` explicitly, a Platform Admin token could inadvertently read cross-tenant records without an audit trail.

### 7.2 Required Architectural Remedy (Air-Gap)
1. **Route Separation:** Platform Admin APIs must live under `/api/v1/platform/*` and be protected by `PlatformAdminGuard`.
2. **Deny Ambient Access:** `PermissionsGuard` on tenant business routes must require a valid `companyId`. Platform Admins calling tenant routes directly must be rejected (`403 Forbidden: Platform Admin must use Support Impersonation`).
3. **Audited Impersonation:** To inspect a tenant for troubleshooting, a Platform Admin must call `POST /api/v1/platform/tenants/:id/impersonate`, which generates a short-lived (15 min) audited session token with explicit `companyId` and logs the session in `PlatformAuditLog`.

---

# 8. Subscription & Module Entitlements Architecture

### 8.1 Resolution of Document Conflict (5-Tier vs 4-Tier)
`MODULE_ENTITLEMENT_ENGINE.md` specifies a 4-Tier pipeline, while `SAAS_FOUNDATION_IMPLEMENTATION_SCOPE.md` specifies a 5-Tier pipeline.
**Decision:** Adopt the **5-Tier Entitlement Hierarchy**:
1. **Tier 1 (Catalog):** Is the module active globally in `SystemModule` catalog?
2. **Tier 2 (Plan):** Is the module included in the company's active `Subscription.planId`?
3. **Tier 3 (Platform Override):** Has the Platform Owner granted an explicit override (`CompanyModule.isGrantedByPlatform`)? *(Allows enabling a feature without forcing a plan upgrade).*
4. **Tier 4 (Tenant Toggle):** Has the Company Admin enabled the module (`CompanyModule.isEnabled`)?
5. **Tier 5 (User RBAC):** Does the user's role have permissions to use the module (`PermissionsGuard`)?

### 8.2 Subscription State Machine
A subscription transitions across 5 states:
- `TRIAL`: 14-day evaluation with trial quotas.
- `ACTIVE`: Paid or grandfathered active subscription.
- `PAST_DUE`: Payment failed; 7-day grace period with active access and warning banner.
- `SUSPENDED`: Access blocked (`402 Payment Required`); zero data deleted.
- `CANCELLED`: Subscription terminated; tenant archived after 90 days.

---

# 9. Tenant Provisioning & Existing Tenant Onboarding

### 9.1 Tenant Provisioning Pipeline
Tenant provisioning must execute within a single atomic PostgreSQL transaction:
```
1. Validate Slug, CR Number, and Owner Email uniqueness.
2. Create Company row (status = 'ACTIVE', currency = 'SAR').
3. Create Owner User row & CompanyMembership row (role = 'SUPER_ADMIN').
4. Create Subscription row linked to selected SubscriptionPlan.
5. Seed CompanyModule rows for all entitled modules.
6. Seed Default HQ Branch & General Department.
7. Record Provisioning Event in PlatformAuditLog.
```

### 9.2 Existing 106 Tenants Onboarding Strategy
- **Baseline State:** 106 companies exist in PostgreSQL without subscription or module records.
- **Onboarding Plan:**
  1. Insert `LEGACY_GRANDFATHERED` system plan into `SubscriptionPlan` with 0 SAR price, 500 users, 500 GB storage, and all standard modules enabled.
  2. Run an idempotent onboarding migration script:
     - For every company lacking a `Subscription`, insert an `ACTIVE` subscription pointing to `LEGACY_GRANDFATHERED`.
     - For every company lacking `CompanyModule` records, insert rows with `isGrantedByPlatform: true` and `isEnabled: true` for `crm`, `tasks`, `hr_core`, `hr_attendance`, and `finance`.
  3. Verify zero errors or lockouts before activating runtime entitlement guards.

---

# 10. Frontend & Firebase Coexistence

### 10.1 Current Status
- **Auth:** Hybrid bridge. NestJS issues JWTs and refresh tokens stored in `localStorage`.
- **CRM & Tasks:** 100% decoupled from Firebase, consuming NestJS `/api/v1/*` via `apiClient`.
- **HR & Invoicing:** Frontend still calls Firestore directly.
- **Entitlements UI:** Currently, sidebar navigation is static.

### 10.2 SaaS Foundation Integration
1. **Entitlements Endpoint:** Add `GET /api/v1/companies/me/entitlements` returning effective module keys.
2. **Frontend Hook:** Implement `useTenantEntitlements()` caching effective modules in React Query.
3. **Dynamic Launcher:** Prune sidebar navigation items for modules that are not entitled, while backend `ModuleEntitlementGuard` enforces the boundary at the API level.

---

# 11. Cross-Document Consistency Matrix

| Topic | Spec Proposal | Actual Code Reality | Resolution / Final Decision |
| :--- | :--- | :--- | :--- |
| **One Account per Company** | Strict invariant; 1 user = 1 company. | Physical `@unique` on `CompanyMembership.userId`. | **PRESERVE.** Retain physical unique constraint. |
| **Company Model Schema** | Proposes `code: String @unique`, `status: String`. | Schema has `id`, `name`, `primaryActivity`, `settings`. No `code` or `status`. | **ADD.** Introduce `code: String?` and `status: CompanyStatus @default(ACTIVE)` safely. |
| **Tenant Isolation Engine** | Claims `AsyncLocalStorage` & Prisma extension active. | Manual parameter passing (`user.companyId`) in controllers/services. | **UPGRADE.** Implement ALS + Prisma extension as automated Phase 1 safety net. |
| **Platform Admin Access** | Air-gapped platform plane; audited impersonation. | `PermissionsGuard` unconditionally returns `true`; `companyId` is `undefined`. | **FIX.** Strictly air-gap `/api/v1/platform/*`; block ambient platform tokens on tenant routes. |
| **Entitlement Tiers** | Document 1 says 5 tiers; Document 5 says 4 tiers. | Entitlement engine does not exist in code today. | **ADOPT 5 TIERS.** Include Tier 3 (Company override) for business flexibility. |
| **Existing Tenants** | 106 companies without subscription. | Confirmed 106 companies, 103 users in PostgreSQL. | **GRANDFATHER.** Seed `LEGACY_GRANDFATHERED` plan and backfill subscriptions non-destructively. |
| **Custom Modules Engine** | Complex EAV/JSONB hybrid engine. | Frontend schema designer exists; backend has 0 models. | **DEFER.** Custom modules engine is Phase 3; do not block SaaS Foundation. |

---

# 12. Security Risks & Critical Gaps

| Risk # | Description | Severity | Mitigation Strategy |
| :---: | :--- | :---: | :--- |
| **R-1** | **Platform Admin Ambient Leakage:** Platform admins calling tenant business APIs without a `companyId`. | **CRITICAL** | Air-gap `/api/v1/platform/*` routes using `PlatformAdminGuard`. Deny tenant routes to platform admin tokens. |
| **R-2** | **Existing Tenant Lockout:** Deploying entitlement guards before backfilling subscriptions for existing 106 companies. | **CRITICAL** | Execute non-destructive `LEGACY_GRANDFATHERED` backfill before enabling `ModuleEntitlementGuard`. |
| **R-3** | **Prisma Migration Drift:** Executing `prisma migrate dev` on a database initialized via `prisma db push`. | **HIGH** | Baseline `_prisma_migrations` using `prisma migrate resolve --applied` as documented in WP-09 baseline strategy. |
| **R-4** | **Manual Parameter Omission:** Developer forgets `where: { companyId }` in a new service method. | **HIGH** | Implement `TenantPrismaExtension` to auto-inject `companyId` into all tenant model queries. |

---

# 13. Recommended Minimal Target Architecture

```
+==================================================================================================+
|                                    PLATFORM CONTROL PLANE                                        |
|  Base Route: /api/v1/platform/*                                                                  |
|  Guard: PlatformAdminGuard (requires user.isPlatformAdmin = true)                                |
|                                                                                                  |
|  - Platform Tenants Controller (/platform/tenants)                                               |
|  - Platform Plans Controller (/platform/plans)                                                   |
|  - Platform Subscriptions Controller (/platform/subscriptions)                                   |
|  - Platform Audit Controller (/platform/audit-logs)                                              |
+==================================================================================================+
                                                 ||
                          [ STRICT AIR-GAP / AUDITED IMPERSONATION ]
                                                 ||
+==================================================================================================+
|                                  TENANT APPLICATION RUNTIME                                      |
|  Base Route: /api/v1/* (crm, tasks, hr, finance, companies)                                      |
|  Guards: JwtAuthGuard -> TenantContextInterceptor -> ModuleEntitlementGuard -> PermissionsGuard  |
|                                                                                                  |
|  Context: ALS Ambient companyId (derived deterministically from unique CompanyMembership)        |
+==================================================================================================+
```

---

# 14. Database Blueprint (Prisma Schema Additions)

The minimal SaaS Foundation requires adding 5 focused models without modifying existing business tables:

```prisma
// ---------------------------------------------------------------------------
// SaaS Foundation: Subscription Plans, Tenancy & Entitlements
// ---------------------------------------------------------------------------

enum CompanyStatus {
  PROVISIONING
  ACTIVE
  SUSPENDED
  ARCHIVED
}

enum SubscriptionStatus {
  TRIAL
  ACTIVE
  PAST_DUE
  SUSPENDED
  CANCELLED
}

enum BillingInterval {
  MONTHLY
  YEARLY
}

model SubscriptionPlan {
  id             String            @id @default(cuid())
  code           String            @unique // "FREE", "STARTER", "PRO", "ENTERPRISE", "LEGACY_GRANDFATHERED"
  name           String
  nameAr         String            @default("")
  description    String            @default("")
  priceMonthly   Int               @default(0) // Integer minor units (e.g. 10000 = 100.00 SAR)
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

model Subscription {
  id                 String             @id @default(cuid())
  companyId          String             @unique // 1 active subscription per company
  company            Company            @relation(fields: [companyId], references: [id], onDelete: Cascade)
  planId             String
  plan               SubscriptionPlan   @relation(fields: [planId], references: [id], onDelete: Restrict)
  status             SubscriptionStatus @default(ACTIVE)
  billingInterval    BillingInterval    @default(MONTHLY)
  currentPeriodStart DateTime           @default(now())
  currentPeriodEnd   DateTime
  trialEndsAt        DateTime?
  cancelledAt        DateTime?
  createdAt          DateTime           @default(now())
  updatedAt          DateTime           @updatedAt

  @@index([companyId, status])
  @@index([planId])
}

model CompanyModule {
  id                  String   @id @default(cuid())
  companyId           String
  company             Company  @relation(fields: [companyId], references: [id], onDelete: Cascade)
  moduleKey           String   // e.g. "crm", "tasks", "finance"
  isGrantedByPlatform Boolean  @default(false) // Tier 3: Platform Override
  isEnabled           Boolean  @default(true)  // Tier 4: Tenant Admin Toggle
  updatedByUserId     String?
  createdAt           DateTime @default(now())
  updatedAt           DateTime @updatedAt

  @@unique([companyId, moduleKey])
  @@index([companyId, isEnabled])
}

model PlatformAuditLog {
  id         String   @id @default(cuid())
  action     String   // e.g. "plan_created", "tenant_suspended", "module_override_granted"
  entityType String   // "Company", "Subscription", "SubscriptionPlan"
  entityId   String
  actorId    String
  actorEmail String
  ipAddress  String?
  details    Json?
  timestamp  DateTime @default(now())

  @@index([entityType, entityId])
  @@index([actorId])
  @@index([timestamp])
}
```

---

# 15. API Blueprint

### 15.1 Platform Control Plane APIs (`/api/v1/platform/*`)
*Guarded by `JwtAuthGuard` + `PlatformAdminGuard`.*

| Method | Endpoint | Description | Scope |
| :--- | :--- | :--- | :--- |
| `GET` | `/platform/tenants` | List all companies with subscription status and user counts | Cross-tenant |
| `POST` | `/platform/tenants` | Transactional tenant provisioning | Platform Admin |
| `GET` | `/platform/tenants/:id` | Detailed tenant health, plan, and module state | Cross-tenant |
| `PUT` | `/platform/tenants/:id/status` | Suspend, reactivate, or archive tenant | Cross-tenant |
| `PUT` | `/platform/tenants/:id/modules/:key` | Grant or revoke Tier 3 platform module override | Cross-tenant |
| `POST` | `/platform/tenants/:id/impersonate`| Generate short-lived audited support session token | Cross-tenant (Audited) |
| `GET` | `/platform/plans` | List all subscription plans | Global |
| `POST` | `/platform/plans` | Create a new subscription tier with quotas | Global |
| `PUT` | `/platform/plans/:id` | Update plan pricing, quotas, or included modules | Global |
| `GET` | `/platform/audit-logs` | Query platform audit trail | Global |

### 15.2 Tenant SaaS APIs (`/api/v1/companies/*`)
*Guarded by `JwtAuthGuard` + `PermissionsGuard` (scoped to `user.companyId`).*

| Method | Endpoint | Description | Required Permission |
| :--- | :--- | :--- | :--- |
| `GET` | `/companies/me/subscription` | View active plan, quotas, usage, and billing period | `company.view` |
| `GET` | `/companies/me/entitlements` | List effective entitled modules for launcher hydration | Authenticated User |
| `PUT` | `/companies/me/modules/:key/toggle` | Enable or disable an entitled module | `company.manage_settings` |
| `GET` | `/companies/me/usage` | Current user count, branch count, and storage used | `company.view` |

---

# 16. Authorization Blueprint & Pipeline

The incoming HTTP request pipeline executes across 4 sequential gates:

```
[ Incoming Request ]
         |
         v
1. JwtAuthGuard: Verifies JWT signature and extracts user.id.
         |
         v
2. TenantContextInterceptor:
   - Queries CompanyMembership deterministically by unique userId.
   - Binds companyId and role to Node.js AsyncLocalStorage.
   - Sets request.companyId and request.role.
         |
         v
3. ModuleEntitlementGuard (on module routes e.g. /tasks/*, /crm/*):
   - Extracts required module key from @RequireModule('tasks') decorator.
   - Checks if module is entitled via the 5-Tier Entitlement Pipeline.
   - Rejects with 402/403 if module is not entitled or disabled.
         |
         v
4. PermissionsGuard:
   - Checks if user's role has the required permission atoms (@RequirePermission('tasks.write')).
   - Rejects with 403 Forbidden if missing.
         |
         v
[ Controller Handler Executes with Ambient Tenant Scope ]
```

---

# 17. Entitlement Resolution Algorithm

```typescript
async function resolveModuleEntitlement(
  companyId: string,
  moduleKey: string
): Promise<{ entitled: boolean; reason?: string }> {
  // Tier 1: Platform Catalog Check
  const catalogModule = SYSTEM_MODULE_CATALOG.find((m) => m.key === moduleKey);
  if (!catalogModule) {
    return { entitled: false, reason: "MODULE_NOT_IN_CATALOG" };
  }

  // Tier 3 Check: Platform Override (takes precedence over Plan tier)
  const companyModule = await prisma.companyModule.findUnique({
    where: { companyId_moduleKey: { companyId, moduleKey } },
  });

  if (companyModule?.isGrantedByPlatform === true) {
    // Platform override granted! Proceed to Tier 4 (Tenant activation check).
    if (companyModule.isEnabled === false) {
      return { entitled: false, reason: "MODULE_DISABLED_BY_TENANT" };
    }
    return { entitled: true };
  }

  // Tier 2: Subscription Plan Check
  const subscription = await prisma.subscription.findUnique({
    where: { companyId },
    include: { plan: { include: { entitlements: true } } },
  });

  if (!subscription || subscription.status === "SUSPENDED" || subscription.status === "CANCELLED") {
    return { entitled: false, reason: "SUBSCRIPTION_INACTIVE" };
  }

  const planEntitlement = subscription.plan.entitlements.find(
    (e) => e.moduleKey === moduleKey && e.isIncluded === true
  );

  if (!planEntitlement) {
    return { entitled: false, reason: "MODULE_NOT_IN_PLAN" };
  }

  // Tier 4: Tenant Activation Check
  if (companyModule && companyModule.isEnabled === false) {
    return { entitled: false, reason: "MODULE_DISABLED_BY_TENANT" };
  }

  return { entitled: true };
}
```

---

# 18. Tenant Provisioning Workflow

```mermaid
sequenceDiagram
    autonumber
    actor Admin as Platform Admin
    participant API as Platform Controller
    participant Service as Provisioning Service
    participant DB as PostgreSQL Transaction
    participant Storage as StorageService

    Admin->>API: POST /api/v1/platform/tenants (Payload)
    API->>Service: provisionTenant(dto)
    Service->>DB: Pre-flight: Check Email & Slug collision
    
    rect rgb(240, 248, 255)
        Note over Service,DB: PostgreSQL $transaction (Atomic)
        Service->>DB: 1. Create Company (status='ACTIVE')
        Service->>DB: 2. Create Owner User (passwordHash, isPlatformAdmin=false)
        Service->>DB: 3. Create CompanyMembership (SUPER_ADMIN, userId @unique)
        Service->>DB: 4. Create Subscription (planId, status='ACTIVE')
        Service->>DB: 5. Seed CompanyModule rows (crm, tasks, etc.)
        Service->>DB: 6. Seed Default Branch ("الفرع الرئيسي") & Dept ("الإدارة العامة")
        Service->>DB: 7. Insert PlatformAuditLog ("tenant_provisioned")
    end
    
    DB-->>Service: Transaction Committed (Success)
    Service->>Storage: Create tenant storage folder {companyId}/
    Service-->>API: Tenant Created Response (companyId, adminId)
    API-->>Admin: HTTP 201 Created (Workspace Operational)
```

---

# 19. Existing Tenants Onboarding & Migration Strategy

### Step 1: Schema Migration
Apply the 5 new models (`SubscriptionPlan`, `PlanEntitlement`, `Subscription`, `CompanyModule`, `PlatformAuditLog`) and add `status` and `code` columns to `Company` using non-destructive DDL (`ALTER TABLE ... ADD COLUMN IF NOT EXISTS`).

### Step 2: System Plan Seeding
Insert the `LEGACY_GRANDFATHERED` tier into `SubscriptionPlan` with 0 SAR pricing, 500 users, and all modules enabled.

### Step 3: Idempotent Backfill Seeder
Run a transactional script:
1. `SELECT id FROM "Company"` (106 companies).
2. For each company lacking a subscription:
   - Insert `Subscription` with `planId = 'LEGACY_GRANDFATHERED'`, `status = 'ACTIVE'`, `currentPeriodEnd = now() + 10 years`.
3. For each company lacking `CompanyModule` records:
   - Insert rows for `crm`, `tasks`, `hr_core`, `hr_attendance`, `finance` with `isGrantedByPlatform = true`, `isEnabled = true`.
4. Populate `Company.code` from existing slug or normalized company name.
5. Populate `Company.status = 'ACTIVE'`.

### Step 4: Verification Gate
Execute automated verification:
- Assert 106 subscriptions exist.
- Assert 0 companies have missing module rows.
- Assert all existing user logins and CRM/Tasks workflows operate with zero regressions.

---

# 20. Testing & Acceptance Strategy

| Test Category | Suite / Target | Key Scenarios | Target Result |
| :--- | :--- | :--- | :---: |
| **Invariant Tests** | `test/tenant-invariant.e2e-spec.ts` | Prevent duplicate membership, reject cross-company invitation, verify `@unique` on `userId` | 100% PASS |
| **Isolation Tests** | `test/tenant-isolation.e2e-spec.ts` | Ambient ALS scoping, IDOR cross-company reads/writes, storage download isolation | 100% PASS |
| **Platform Air-Gap Tests** | `test/platform-security.e2e-spec.ts` | Platform admin denied on tenant routes, tenant denied on platform routes, audited impersonation | 100% PASS |
| **Entitlement Tests** | `test/module-entitlements.e2e-spec.ts` | 5-tier pipeline resolution, platform override vs plan, tenant disable, 403 on disabled module | 100% PASS |
| **Provisioning Tests** | `test/tenant-provisioning.e2e-spec.ts` | Full atomic provisioning, collision rollback, duplicate email rejection, idempotency | 100% PASS |
| **Regression Tests** | Existing 150 E2E tests | Run full CRM and Tasks suites to verify zero regression | 150/150 PASS |

---

# 21. Implementation Work Packages (Phase 1 Execution Roadmap)

To maintain safety and zero downtime, Phase 1 SaaS Foundation is divided into 4 small, testable packages:

```
+--------------------------------------------------------------------------------------------------+
|                                SAAS FOUNDATION WORK PACKAGES                                     |
+--------------------+-------------------------------------------+---------------------------------+
| Work Package       | Scope                                     | Dependencies                    |
+--------------------+-------------------------------------------+---------------------------------+
| **WP-SaaS-01**     | Database Schema & Baseline Migration      | None (Non-destructive DDL)      |
| **WP-SaaS-02**     | Existing Tenants Grandfathered Onboarding | WP-SaaS-01                      |
| **WP-SaaS-03**     | Platform Control Plane & Air-Gap RBAC     | WP-SaaS-01, WP-SaaS-02          |
| **WP-SaaS-04**     | 5-Tier Module Entitlements Engine & Guard | WP-SaaS-01, WP-SaaS-02          |
+--------------------+-------------------------------------------+---------------------------------+
```

### Detailed Breakdown:
1. **WP-SaaS-01: Database Schema Migration**
   - Add the 5 SaaS models to `schema.prisma`.
   - Add `status` and `code` to `Company`.
   - Baseline migration tracking safely.
2. **WP-SaaS-02: Existing Tenants Grandfathered Onboarding**
   - Seed `LEGACY_GRANDFATHERED` plan.
   - Run transactional backfill for the 106 existing companies.
   - Verify zero user lockout.
3. **WP-SaaS-03: Platform Control Plane & Security Air-Gap**
   - Implement `PlatformAdminGuard` and `/api/v1/platform/*` endpoints.
   - Fix `PermissionsGuard` to prevent un-scoped platform admin calls to tenant routes.
   - Implement audited support impersonation.
4. **WP-SaaS-04: Module Entitlement Engine & Guard**
   - Implement `ModuleEntitlementGuard` and `@RequireModule()` decorator.
   - Expose `GET /api/v1/companies/me/entitlements` for frontend launcher hydration.
   - Connect frontend launcher to dynamic entitlements.

---

# 22. Open Architecture Decisions Requiring User Approval

Before any implementation code is written, the following 5 decisions require your explicit approval:

1. **Decision 1: Platform Admin Bootstrap Account**
   - *Issue:* Currently, `SELECT count(*) FROM "User" WHERE "isPlatformAdmin" = true` returns `0`.
   - *Choice:* Designate an existing user email (e.g. `ibrahimshoeib255@gmail.com`) as the initial Platform Super Admin, or create a dedicated platform admin creation script.
2. **Decision 2: Trial Period Policy**
   - *Choice:* Standard 14-day trial with full access vs. credit-card required upfront. *(Recommended: 14-day trial without credit card).*
3. **Decision 3: Entitlement Hierarchy Model**
   - *Choice:* Adopt the recommended 5-Tier pipeline (including Tier 3 Platform Override) vs. strict 4-Tier plan-only model. *(Recommended: 5-Tier).*
4. **Decision 4: Tenant Storage Quota Enforcement**
   - *Choice:* Soft quota (warning email when exceeded) vs. Hard quota (block file uploads when exceeded). *(Recommended: Soft quota at 90%, Hard quota at 100%).*
5. **Decision 5: Impersonation Duration**
   - *Choice:* Maximum support impersonation session duration. *(Recommended: 15 minutes with mandatory reason and full audit logging).*

---

# 23. Final Readiness Verdict

# **READY FOR IMPLEMENTATION DESIGN APPROVAL**

The audit is complete. All 17 specifications have been reconciled with the real codebase. The physical database invariant ("One Account = One Company") is confirmed. Critical security gaps (Platform Admin ambient access) have been identified and resolved in the architecture blueprint. The platform is ready to proceed to implementation planning upon your approval of the open decisions.
