# TENANT MANAGEMENT ARCHITECTURE
## Multi-Tenancy Architecture, Isolation Strategy & Tenant Lifecycle for D-Arrow

---

# 1. Executive Summary & Architectural Paradigm

D-Arrow is architected as a high-performance, multi-tenant B2B SaaS platform designed for mid-market and enterprise service companies across Saudi Arabia and the GCC. A core pillar of the platform is reliable tenant isolation, data security, operational agility, and architectural simplicity.

### Isolation Strategy Decision: Shared Database with Row-Level Tenant Isolation
Multi-tenant architectures generally fall into three categories:
1. **Database-per-tenant**: Separate physical database per tenant. Highest physical isolation, but massive operational overhead (connection pooling exhaustion, 100+ simultaneous database migrations, high cost per idle tenant).
2. **Schema-per-tenant**: Separate PostgreSQL schema (`CREATE SCHEMA tenant_xxx`) per tenant within a single database. Reasonable isolation, but complex migration tooling, schema drift risks, cross-tenant reporting complexity, and PostgreSQL catalog bloat at scale.
3. **Shared Database, Shared Schema with Row-Level Isolation (D-Arrow's Chosen Model)**: Every tenant-bound table contains a mandatory, non-nullable foreign key `companyId: String` referencing `Company.id`, backed by composite B-Tree indexes `(companyId, id)`, `(companyId, createdAt)`, and foreign keys with `ON DELETE RESTRICT` or `ON DELETE CASCADE`.

```
+--------------------------------------------------------------------------------------------------+
|                                    D-ARROW APPLICATION LAYER                                     |
|                                                                                                  |
|   +------------------------------------------------------------------------------------------+   |
|   |                          NestJS Tenancy & Authorization Layer                            |   |
|   |  - JwtAuthGuard: Extracts user identity & memberships                                     |   |
|   |  - TenantContextInterceptor: Binds tenantId (companyId) to AsyncLocalStorage              |   |
|   |  - TenantContextService: Provides ambient companyId to all repositories/services        |   |
|   |  - TenantPrismaExtension: Automatically injects `{ companyId }` into all WHERE clauses   |   |
|   +------------------------------------------------------------------------------------------+   |
+--------------------------------------------------------------------------------------------------+
                                                 |
                                                 v
+--------------------------------------------------------------------------------------------------+
|                                      POSTGRESQL DATABASE                                         |
|                                                                                                  |
|   +------------------------+  +------------------------+  +----------------------------------+   |
|   |  Tenant A (Alpha Co.)  |  |  Tenant B (Beta Co.)   |  |   Tenant C (Gamma Corp.)         |   |
|   |  companyId = 'cmp_101' |  |  companyId = 'cmp_102' |  |   companyId = 'cmp_103'          |   |
|   |  Data Rows (CRM, HR)   |  |  Data Rows (CRM, HR)   |  |   Data Rows (CRM, HR)            |   |
|   +------------------------+  +------------------------+  +----------------------------------+   |
|   +------------------------------------------------------------------------------------------+   |
|   |  Shared PostgreSQL Tables: Customer, Deal, Employee, Invoice, ModuleDefinition, ...      |   |
|   |  Row-level composite indexes: @@index([companyId, status]), @@unique([companyId, code])  |   |
|   +------------------------------------------------------------------------------------------+   |
+--------------------------------------------------------------------------------------------------+
```

---

# 2. The "One Account = One Company" Strict Invariant

### 2.1 The Invariant Definition
In D-Arrow, a user account (`User`) is strictly bound to exactly **one** company membership (`CompanyMembership`). A user cannot belong to multiple companies simultaneously.

### 2.2 Business & Security Justifications
1. **Zero Cross-Tenant Leakage**: Eliminates session ambiguity, tenant context spoofing, and accidental cross-company data modifications by administrators.
2. **Deterministic Security Context**: At every API call, the authenticated user's `User` record maps to exactly one `CompanyMembership`, which points to exactly one `Company`. There is no need for dynamic "company switcher" headers that can be manipulated or forged.
3. **Simplified Compliance & Data Governance**: In the Saudi enterprise and legal context, corporate employees, HR managers, and sales reps must have clear corporate attribution. User accounts are corporate assets tied to a single employer's tenant domain.
4. **Clean Identity Hierarchy**:
   - Platform Administrators operate at the Platform Control Plane (`User.isPlatformAdmin = true`).
   - Tenant Users operate within their single company boundary (`CompanyMembership.companyId`).

### 2.3 Physical Database Enforcement
The invariant is enforced at the physical database layer via a unique constraint and index on `CompanyMembership.userId`:

```prisma
model CompanyMembership {
  id         String     @id @default(uuid())
  userId     String     @unique // Strictly enforces 1 User -> 1 Company Membership
  companyId  String
  role       String     // SUPER_ADMIN, ADMIN, MANAGER, etc.
  createdAt  DateTime   @default(now())
  updatedAt  DateTime   @updatedAt

  user       User       @relation(fields: [userId], references: [id], onDelete: Cascade)
  company    Company    @relation(fields: [companyId], references: [id], onDelete: Cascade)

  @@index([companyId])
}
```

### 2.4 Invariant Verification Evidence (PostgreSQL 16)
Physical verification executed on the production database:
```sql
SELECT indexname, indexdef 
FROM pg_indexes 
WHERE tablename = 'CompanyMembership' AND indexname LIKE '%userId%';
```
**Result**:
- Index: `CompanyMembership_userId_key`
- Definition: `CREATE UNIQUE INDEX "CompanyMembership_userId_key" ON public."CompanyMembership" USING btree ("userId")`
- Data audit: 103 Users, 99 CompanyMemberships, 106 Companies, **0 duplicate memberships detected**.

---

# 3. Tenant Isolation Enforcement Mechanics

To guarantee that tenant boundaries can never be breached, D-Arrow utilizes three concentric rings of enforcement:

```
[ Ring 1: NestJS Authentication & Context Interceptor (Ambient Tenant ID) ]
                          |
                          v
[ Ring 2: Service Layer & Tenant Context Guard (Validation & Entitlements) ]
                          |
                          v
[ Ring 3: Prisma ORM Query Extension & Composite Indexes (Physical WHERE Filtering) ]
```

### 3.1 Ring 1: Ambient Tenant Context (`AsyncLocalStorage`)
NestJS utilizes Node.js `AsyncLocalStorage` to maintain an immutable ambient tenant execution context across asynchronous call stacks without relying on error-prone manual parameter passing.

```typescript
// src/common/context/tenant-context.service.ts
import { Injectable } from '@nestjs/common';
import { AsyncLocalStorage } from 'async_hooks';

export interface TenantContext {
  userId: string;
  companyId: string;
  role: string;
  isPlatformAdmin: boolean;
}

@Injectable()
export class TenantContextService {
  private static readonly storage = new AsyncLocalStorage<TenantContext>();

  static run<T>(context: TenantContext, callback: () => Promise<T>): Promise<T> {
    return this.storage.run(context, callback);
  }

  static get(): TenantContext | undefined {
    return this.storage.getStore();
  }

  static getCompanyId(): string {
    const store = this.get();
    if (!store?.companyId && !store?.isPlatformAdmin) {
      throw new Error('Tenant context missing: companyId is not defined in current execution context');
    }
    return store?.companyId || '';
  }
}
```

### 3.2 Ring 2: Tenant Context Interceptor
```typescript
// src/common/interceptors/tenant-context.interceptor.ts
import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { Observable, from } from 'rxjs';
import { TenantContextService } from '../context/tenant-context.service';

@Injectable()
export class TenantContextInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const req = context.switchToHttp().getRequest();
    const user = req.user; // Populated by JwtAuthGuard from CompanyMembership

    if (!user) {
      return next.handle();
    }

    const tenantContext = {
      userId: user.id,
      companyId: user.companyId,
      role: user.role,
      isPlatformAdmin: user.isPlatformAdmin || false,
    };

    return from(TenantContextService.run(tenantContext, () => next.handle().toPromise()));
  }
}
```

### 3.3 Ring 3: Prisma Tenancy Extension (Automatic Query Partitioning)
Prisma Client extensions ensure that all database queries against tenant-owned models automatically append `where: { companyId }` unless explicitly bypassed by an authorized platform administrator operation:

```typescript
// src/common/prisma/prisma-tenancy.extension.ts
import { Prisma } from '@prisma/client';
import { TenantContextService } from '../context/tenant-context.service';

const TENANT_BOUND_MODELS = [
  'Customer', 'Lead', 'Deal', 'CrmActivity', 'CrmNotification', 'CrmContract',
  'CrmQuotation', 'CrmTask', 'CrmNote', 'CrmAttachment', 'CrmClientReport',
  'Employee', 'Attendance', 'LeaveRequest', 'Invoice', 'DepartmentTask',
  'ModuleDefinition', 'CustomRecord'
];

export const tenantPrismaExtension = Prisma.defineExtension((client) => {
  return client.$extends({
    query: {
      $allModels: {
        async $allOperations({ model, operation, args, query }) {
          if (!TENANT_BOUND_MODELS.includes(model)) {
            return query(args);
          }

          const tenant = TenantContextService.get();
          // Platform admins can explicitly query across tenants if specified
          if (tenant?.isPlatformAdmin && (args as any)?.bypassTenantFilter) {
            delete (args as any).bypassTenantFilter;
            return query(args);
          }

          const companyId = TenantContextService.getCompanyId();

          if (['findUnique', 'findFirst', 'findMany', 'count', 'aggregate', 'groupBy'].includes(operation)) {
            args.where = { ...(args.where || {}), companyId };
          } else if (['create', 'createMany'].includes(operation)) {
            if (operation === 'create') {
              args.data = { ...(args.data || {}), companyId };
            } else if (Array.isArray(args.data)) {
              args.data = args.data.map((item: any) => ({ ...item, companyId }));
            }
          } else if (['update', 'updateMany', 'upsert', 'delete', 'deleteMany'].includes(operation)) {
            args.where = { ...(args.where || {}), companyId };
          }

          return query(args);
        },
      },
    },
  });
});
```

---

# 4. Complete Tenant Lifecycle State Machine

A company tenant progresses through seven well-defined lifecycle states:

```
                  +-------------------+
                  | 1. PROVISIONING   |
                  +-------------------+
                            | (Successful seed & verification)
                            v
                  +-------------------+
                  | 2. ACTIVE         | <---------------------------+
                  +-------------------+                             |
                   |                 |                              |
(Payment issue /   |                 | (Voluntary lock /            | (Payment settled /
 Grace expiry)     v                 v  compliance freeze)          |  Reactivation)
      +-------------------+   +--------------------+                |
      | 3. PAST_DUE       |   | 4. SUSPENDED       | ---------------+
      +-------------------+   +--------------------+
               |                         |
               | (Overdue > 30 days)     | (Termination requested)
               v                         v
      +--------------------------------------------+
      | 5. CANCELED (Grace Read-Only Retention)    |
      +--------------------------------------------+
                            |
                            | (Retention expiry: 90 days)
                            v
      +--------------------------------------------+
      | 6. ARCHIVED (Cold Encrypted Backup)        |
      +--------------------------------------------+
                            |
                            | (Legal purge window passed)
                            v
      +--------------------------------------------+
      | 7. PURGED (GDPR / Regulatory Erasure)      |
      +--------------------------------------------+
```

### 4.1 State Definitions & Access Rules
| State | Read Access | Write Access | User Login | Background Jobs | Description |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **PROVISIONING** | System only | System only | Disabled | Active | Initial tenant creation, DB seeding, admin invite dispatch. |
| **ACTIVE** | Full | Full | Enabled | Active | Fully operational tenant in good standing. |
| **PAST_DUE** | Full | Restricted | Enabled | Active | Billing payment failed; enters 14-day grace period with banner. |
| **SUSPENDED** | Read-Only | Blocked | Admin only | Paused | Tenant locked for non-payment or administrative compliance review. |
| **CANCELED** | Read-Only | Blocked | Admin only | Disabled | Subscription canceled; enters 90-day data retention window. |
| **ARCHIVED** | Blocked | Blocked | Disabled | Disabled | Data exported to encrypted cold archive; tables marked archived. |
| **PURGED** | None | None | Disabled | Disabled | Physical cryptographic erasure after legal audit retention period. |

### 4.2 State Transition Guards
All state transitions are managed exclusively through the `TenantLifecycleService` and recorded in the immutable `TenantLifecycleLog` audit table:
- A transition to `SUSPENDED` terminates all active JWT sessions for non-admin users of that company.
- A transition to `ACTIVE` from `SUSPENDED` re-enables login and restores background sync jobs.
- No direct database row updates to `Company.status` are allowed without a corresponding audit event.

---

# 5. Multi-Branch Architecture Within a Single Tenant

Mid-market enterprises in KSA frequently operate multiple physical offices, showrooms, warehouses, and sales branches (e.g., Riyadh HQ, Jeddah Branch, Dammam Office).

### 5.1 Branch Model & Relationship
```prisma
model Branch {
  id          String    @id @default(uuid())
  companyId   String
  code        String    // e.g., 'RUH-01', 'JED-02'
  name        String    // e.g., 'Riyadh Flagship Branch'
  city        String    // e.g., 'Riyadh'
  isHeadquarters Boolean @default(false)
  isActive    Boolean   @default(true)
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt

  company     Company   @relation(fields: [companyId], references: [id], onDelete: Cascade)
  employees   Employee[]
  deals       Deal[]
  invoices    Invoice[]

  @@unique([companyId, code])
  @@index([companyId, isActive])
}
```

### 5.2 Branch Scoping & User Permissions
- **Tenant-Level Scope (`SUPER_ADMIN`, `ADMIN`)**: Can view, report, and manage entities across all company branches.
- **Branch-Level Scope (`MANAGER`, `EMPLOYEE`)**: By default, data operations (CRM leads, deals, employee attendance, department tasks) are filtered by the employee's assigned `branchId`, while respecting the overarching `companyId` boundary.
- **Cross-Branch Transfers**: Reassigning an employee, customer, or asset between branches preserves full audit history within the company without crossing tenant borders.

---

# 6. Tenant Data Lifecycle, Backup & Archiving

### 6.1 Cold Archiving Procedure
When a tenant enters `ARCHIVED` status (after 90 days of cancellation):
1. **JSON Snapshot Generation**: A background worker streams all tenant data partitioned by table into an encrypted JSON/BSON package (`AES-256-GCM`).
2. **Object Storage Export**: The encrypted snapshot is uploaded to secure tenant archive storage (`tenants/{companyId}/archives/final-export.enc`).
3. **Table Scrubber**: The active rows in PostgreSQL are soft-deleted or purged in strict reverse foreign-key order.
4. **Verification**: The SHA-256 checksum of the archive package is saved in the platform database with the archive timestamp.

### 6.2 Data Retention & Purge Policy
Under Saudi corporate and financial compliance (ZATCA and MOCI regulations):
- **Financial Invoices & Tax Records**: Retained for a mandatory **6-year** statutory period.
- **CRM & General Communication Logs**: Purged after **90 days** post-cancellation unless the tenant requests an immediate privacy erasure or extended compliance retention.
- **Physical Erasure**: Executed by a cryptographically verified background job requiring two-factor authorization from a `PLATFORM_SUPER_ADMIN`.
