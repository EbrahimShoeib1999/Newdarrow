# SAAS FOUNDATION IMPLEMENTATION SCOPE
## Minimum Safe SaaS Foundation, 5-Tier Entitlement Hierarchy & Per-Company Modular Configuration

---

# 1. Executive Summary & Core Requirements

Before downstream business modules (HR, Invoicing, Accounting, Custom Modules) can be migrated from Firebase to PostgreSQL, D-Arrow must establish the **Minimum Safe SaaS Foundation**.

### Core Foundation Requirements:
1. **Independent Company Modules**: Every company tenant must be able to use a completely distinct, independent combination of modules (e.g. Company A uses CRM + Tasks only; Company B uses HR + Invoicing only; Company C uses Full Suite + Custom Modules).
2. **Platform Owner Granular Authority**: The Platform Owner must have the authority to grant or revoke any module for any specific company independently, regardless of plan tier.
3. **Data Preservation on Deactivation**: Deactivating a module for a company must **never** delete, truncate, or alter existing records. It simply restricts read/write access until re-enabled.
4. **Authoritative Backend Enforcement**: The backend must strictly reject unauthorized API requests, while the frontend dynamically hydrates the launcher and navigation.

---

# 2. The 5-Tier Entitlement Pipeline Model

To achieve complete modular independence without rigid hardcoding, D-Arrow enforces a strict 5-tier filter pipeline:

```
+--------------------------------------------------------------------------------------------------+
|                                5-TIER ENTITLEMENT PIPELINE                                       |
+--------------------------------------------------------------------------------------------------+
|                                                                                                  |
|   Tier 1: Platform Module Availability (System Catalog)                                          |
|   "Is the module registered and active globally on the D-Arrow platform?"                        |
|                                         |                                                        |
|                                         v (YES)                                                  |
|   Tier 2: Subscription Plan Entitlement (Base Plan Tier)                                         |
|   "Is this module included in the company's base subscription plan?"                             |
|                                         |                                                        |
|                   +---------------------+---------------------+                                  |
|                   |                                           |                                  |
|                   v (YES)                                     v (NO)                             |
|                   |                         Tier 3: Company Entitlement Override                 |
|                   |                         "Has Platform Owner explicitly granted an override?" |
|                   |                                           |                                  |
|                   +---------------------+---------------------+                                  |
|                                         |                                                        |
|                                         v (ENTITLED)                                             |
|   Tier 4: Company Tenant Activation (Company Admin Toggle)                                       |
|   "Has the company administrator toggled this module ON for their organization?"                 |
|                                         |                                                        |
|                                         v (YES)                                                  |
|   Tier 5: User Authorization (Role & Permissions)                                                |
|   "Does this specific user have the RBAC permissions to operate this module?"                    |
|                                         |                                                        |
|                                         v (YES)                                                  |
|   FINAL OUTCOME: Module Available in Frontend UI & Backend API Requests Allowed                  |
+--------------------------------------------------------------------------------------------------+
```

### 2.1 Tier Definitions & Evaluation Logic
1. **Tier 1 — Platform Module Availability**: Defined in code or `SystemModule` catalog (`crm`, `tasks`, `hr_core`, `hr_attendance`, `finance`, `custom_modules`).
2. **Tier 2 — Subscription Plan Entitlement**: Evaluated from `PlanEntitlement` linked to the company's active `Subscription.planId`.
3. **Tier 3 — Company-Specific Entitlement Override**: Stored in `CompanyModule.isGrantedByPlatform`. Even if a company is on a `STARTER` plan that does not include `finance`, the Platform Owner can grant an explicit override for that company without forcing a full plan tier upgrade. Conversely, the Platform Owner can revoke access to an individual module for policy violations.
4. **Tier 4 — Company Module Activation**: Stored in `CompanyModule.isEnabled`. Controlled by the company's `SUPER_ADMIN` or `ADMIN`. Allows the tenant to clean up their navigation and simplify workflows by hiding modules they do not currently need.
5. **Tier 5 — User Authorization**: Evaluated by NestJS `PermissionsGuard` based on the user's `CompanyMembership.role`, `portalAccess`, and `customPermissions`.

---

# 3. Minimum Data Model Schema (Prisma)

The SaaS Foundation introduces four focused models without altering existing business tables:

```prisma
// Subscription Plan Definition
model SubscriptionPlan {
  id              String            @id @default(cuid())
  code            String            @unique // 'FREE', 'STARTER', 'PRO', 'ENTERPRISE', 'LEGACY_GRANDFATHERED'
  name            String
  nameAr          String?
  priceMonthly    Decimal           @default(0.00) @db.Decimal(12, 2)
  maxUsers        Int               @default(10)
  maxBranches     Int               @default(2)
  storageQuotaMb  Int               @default(10240) // 10 GB
  maxCustomMods   Int               @default(0)
  isActive        Boolean           @default(true)
  createdAt       DateTime          @default(now())
  updatedAt       DateTime          @updatedAt

  subscriptions   Subscription[]
  entitlements    PlanEntitlement[]
}

// Plan-Level Default Module Inclusion
model PlanEntitlement {
  id          String           @id @default(cuid())
  planId      String
  moduleKey   String           // 'crm', 'tasks', 'hr_core', 'hr_attendance', 'finance', 'custom_modules'
  isIncluded  Boolean          @default(true)
  plan        SubscriptionPlan @relation(fields: [planId], references: [id], onDelete: Cascade)

  @@unique([planId, moduleKey])
}

// Company Subscription Instance
model Subscription {
  id                  String             @id @default(cuid())
  companyId           String             @unique // 1 Subscription per Company
  planId              String
  status              SubscriptionStatus @default(ACTIVE)
  billingInterval     BillingInterval    @default(MONTHLY)
  currentPeriodStart  DateTime           @default(now())
  currentPeriodEnd    DateTime
  customMaxUsers      Int?               // Negotiated override
  customMaxBranches   Int?               // Negotiated override
  customStorageQuotaMb Int?              // Negotiated override
  createdAt           DateTime           @default(now())
  updatedAt           DateTime           @updatedAt

  company             Company            @relation(fields: [companyId], references: [id], onDelete: Cascade)
  plan                SubscriptionPlan   @relation(fields: [planId], references: [id])
}

// Per-Company Independent Module State & Platform Overrides
model CompanyModule {
  id                  String           @id @default(cuid())
  companyId           String
  moduleKey           String           // 'crm', 'tasks', 'hr_core', etc.
  isEnabled           Boolean          @default(true)  // Toggled by Company Admin
  isGrantedByPlatform Boolean          @default(true)  // Platform Owner Override
  customConfig        Json?            // Tenant module settings/branding
  updatedBy           String?          // User ID who toggled
  updatedAt           DateTime         @updatedAt

  company             Company          @relation(fields: [companyId], references: [id], onDelete: Cascade)

  @@unique([companyId, moduleKey])
  @@index([companyId, isEnabled])
}

enum SubscriptionStatus {
  TRIAL
  ACTIVE
  PAST_DUE
  SUSPENDED
  CANCELED
  EXPIRED
}

enum BillingInterval {
  MONTHLY
  YEARLY
}
```

---

# 4. Backend Enforcement & Guard Implementation

```typescript
// src/common/guards/module-entitlement.guard.ts
import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PrismaService } from '../prisma.service';

@Injectable()
export class ModuleEntitlementGuard implements CanActivate {
  constructor(private reflector: Reflector, private prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredModule = this.reflector.get<string>('REQUIRED_MODULE', context.getClass()) ||
                           this.reflector.get<string>('REQUIRED_MODULE', context.getHandler());

    if (!requiredModule) return true;

    const req = context.switchToHttp().getRequest();
    const user = req.user;

    // Platform Super Admins have ambient access for administration
    if (user.isPlatformAdmin) return true;

    const companyId = user.companyId;

    // 1. Check Company Module State (Tiers 3 & 4)
    const companyModule = await this.prisma.companyModule.findUnique({
      where: { companyId_moduleKey: { companyId, moduleKey: requiredModule } },
    });

    // Check if company admin disabled it
    if (companyModule && !companyModule.isEnabled) {
      throw new ForbiddenException({
        code: 'MODULE_DISABLED_BY_ADMIN',
        message: `The module '${requiredModule}' has been deactivated by your organization administrator.`,
      });
    }

    // Check if platform owner explicitly revoked it
    if (companyModule && !companyModule.isGrantedByPlatform) {
      throw new ForbiddenException({
        code: 'MODULE_REVOKED_BY_PLATFORM',
        message: `Access to the module '${requiredModule}' has been revoked for this company.`,
      });
    }

    // 2. Check Plan Entitlement (Tier 2) if no explicit company override exists
    if (!companyModule) {
      const subscription = await this.prisma.subscription.findUnique({
        where: { companyId },
        include: { plan: { include: { entitlements: true } } },
      });

      const isEntitled = subscription?.plan?.entitlements.some(
        (e) => e.moduleKey === requiredModule && e.isIncluded
      );

      if (!isEntitled) {
        throw new ForbiddenException({
          code: 'MODULE_NOT_ENTITLED',
          message: `Your company's subscription plan does not include the '${requiredModule}' module.`,
        });
      }
    }

    return true;
  }
}
```

---

# 5. Zero Data Loss Guarantee on Deactivation

When a module is disabled (`isEnabled = false`) or revoked (`isGrantedByPlatform = false`):
- **Zero Deletions**: No SQL `DELETE`, `TRUNCATE`, or destructive updates are executed against data tables (`Customer`, `Deal`, `Employee`, `Invoice`, etc.).
- **Read/Write Protection**: API requests are blocked at the controller boundary by `ModuleEntitlementGuard` with HTTP 403.
- **Immediate Recovery**: If the company administrator re-enables the module in their settings (or the Platform Owner restores the override), the module immediately resumes with 100% of historical data, relationships, and configurations intact.
