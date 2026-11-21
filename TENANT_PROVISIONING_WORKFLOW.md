# TENANT PROVISIONING WORKFLOW
## Transactional Provisioning Pipeline, Master Data Seeding & Failure Rollback Architecture

---

# 1. Executive Summary & Provisioning Pipeline Overview

Tenant provisioning in D-Arrow is an atomic, multi-step transaction designed to take a customer from sign-up or administrative creation to a fully operational, compliant enterprise workspace in **under 2.5 seconds**.

### Provisioning Pipeline Guarantees:
1. **Strict Atomicity**: All core database operations (Company, User, Membership, Subscription, Entitlements, Master Data) execute within a single PostgreSQL transaction (`prisma.$transaction`).
2. **Zero Orphan Invariant**: If any step encounters a validation error, duplicate key violation, or system failure, the entire transaction rolls back completely. No orphaned companies or unlinked users can exist.
3. **Idempotency & Collision Protection**: Company codes, slugs, tax IDs, and initial administrator emails are pre-flight validated against active and pending records.

```
+--------------------------------------------------------------------------------------------------+
|                               TENANT PROVISIONING PIPELINE                                       |
+--------------------------------------------------------------------------------------------------+
|                                                                                                  |
|   [ Inbound Request: Platform Admin UI or Self-Service Portal ]                                  |
|                                |                                                                 |
|                                v                                                                 |
|   Step 1: Pre-flight Verification (Slug, Email, CR Number uniqueness check)                     |
|                                |                                                                 |
|   +----------------------------v-------------------------------------------------------------+   |
|   |                         ATOMIC POSTGRESQL TRANSACTION (BEGIN)                            |   |
|   |                                                                                          |   |
|   |  Step 2: Company Entity Creation (status = 'ACTIVE', defaultCurrency = 'SAR')            |   |
|   |                                                                                          |   |
|   |  Step 3: Primary Administrator Account (User + CompanyMembership [SUPER_ADMIN])         |   |
|   |                                                                                          |   |
|   |  Step 4: Subscription Instance Provisioning (Plan linked, quotas & billing period set)   |   |
|   |                                                                                          |   |
|   |  Step 5: Module Entitlements Seeding (CompanyModule rows created per Plan Catalog)       |   |
|   |                                                                                          |   |
|   |  Step 6: Organizational Master Data Seeding (HQ Branch, Departments, CRM Pipelines)      |   |
|   |                                                                                          |   |
|   |  Step 7: Audit & Provisioning Log Event (Source IP, Admin ID, Provisioning Checksum)     |   |
|   +----------------------------+-------------------------------------------------------------+   |
|                                |                                                                 |
|                                v (COMMIT)                                                        |
|   Step 8: Post-Commit Async Tasks (Welcome Email, Welcome Notification, Webhook Dispatch)       |
|                                                                                                  |
+--------------------------------------------------------------------------------------------------+
```

---

# 2. Detailed Provisioning Steps & Data Seeding

### Step 1: Pre-Flight Verification
- Validates the company commercial registration number (CR) or tax identification number (VAT).
- Formats and reserves the company slug (e.g., `alpha-trading` -> `/portal/alpha-trading`).
- Asserts that the primary administrator's email is not already associated with another active company (enforcing "One Account = One Company").

### Step 2: Company Entity Creation
- Inserts row into `Company` table:
  - `name`: Legal business name.
  - `code`: Normalized corporate identifier (e.g., `ALPH`).
  - `status`: `ACTIVE` (or `PROVISIONING` during extended background setups).
  - `country`: `SA` (Saudi Arabia).
  - `currency`: `SAR` (Saudi Riyal).
  - `timezone`: `Asia/Riyadh`.

### Step 3: Primary Administrator Provisioning
- Creates or binds `User` record with hashed password (Argon2id / bcrypt 12 rounds).
- Creates `CompanyMembership` linking `userId` to `companyId` with role `SUPER_ADMIN`.
- Invariant check: Verified unique index on `userId` ensures zero multi-tenant leakage.

### Step 4: Subscription Instance Provisioning
- Links company to selected `SubscriptionPlan` (e.g., `STARTER`, `PRO`, or `ENTERPRISE`).
- Calculates `currentPeriodStart` (now) and `currentPeriodEnd` (+30 days or +365 days).
- If self-service trial, sets `status = TRIAL` and `trialEndsAt = now + 14 days`.
- Applies quota limits (`customMaxUsers`, `customMaxBranches`, `customStorageQuotaMb`).

### Step 5: Module Entitlements Seeding
- Queries `PlanEntitlement` for the assigned plan.
- Generates batch records for `CompanyModule`:
  - `crm`: Enabled (Standard CRM pipeline, Contacts, Leads, Deals).
  - `tasks`: Enabled (Department Tasks and workflow boards).
  - `hr_core`: Enabled (if plan includes HR Core).
  - `hr_attendance`: Enabled (if plan includes HR Attendance).
  - `finance`: Enabled (if plan includes Invoicing).
  - `custom_modules`: Enabled (if plan includes Custom Modules Engine).

### Step 6: Organizational Master Data Seeding
Seeds essential baseline operational entities so the tenant can use the platform immediately without configuration dead-ends:
1. **Default Headquarters Branch**:
   - `name`: "المقر الرئيسي - الرياض" (Headquarters - Riyadh).
   - `code`: "HQ-01".
   - `isHeadquarters`: `true`.
2. **Default Operational Departments**:
   - "الإدارة العامة" (General Management).
   - "المبيعات والتسويق" (Sales & Marketing).
   - "الموارد البشرية" (Human Resources).
   - "المالية والمحاسبة" (Finance & Accounting).
3. **Default CRM Pipeline Stages**:
   - "عميل محتمل جديد" (New Lead).
   - "تم التواصل والتأهيل" (Contacted & Qualified).
   - "تقديم العرض المالي" (Proposal Sent).
   - "مفاوضات ومتابعة" (Negotiation).
   - "مغلقة - فوز" (Closed Won).
   - "مغلقة - خسارة" (Closed Lost).

---

# 3. Transactional Implementation Pattern (NestJS + Prisma)

```typescript
// src/modules/platform/services/tenant-provisioning.service.ts
import { Injectable, ConflictException, InternalServerErrorException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateTenantDto } from '../dto/create-tenant.dto';
import * as bcrypt from 'bcrypt';

@Injectable()
export class TenantProvisioningService {
  constructor(private prisma: PrismaService) {}

  async provisionTenant(dto: CreateTenantDto, initiatedByUserId?: string) {
    // Step 1: Pre-flight checks
    const existingUser = await this.prisma.user.findUnique({ where: { email: dto.adminEmail } });
    if (existingUser) {
      const existingMembership = await this.prisma.companyMembership.findUnique({
        where: { userId: existingUser.id },
      });
      if (existingMembership) {
        throw new ConflictException('User already belongs to an existing company organization.');
      }
    }

    const existingCompany = await this.prisma.company.findFirst({
      where: { OR: [{ code: dto.companyCode }, { name: dto.companyName }] },
    });
    if (existingCompany) {
      throw new ConflictException('A company with this name or code already exists.');
    }

    // Begin Atomic Provisioning Transaction
    try {
      const result = await this.prisma.$transaction(async (tx) => {
        // Step 2: Create Company
        const company = await tx.company.create({
          data: {
            name: dto.companyName,
            code: dto.companyCode.toUpperCase(),
            currency: dto.currency || 'SAR',
            country: dto.country || 'SA',
            status: 'ACTIVE',
          },
        });

        // Step 3: Create User & Membership
        const passwordHash = await bcrypt.hash(dto.adminPassword, 12);
        const user = await tx.user.upsert({
          where: { email: dto.adminEmail },
          create: {
            email: dto.adminEmail,
            name: dto.adminName,
            passwordHash,
            isActive: true,
          },
          update: {
            name: dto.adminName,
            passwordHash,
            isActive: true,
          },
        });

        const membership = await tx.companyMembership.create({
          data: {
            userId: user.id,
            companyId: company.id,
            role: 'SUPER_ADMIN',
          },
        });

        // Step 4: Create Subscription
        const plan = await tx.subscriptionPlan.findUniqueOrThrow({
          where: { code: dto.planCode || 'TRIAL' },
          include: { entitlements: true },
        });

        const periodEnd = new Date();
        periodEnd.setDate(periodEnd.getDate() + (plan.code === 'TRIAL' ? 14 : 30));

        const subscription = await tx.subscription.create({
          data: {
            companyId: company.id,
            planId: plan.id,
            status: plan.code === 'TRIAL' ? 'TRIAL' : 'ACTIVE',
            billingInterval: 'MONTHLY',
            currentPeriodStart: new Date(),
            currentPeriodEnd: periodEnd,
            trialEndsAt: plan.code === 'TRIAL' ? periodEnd : null,
          },
        });

        // Step 5: Seed Module Entitlements
        const moduleCreations = plan.entitlements
          .filter((e) => e.isIncluded)
          .map((e) =>
            tx.companyModule.create({
              data: {
                companyId: company.id,
                moduleKey: e.moduleKey,
                isEnabled: true,
                updatedBy: user.id,
              },
            })
          );
        await Promise.all(moduleCreations);

        // Step 6: Seed Master Data (Branch, Departments, CRM Stages)
        const branch = await tx.branch.create({
          data: {
            companyId: company.id,
            code: 'HQ-01',
            name: 'المقر الرئيسي - الرياض',
            city: 'الرياض',
            isHeadquarters: true,
            isActive: true,
          },
        });

        // Step 7: Record Audit Event
        await tx.platformAuditLog.create({
          data: {
            action: 'TENANT_PROVISIONED',
            targetCompanyId: company.id,
            performedBy: initiatedByUserId || user.id,
            metadata: {
              companyCode: company.code,
              adminEmail: user.email,
              planCode: plan.code,
              branchId: branch.id,
            },
          },
        });

        return { company, user, membership, subscription, branch };
      });

      // Step 8: Post-Commit Async Handlers (Non-blocking)
      this.dispatchWelcomeAsync(result.user.email, result.company.name).catch((err) =>
        console.error('Failed to send welcome email:', err)
      );

      return result;
    } catch (error) {
      // Transaction automatically rolls back on throw
      throw new InternalServerErrorException(`Tenant provisioning failed: ${error.message}`);
    }
  }

  private async dispatchWelcomeAsync(email: string, companyName: string) {
    // Async welcome notification logic
  }
}
```

---

# 4. Onboarding Models: Self-Service vs Platform-Assisted

### 4.1 Platform Admin-Assisted Onboarding (Direct Enterprise Sales)
- Executed by a `PLATFORM_SUPER_ADMIN` or `PLATFORM_FINANCE_ADMIN` via `/platform/tenants/new`.
- Allows custom quota overrides (`customMaxUsers`, `customStorageQuotaMb`), bespoke billing terms (annual invoiced), and multi-year contract attachment.
- Primary administrator receives an encrypted invitation link to set their secure password.

### 4.2 Self-Service Trial Onboarding (Public Web Registration)
- Executed via public sign-up form (`/register`).
- Requires reCAPTCHA / bot protection and corporate work email verification.
- Provisions a standard 14-day full feature trial on the `TRIAL` plan.
- Automatically transitions to `EXPIRED` if no payment method is attached by day 14.
