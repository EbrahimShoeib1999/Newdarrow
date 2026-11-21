# SUBSCRIPTION ENGINE ARCHITECTURE
## Subscription Lifecycle, Plan Management, Quotas & Billing Mechanics for D-Arrow

---

# 1. Executive Summary & Core Objectives

The D-Arrow Subscription Engine is the commercial and operational core of the SaaS platform. It governs:
1. **Tiered Product Access**: Mapping commercial plans to entitled system modules and feature capabilities.
2. **Quota & Usage Enforcement**: Enforcing user limits, storage capacities, branch counts, and API consumption without performance bottlenecks.
3. **Lifecycle State Management**: Managing transitions across trial, active, past-due, suspended, and canceled states with zero data loss.
4. **Billing & Invoice Governance**: Coordinating recurring billing intervals, proration calculations, and ZATCA Phase 2 compliance readiness for GCC enterprise invoicing.

---

# 2. Plan Tiers, Quotas & Feature Matrices

```
+-------------------------------------------------------------------------------------------------------+
|                                    D-ARROW SUBSCRIPTION TIERS                                         |
+-------------------+--------------------+-----------------------+---------------------+----------------+
|  FREE / TRIAL     |  STARTER           |  PROFESSIONAL         |  ENTERPRISE         |  CUSTOM        |
|  14-day full eval |  Small teams       |  Growing businesses   |  Large corporations |  Tailored SLA  |
|  Up to 3 users    |  Up to 10 users    |  Up to 50 users       |  Unlimited users    |  Custom quotas |
|  1 branch         |  2 branches        |  10 branches          |  Unlimited branches |  Custom limits |
|  1 GB storage     |  10 GB storage     |  100 GB storage       |  1 TB+ storage      |  Dedicated S3  |
|  Core CRM & Tasks |  CRM + HR Core     |  Full Suite + Finance |  Full + Custom Mods |  All Features  |
+-------------------+--------------------+-----------------------+---------------------+----------------+
```

### 2.1 Standard Plan Matrix
| Parameter | Free / Trial | Starter | Professional | Enterprise | Custom |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Max Active Users** | 3 | 10 | 50 | Unlimited (Tiered) | Negotiated |
| **Max Branches** | 1 | 2 | 10 | Unlimited | Negotiated |
| **Storage Quota** | 1 GB | 10 GB | 100 GB | 1 TB | Unlimited |
| **CRM Module** | Basic | Full | Advanced | Advanced + SLA | Custom |
| **HR & People** | View only | Core (Employees) | Full (Attendance, Leaves) | Full + Payroll | Custom |
| **Finance & Invoicing** | 5 Invoices/mo | 50 Invoices/mo | Unlimited | Multi-Currency + ZATCA | Custom |
| **Custom Modules Engine** | None | Read-Only (1 mod) | Up to 5 Custom Mods | Unlimited Custom Mods | Unlimited |
| **Audit Log Retention** | 7 Days | 30 Days | 365 Days | 6 Years (Statutory) | Dedicated |
| **SLA & Support** | Community | Standard Email | Priority 8x5 | Dedicated CSM 24/7 | Custom SLA |

---

# 3. Data Model Architecture (Prisma Schema)

```prisma
// Subscription Plan Definition
model SubscriptionPlan {
  id              String         @id @default(uuid())
  code            String         @unique // FREE, STARTER, PRO, ENTERPRISE
  name            String         // Display name in Arabic & English
  nameAr          String?
  description     String?
  priceMonthly    Decimal        @db.Decimal(12, 2) // SAR
  priceYearly     Decimal        @db.Decimal(12, 2) // SAR (annual discount)
  maxUsers        Int            @default(5)
  maxBranches     Int            @default(1)
  storageQuotaMb  Int            @default(1024) // 1 GB in MB
  maxCustomMods   Int            @default(0)
  isPublic        Boolean        @default(true)
  isActive        Boolean        @default(true)
  createdAt       DateTime       @default(now())
  updatedAt       DateTime       @updatedAt

  subscriptions   Subscription[]
  entitlements    PlanEntitlement[]
}

// Module Entitlements granted by a Plan
model PlanEntitlement {
  id          String           @id @default(uuid())
  planId      String
  moduleKey   String           // 'crm', 'hr_core', 'hr_attendance', 'finance', 'custom_modules'
  isIncluded  Boolean          @default(true)
  plan        SubscriptionPlan @relation(fields: [planId], references: [id], onDelete: Cascade)

  @@unique([planId, moduleKey])
}

// Tenant's Active Subscription Instance
model Subscription {
  id                  String             @id @default(uuid())
  companyId           String             @unique // One active subscription per company
  planId              String
  status              SubscriptionStatus @default(TRIAL)
  billingInterval     BillingInterval    @default(MONTHLY) // MONTHLY, YEARLY
  currentPeriodStart  DateTime           @default(now())
  currentPeriodEnd    DateTime
  trialEndsAt         DateTime?
  gracePeriodEndsAt   DateTime?
  canceledAt          DateTime?
  cancelReason        String?
  customMaxUsers      Int?               // Plan override if negotiated
  customMaxBranches   Int?               // Plan override if negotiated
  customStorageQuotaMb Int?              // Plan override if negotiated
  createdAt           DateTime           @default(now())
  updatedAt           DateTime           @updatedAt

  company             Company            @relation(fields: [companyId], references: [id], onDelete: Cascade)
  plan                SubscriptionPlan   @relation(fields: [planId], references: [id])
  invoices            SubscriptionInvoice[]
  usageLogs           UsageRecord[]

  @@index([status, currentPeriodEnd])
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
  MULTI_YEAR
}
```

---

# 4. Subscription State Machine & Lifecycle Transitions

```
                    +-----------------------------+
                    | 1. TRIAL                    |
                    | (14-day full feature eval)  |
                    +-----------------------------+
                       |                        |
        (Subscribed /  |                        | (Trial expires
         Paid invoice) v                        v  without payment)
+-----------------------------+          +-----------------------------+
| 2. ACTIVE                   |          | 6. EXPIRED                  |
| (Full read/write by quota)  |          | (Read-only for 30 days)     |
+-----------------------------+          +-----------------------------+
     |                    |                           |
(Payment issue /          | (Voluntary                | (Payment made)
 Renewal failure)         |  cancellation)            v
     v                    v              +-----------------------------+
+-------------------+ +---------------+  | Reactivated to ACTIVE       |
| 3. PAST_DUE       | | 5. CANCELED   |  +-----------------------------+
| (14-day grace)    | | (At term end) |
+-------------------+ +---------------+
     |
(Grace expires > 14 days)
     v
+-----------------------------+
| 4. SUSPENDED                |
| (Write-blocked, Read-only)  |
+-----------------------------+
```

### 4.1 State Invariants & Behavior
1. **Zero Data Loss Guarantee**: Under no circumstances does a state transition to `PAST_DUE`, `SUSPENDED`, or `EXPIRED` delete, truncate, or overwrite tenant business records (CRM deals, invoices, customer contacts, employee logs).
2. **Graceful Read-Only Degradation**:
   - When a tenant enters `PAST_DUE`, users see a prominent warning banner with remaining grace period days. All read and write operations remain intact for 14 days.
   - When transitioning from `PAST_DUE` to `SUSPENDED`, all `POST`, `PUT`, `PATCH`, and `DELETE` requests targeting business entities are blocked by the NestJS `SubscriptionGuard` with HTTP 402 (`Payment Required`), while `GET` requests remain accessible so the company can retrieve or export their business data.
3. **Self-Service Reactivation**: When an outstanding balance is settled, the state machine transitions immediately back to `ACTIVE`, clearing warning flags in real-time.

---

# 5. Quota & Limits Enforcement Engine

### 5.1 Quota Evaluation Strategy
To minimize database query latency, quota checks are executed via high-efficiency indexed count queries or cached tenant metric counters:

```typescript
// src/modules/subscriptions/guards/quota.guard.ts
import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PrismaService } from '../../prisma/prisma.service';
import { TenantContextService } from '../../../common/context/tenant-context.service';

@Injectable()
export class QuotaGuard implements CanActivate {
  constructor(private reflector: Reflector, private prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const quotaType = this.reflector.get<string>('QUOTA_CHECK', context.getHandler());
    if (!quotaType) return true;

    const companyId = TenantContextService.getCompanyId();
    const subscription = await this.prisma.subscription.findUnique({
      where: { companyId },
      include: { plan: true },
    });

    if (!subscription || subscription.status === 'SUSPENDED' || subscription.status === 'EXPIRED') {
      throw new ForbiddenException({
        code: 'SUBSCRIPTION_INACTIVE',
        message: 'Your company subscription is suspended or expired. Please update billing to proceed.',
      });
    }

    const effectiveMaxUsers = subscription.customMaxUsers ?? subscription.plan.maxUsers;
    const effectiveMaxBranches = subscription.customMaxBranches ?? subscription.plan.maxBranches;

    if (quotaType === 'USERS') {
      const activeUsersCount = await this.prisma.companyMembership.count({
        where: { companyId },
      });
      if (activeUsersCount >= effectiveMaxUsers) {
        throw new ForbiddenException({
          code: 'USER_QUOTA_EXCEEDED',
          message: `Your plan user limit (${effectiveMaxUsers}) has been reached. Please upgrade your subscription.`,
          current: activeUsersCount,
          max: effectiveMaxUsers,
        });
      }
    }

    if (quotaType === 'BRANCHES') {
      const branchCount = await this.prisma.branch.count({
        where: { companyId },
      });
      if (branchCount >= effectiveMaxBranches) {
        throw new ForbiddenException({
          code: 'BRANCH_QUOTA_EXCEEDED',
          message: `Your plan branch limit (${effectiveMaxBranches}) has been reached.`,
          current: branchCount,
          max: effectiveMaxBranches,
        });
      }
    }

    return true;
  }
}
```

### 5.2 Storage Quota Monitoring
- Monitored continuously across all CRM attachments (`CrmAttachment.size`), invoice PDFs, and employee document uploads.
- When storage usage crosses **85%**, warning notifications are dispatched to the company's `SUPER_ADMIN`.
- When storage usage reaches **100%**, new binary uploads are blocked while existing files remain downloadable and accessible.

---

# 6. Upgrade, Downgrade & Proration Mechanics

### 6.1 Proration Model
When a customer upgrades mid-cycle (e.g., from *Starter Monthly (500 SAR)* to *Professional Monthly (1,500 SAR)* after 15 days of a 30-day month):
1. **Unused Credit Calculation**:
   $$\text{Unused Credit} = \text{Current Plan Price} \times \frac{\text{Days Remaining}}{\text{Total Days in Interval}}$$
   $$\text{Unused Credit} = 500 \times \frac{15}{30} = 250\text{ SAR}$$
2. **New Tier Charge**:
   $$\text{New Charge} = \text{New Plan Price} \times \frac{\text{Days Remaining}}{\text{Total Days in Interval}}$$
   $$\text{New Charge} = 1500 \times \frac{15}{30} = 750\text{ SAR}$$
3. **Net Prorated Charge Due Now**:
   $$\text{Net Due} = 750 - 250 = 500\text{ SAR}$$

### 6.2 Downgrade Quota Grace Handling
When a tenant requests a downgrade to a tier with lower quotas (e.g., currently 18 users, downgrading to Starter with 10 max users):
- The downgrade takes effect at the **end of the current billing period** (`currentPeriodEnd`).
- The company admin is notified to deactivate excess user seats or branches prior to the renewal date.
- If excess resources remain active on the transition date, the subscription transitions to a **Quota Warning** state allowing 7 days to reassign or deactivate seats before the newest seats are marked inactive in reverse creation order.

---

# 7. ZATCA Compliance & Invoicing Engine Readiness

In accordance with the Saudi Zakat, Tax and Customs Authority (ZATCA) regulations for Phase 2 e-Invoicing:
1. **Subscription Invoice Generation**:
   - Every renewal, upgrade, or add-on purchase creates a formal `SubscriptionInvoice` in PostgreSQL.
   - Contains UUID, sequential invoice reference (`INV-YYYY-XXXXX`), issue timestamp, buyer and seller VAT registration numbers, line items with standard 15% VAT calculation.
2. **Cryptographic Readiness**:
   - Data fields accommodate ZATCA cryptographic invoice hash (SHA-256), cryptographic stamp, and Base64-encoded TLV QR code payload (Seller Name, VAT Number, Timestamp, Total Amount, VAT Total).
3. **Payment Provider Integration Abstraction**:
   - Clean provider interface (`PaymentGatewayService`) supporting local Saudi payment gateways (Mada, STC Pay, HyperPay, Moyasar, Tap) without vendor lock-in.
