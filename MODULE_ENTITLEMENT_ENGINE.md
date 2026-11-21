# MODULE ENTITLEMENT ENGINE
## 4-Tier Entitlement Architecture, Dynamic Registration & Capability Governance for D-Arrow

---

# 1. Executive Summary & Architectural Overview

The D-Arrow Module Entitlement Engine governs how business modules and features are discovered, subscribed to, activated, and consumed across all tenants. 

Instead of hardcoded navigation items and unconditional API routes, D-Arrow enforces a strict, hierarchical **4-Tier Entitlement Filter Pipeline**:

```
+--------------------------------------------------------------------------------------------------+
|                                4-TIER ENTITLEMENT PIPELINE                                       |
+--------------------------------------------------------------------------------------------------+
|                                                                                                  |
|   Tier 1: Global Module Catalog (System Available)                                               |
|   "Is this module installed, active, and available on the D-Arrow platform?"                     |
|                                         |                                                        |
|                                         v (YES)                                                  |
|   Tier 2: Subscription Plan Entitlement (Plan Entitled)                                          |
|   "Is this module included in this company's current commercial plan tier?"                      |
|                                         |                                                        |
|                                         v (YES)                                                  |
|   Tier 3: Company Tenant Activation (Tenant Enabled)                                             |
|   "Has the company administrator enabled this module for their organization?"                    |
|                                         |                                                        |
|                                         v (YES)                                                  |
|   Tier 4: User Role-Based Access Control (User Authorized)                                       |
|   "Does this specific user have the RBAC permissions to view/operate this module?"               |
|                                         |                                                        |
|                                         v (YES)                                                  |
|   RESULT: Module Loaded in Frontend Navigation & Backend API Operations Authorized               |
+--------------------------------------------------------------------------------------------------+
```

If an entity fails at **any** tier in the pipeline:
- **Frontend**: The navigation item, quick launcher icon, and portal routes are completely pruned from the UI.
- **Backend**: Direct API calls return HTTP 403 / 402 with structured error codes (`MODULE_NOT_ENTITLED`, `MODULE_DISABLED_FOR_TENANT`).

---

# 2. Global Module Catalog & Module Registry

Every module in D-Arrow (standard or custom) is declared in a centralized, type-safe Module Registry with full dependency awareness:

### 2.1 Module Metadata Schema
```typescript
export interface SystemModuleMetadata {
  key: string;                    // Unique identifier (e.g. 'crm', 'hr_core', 'finance')
  nameEn: string;
  nameAr: string;
  category: 'CORE' | 'OPERATIONS' | 'FINANCE' | 'HUMAN_RESOURCES' | 'CUSTOM';
  version: string;                // e.g. '2.4.0'
  minPlanCode: string;            // 'FREE' | 'STARTER' | 'PROFESSIONAL' | 'ENTERPRISE'
  dependencies: string[];         // Module keys that MUST be enabled first
  routePrefix: string;            // e.g. '/crm', '/people', '/finance'
  icon: string;                   // HeroUI / Lucide icon identifier
  isSystemCore: boolean;          // If true, cannot be disabled (e.g., 'dashboard', 'settings')
  activityTypes?: string[];       // Target activity types (e.g., 'trading', 'real_estate')
}
```

### 2.2 Core Module Registry Manifest
```typescript
// src/modules/entitlements/registry/module-catalog.ts
export const SYSTEM_MODULE_CATALOG: SystemModuleMetadata[] = [
  {
    key: 'crm',
    nameEn: 'Customer Relationship Management',
    nameAr: 'إدارة علاقات العملاء',
    category: 'CORE',
    version: '2.5.0',
    minPlanCode: 'FREE',
    dependencies: [],
    routePrefix: '/crm',
    icon: 'UserGroupIcon',
    isSystemCore: false,
  },
  {
    key: 'tasks',
    nameEn: 'Department Tasks & Projects',
    nameAr: 'مهام الأقسام والمشاريع',
    category: 'OPERATIONS',
    version: '2.0.0',
    minPlanCode: 'FREE',
    dependencies: [],
    routePrefix: '/tasks',
    icon: 'ClipboardDocumentCheckIcon',
    isSystemCore: false,
  },
  {
    key: 'hr_core',
    nameEn: 'HR Core (Employees & Org)',
    nameAr: 'الموارد البشرية الأساسية',
    category: 'HUMAN_RESOURCES',
    version: '2.1.0',
    minPlanCode: 'STARTER',
    dependencies: [],
    routePrefix: '/people',
    icon: 'IdentificationIcon',
    isSystemCore: false,
  },
  {
    key: 'hr_attendance',
    nameEn: 'HR Attendance & Leaves',
    nameAr: 'الحضور والإجازات',
    category: 'HUMAN_RESOURCES',
    version: '2.1.0',
    minPlanCode: 'PROFESSIONAL',
    dependencies: ['hr_core'], // Requires HR Core to be active
    routePrefix: '/people/attendance',
    icon: 'CalendarDaysIcon',
    isSystemCore: false,
  },
  {
    key: 'finance',
    nameEn: 'Finance & Invoicing',
    nameAr: 'المالية والفواتير',
    category: 'FINANCE',
    version: '2.0.0',
    minPlanCode: 'PROFESSIONAL',
    dependencies: [],
    routePrefix: '/billing',
    icon: 'BanknotesIcon',
    isSystemCore: false,
  },
  {
    key: 'custom_modules',
    nameEn: 'Custom Modules Engine',
    nameAr: 'محرك الموديلات المخصصة',
    category: 'CUSTOM',
    version: '1.0.0',
    minPlanCode: 'PROFESSIONAL',
    dependencies: [],
    routePrefix: '/modules',
    icon: 'CubeTransparentIcon',
    isSystemCore: false,
  },
];
```

---

# 3. Database Schema for Per-Tenant Module Configuration

```prisma
// Global Module Definition Table
model SystemModule {
  id              String           @id @default(uuid())
  key             String           @unique
  nameEn          String
  nameAr          String
  category        String
  version         String           @default("1.0.0")
  minPlanCode     String           @default("FREE")
  dependencies    String[]         @default([])
  routePrefix     String
  icon            String           @default("CubeIcon")
  isSystemCore    Boolean          @default(false)
  isActive        Boolean          @default(true)
  createdAt       DateTime         @default(now())
  updatedAt       DateTime         @updatedAt

  companyModules  CompanyModule[]
}

// Tenant-Specific Module State
model CompanyModule {
  id              String           @id @default(uuid())
  companyId       String
  moduleKey       String
  isEnabled       Boolean          @default(true)
  customConfig    Json?            // Tenant-specific overrides (labels, workflow rules)
  activatedAt     DateTime         @default(now())
  deactivatedAt   DateTime?
  updatedBy       String?          // User ID who toggled the state
  createdAt       DateTime         @default(now())
  updatedAt       DateTime         @updatedAt

  company         Company          @relation(fields: [companyId], references: [id], onDelete: Cascade)
  systemModule    SystemModule     @relation(fields: [moduleKey], references: [key])

  @@unique([companyId, moduleKey])
  @@index([companyId, isEnabled])
}

// Immutable Module Audit Trail
model ModuleAuditLog {
  id              String           @id @default(uuid())
  companyId       String
  moduleKey       String
  action          String           // ENABLED, DISABLED, CONFIGURED, UPGRADED
  performedBy     String           // User ID
  previousState   Json?
  newState        Json?
  ipAddress       String?
  timestamp       DateTime         @default(now())

  company         Company          @relation(fields: [companyId], references: [id], onDelete: Cascade)

  @@index([companyId, timestamp])
}
```

---

# 4. Dependency Validation & Activation Engine

When a company administrator toggles a module ON or OFF, the `ModuleActivationService` executes rigorous topological dependency validation:

```typescript
// src/modules/entitlements/services/module-activation.service.ts
import { Injectable, BadRequestException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { SYSTEM_MODULE_CATALOG } from '../registry/module-catalog';

@Injectable()
export class ModuleActivationService {
  constructor(private prisma: PrismaService) {}

  async enableModule(companyId: string, moduleKey: string, userId: string): Promise<void> {
    const meta = SYSTEM_MODULE_CATALOG.find((m) => m.key === moduleKey);
    if (!meta) throw new BadRequestException(`Unknown module: ${moduleKey}`);

    // 1. Verify Plan Entitlement (Tier 2)
    const subscription = await this.prisma.subscription.findUnique({
      where: { companyId },
      include: { plan: { include: { entitlements: true } } },
    });

    const isPlanEntitled = subscription?.plan?.entitlements.some(
      (e) => e.moduleKey === moduleKey && e.isIncluded
    );

    if (!isPlanEntitled) {
      throw new ForbiddenException({
        code: 'MODULE_NOT_ENTITLED',
        message: `Module '${meta.nameEn}' is not included in your company's ${subscription?.plan?.name || 'current'} plan.`,
      });
    }

    // 2. Verify Module Dependencies
    if (meta.dependencies.length > 0) {
      const activeModules = await this.prisma.companyModule.findMany({
        where: { companyId, isEnabled: true },
        select: { moduleKey: true },
      });
      const activeKeys = new Set(activeModules.map((m) => m.moduleKey));

      for (const depKey of meta.dependencies) {
        if (!activeKeys.has(depKey)) {
          const depMeta = SYSTEM_MODULE_CATALOG.find((m) => m.key === depKey);
          throw new BadRequestException({
            code: 'DEPENDENCY_MISSING',
            message: `Cannot enable '${meta.nameEn}'. Required dependency '${depMeta?.nameEn || depKey}' is not enabled.`,
          });
        }
      }
    }

    // 3. Upsert CompanyModule record & log audit
    await this.prisma.$transaction([
      this.prisma.companyModule.upsert({
        where: { companyId_moduleKey: { companyId, moduleKey } },
        create: { companyId, moduleKey, isEnabled: true, updatedBy: userId },
        update: { isEnabled: true, deactivatedAt: null, updatedBy: userId },
      }),
      this.prisma.moduleAuditLog.create({
        data: {
          companyId,
          moduleKey,
          action: 'ENABLED',
          performedBy: userId,
          newState: { isEnabled: true },
        },
      }),
    ]);
  }

  async disableModule(companyId: string, moduleKey: string, userId: string): Promise<void> {
    const meta = SYSTEM_MODULE_CATALOG.find((m) => m.key === moduleKey);
    if (meta?.isSystemCore) {
      throw new BadRequestException('System core modules cannot be disabled.');
    }

    // Check if other active modules depend on this one
    const activeModules = await this.prisma.companyModule.findMany({
      where: { companyId, isEnabled: true },
      select: { moduleKey: true },
    });
    const activeKeys = activeModules.map((m) => m.moduleKey);

    const dependents = SYSTEM_MODULE_CATALOG.filter(
      (m) => activeKeys.includes(m.key) && m.dependencies.includes(moduleKey)
    );

    if (dependents.length > 0) {
      const depNames = dependents.map((d) => d.nameEn).join(', ');
      throw new BadRequestException({
        code: 'DEPENDENTS_EXIST',
        message: `Cannot disable '${meta?.nameEn}'. The following active modules depend on it: ${depNames}.`,
      });
    }

    await this.prisma.$transaction([
      this.prisma.companyModule.update({
        where: { companyId_moduleKey: { companyId, moduleKey } },
        data: { isEnabled: false, deactivatedAt: new Date(), updatedBy: userId },
      }),
      this.prisma.moduleAuditLog.create({
        data: {
          companyId,
          moduleKey,
          action: 'DISABLED',
          performedBy: userId,
          newState: { isEnabled: false },
        },
      }),
    ]);
  }
}
```

---

# 5. NestJS API Entitlement Guards

Controllers and route handlers are protected via declarative `@RequireModule()` and `@RequireFeature()` decorators:

```typescript
// Example Controller Protection
@Controller('crm/deals')
@UseGuards(JwtAuthGuard, ModuleEntitlementGuard)
@RequireModule('crm')
export class DealsController {
  // Routes are rejected with HTTP 403 if CRM is not entitled or not enabled
}
```

```typescript
// src/common/guards/module-entitlement.guard.ts
import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PrismaService } from '../prisma/prisma.service';
import { TenantContextService } from '../context/tenant-context.service';

@Injectable()
export class ModuleEntitlementGuard implements CanActivate {
  constructor(private reflector: Reflector, private prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredModule = this.reflector.get<string>('REQUIRED_MODULE', context.getClass()) ||
                           this.reflector.get<string>('REQUIRED_MODULE', context.getHandler());

    if (!requiredModule) return true;

    const companyId = TenantContextService.getCompanyId();
    const isPlatformAdmin = TenantContextService.get()?.isPlatformAdmin;

    // Platform admins have ambient access for administrative tasks
    if (isPlatformAdmin) return true;

    // Check Tenant Enabled State
    const companyModule = await this.prisma.companyModule.findUnique({
      where: { companyId_moduleKey: { companyId, moduleKey: requiredModule } },
    });

    if (!companyModule || !companyModule.isEnabled) {
      throw new ForbiddenException({
        code: 'MODULE_DISABLED_FOR_TENANT',
        message: `Access denied. The module '${requiredModule}' is not active for your company.`,
      });
    }

    return true;
  }
}
```

---

# 6. Frontend Dynamic Navigation & Launcher Hydration

The frontend replaces hardcoded navigation matrices with a dynamic hydration hook `useTenantEntitlements()`:

```typescript
// src/features/portals/hooks/use-tenant-entitlements.ts
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api-client';

export interface EntitledModule {
  key: string;
  name: string;
  routePrefix: string;
  icon: string;
  isEnabled: boolean;
  isEntitled: boolean;
}

export function useTenantEntitlements() {
  const { data: modules = [], isLoading } = useQuery<EntitledModule[]>({
    queryKey: ['tenant-entitlements'],
    queryFn: async () => {
      const response = await api.get('/api/tenants/me/entitlements');
      return response.data;
    },
    staleTime: 5 * 60 * 1000, // 5 minutes cache
  });

  const isModuleActive = (moduleKey: string) => {
    return modules.some((m) => m.key === moduleKey && m.isEnabled && m.isEntitled);
  };

  return { modules, isModuleActive, isLoading };
}
```

### 6.1 Integration with Portal & Navigation Bar
- In `src/features/portals/hooks/use-portals.ts`, the portals list is filtered by `isModuleActive(portal.moduleKey)`.
- If a tenant has not enabled `finance`, the "Billing / Financial Portal" is completely omitted from the portal switcher.
- If a user attempts to manually navigate to `/billing`, a React Router protection wrapper redirects them to `/dashboard` with an informative banner.
