# EXISTING TENANTS SAAS ONBOARDING PLAN
## Non-Destructive Migration, Baseline Subscription Initialization & Entitlement Calculation for Active Tenants

---

# 1. Executive Summary & Zero-Downtime Guarantee

The D-Arrow PostgreSQL database currently hosts live enterprise tenants and operational data:
- **106 Company records**
- **103 User accounts**
- **99 Company Memberships** (74 ADMIN, 25 EMPLOYEE)
- Thousands of CRM records (`Customer`, `Lead`, `Deal`, `CrmContract`, `CrmActivity`, `CrmAttachment`, etc.)

Under no circumstances will existing companies be reset, truncated, deleted, or bulk-overwritten. The introduction of the SaaS Subscription and Module Entitlement framework must be **100% non-destructive, backward-compatible, and zero-downtime**.

```
+--------------------------------------------------------------------------------------------------+
|                            EXISTING TENANT ONBOARDING ARCHITECTURE                               |
+--------------------------------------------------------------------------------------------------+
|                                                                                                  |
|   CURRENT STATE:                                                                                 |
|   106 Companies in PostgreSQL without Subscription or CompanyModule rows                         |
|                                                                                                  |
|                                           |                                                      |
|                                           v                                                      |
|   PHASE 1 SCHEMA MIGRATION:                                                                      |
|   Add tables: SubscriptionPlan, PlanEntitlement, Subscription, CompanyModule                     |
|   (All foreign keys nullable or populated via idempotent transactional backfill)                 |
|                                                                                                  |
|                                           |                                                      |
|                                           v                                                      |
|   IDEMPOTENT ONBOARDING SEEDER (DRY-RUN -> COMMIT):                                              |
|   1. Create 'LEGACY_GRANDFATHERED' Plan (Enterprise-tier quotas, unlimited access)               |
|   2. Backfill Subscription for all 106 existing companies (status = ACTIVE)                      |
|   3. Calculate & Seed CompanyModule rows (Enabled by default to preserve existing UX)            |
|   4. Safeguard existing memberships & admin permissions (100% preserved)                         |
|   5. Quarantine & log orphaned/empty test companies without deleting them                       |
|                                                                                                  |
|                                           |                                                      |
|                                           v                                                      |
|   RESULT: Every existing company continues operating with zero interruptions                    |
+--------------------------------------------------------------------------------------------------+
```

---

# 2. Grandfathered Subscription Tier Design

To ensure that existing tenants experience zero disruption or quota-lock errors when the subscription engine activates:

### 2.1 The `LEGACY_GRANDFATHERED` System Plan
A dedicated, immutable system plan will be introduced into `SubscriptionPlan`:
- **Code**: `LEGACY_GRANDFATHERED`
- **Name**: "باقة التأسيس / Legacy Enterprise"
- **Price**: 0.00 SAR (Grandfathered status)
- **Quotas**:
  - `maxUsers`: 500 (Generous ceiling preventing any lockout)
  - `maxBranches`: 50
  - `storageQuotaMb`: 512,000 (500 GB)
  - `maxCustomMods`: 100
- **Entitled Modules**: All standard modules (`crm`, `tasks`, `hr_core`, `hr_attendance`, `finance`, `custom_modules`) marked `isIncluded = true`.

### 2.2 Subscription Generation Rule
For every company in `Company` where `NOT EXISTS (SELECT 1 FROM "Subscription" WHERE "companyId" = Company.id)`:
```sql
INSERT INTO "Subscription" (
  "id", "companyId", "planId", "status", "billingInterval",
  "currentPeriodStart", "currentPeriodEnd", "createdAt", "updatedAt"
) VALUES (
  gen_random_uuid(),
  company.id,
  legacy_plan_id,
  'ACTIVE',
  'YEARLY',
  company.createdAt,
  company.createdAt + INTERVAL '10 years',
  NOW(),
  NOW()
);
```

---

# 3. Dynamic Initial Entitlement Calculation

How are existing company module entitlements determined?

### 3.1 Entitlement Discovery Heuristic
Rather than blindly assigning arbitrary modules, the onboarding script evaluates existing database footprint:
1. **CRM Module**: If company has at least 1 row in `Customer`, `Lead`, `Deal`, or `CrmContract` -> `crm` enabled.
2. **HR Core & Attendance**: If company has at least 1 row in `Employee` or `Attendance` -> `hr_core` and `hr_attendance` enabled.
3. **Invoicing & Finance**: If company has at least 1 row in `Invoice` -> `finance` enabled.
4. **Tasks Module**: Enabled for **all** existing companies (since Tasks is a core platform function used across contracts and operations).
5. **Baseline Guarantee**: Even if an existing company has 0 records, all standard core modules are provisioned with `isEnabled = true` to preserve the user experience identical to pre-SaaS behavior.

### 3.2 Audit Log Generation
Every backfilled entitlement creates an immutable record in `ModuleAuditLog`:
- `action`: `'SYSTEM_GRANDFATHERED_ONBOARDING'`
- `performedBy`: `'SYSTEM_MIGRATION'`
- `newState`: `{"isEnabled": true, "reason": "Pre-existing tenant grandfathered"}`

---

# 4. Preservation of Company Administrator Access & Invariant Safety

### 4.1 Admin Access Retention
- In the existing PostgreSQL database, **74 users** hold the `ADMIN` role and **25 users** hold the `EMPLOYEE` role.
- None of these roles will be modified or demoted.
- `CompanyMembership` rows remain untouched:
  - `role`: Preserved (`ADMIN` or `EMPLOYEE`).
  - `companyId`: Preserved.
  - `portalAccess` / `portalSubRoles` / `customPermissions`: Preserved.
- If a tenant owner needs to be elevated from `ADMIN` to `SUPER_ADMIN`, this will be handled via an audited tenant administration action, never via an automatic bulk rename.

### 4.2 Invariant Verification Check
Before and after the onboarding script executes, the physical invariant is validated:
```sql
-- Must return 0 rows
SELECT "userId", count(*) 
FROM "CompanyMembership" 
GROUP BY "userId" 
HAVING count(*) > 1;
```

---

# 5. Handling Inconsistent & Orphaned Tenant Configurations

The live database audit revealed two edge-case configurations from previous test runs:
1. **22 Empty Companies** (Companies with 0 memberships, e.g. `test-company-6582a034`, `e2e-company-mwdn-*`).
2. **4 Unassigned Users** (Users with 0 company memberships, e.g. `test@darrow.com`, `e2e-user-*`).

### Safe Policy for Inconsistent Records
- **NEVER delete or purge these records during migration**. Doing so could violate foreign-key constraints on test fixtures or historical audit trails.
- **Empty Companies**:
  - Provisioned with `Subscription` (`status = ACTIVE`) and standard modules.
  - Flagged in metadata: `settings->'onboarding'->'isEmptyTenant' = true`.
  - Awaiting future administrator assignment or explicit owner-authorized cleanup.
- **Unassigned Users**:
  - `isPlatformAdmin` remains `false`.
  - When the user logs in, `JwtStrategy` already returns HTTP 401 (`"Account has no active company membership"`). They remain safely quarantined without system access.

---

# 6. Rollback, Recovery & Safety Runbook

### Pre-requisite Safety Snapshot
Before running the onboarding script in any environment:
1. Generate a binary PostgreSQL physical dump:
   ```bash
   pg_dump -U postgres -d darrow_dev -F c -b -v -f backup_pre_saas_onboarding.dump
   ```
2. Verify dump integrity and size before touching any tables.

### Transactional Atomicity
The entire backfill script will run inside a single database transaction (`BEGIN ... COMMIT`):
- If any foreign-key error, duplicate key, or constraint violation occurs:
  - The script executes `ROLLBACK`.
  - Zero rows are persisted in `Subscription` or `CompanyModule`.
  - The application continues running on its fallback baseline logic without downtime.

### Fallback Logic in NestJS
If an existing company executes an API call before the onboarding script runs:
- `ModuleEntitlementGuard` and `SubscriptionGuard` contain a **Graceful Grandfather Fallback**:
  If `subscription == null`, the guard logs a warning, assumes grandfathered status, and permits the request. No live customer will ever receive an HTTP 402/403 due to an unseeded subscription.
