# D-ARROW — PLATFORM CONTROL PLANE ARCHITECTURE

**Specification Version:** 1.0  
**Target Persona:** Platform Owner & Platform Administrators  
**Owning Boundary:** Platform Control Plane (`/api/v1/platform/*`)  

---

## 1. System Vision & Purpose

The **Platform Control Plane** is the centralized management backbone of the D-Arrow SaaS ecosystem. It provides the Platform Owner with comprehensive visibility and operational governance over the entire platform, all customer tenants, subscription tiers, global module definitions, entitlement rules, resource consumption, and system health.

Crucially, the Platform Control Plane is **strictly segregated** from normal tenant business operations:
- A Company Administrator has zero visibility or authority over other tenants or platform configurations.
- Platform Administrators operate through dedicated, audited platform endpoints governed by `PlatformAdminGuard`.

---

## 2. Logical Architecture & Boundaries

```
┌────────────────────────────────────────────────────────────────────────┐
│                        PLATFORM CONTROL PLANE                          │
│                                                                        │
│  ┌───────────────────────┐  ┌───────────────────────────────────────┐  │
│  │   Tenant Management   │  │   Subscription & Plan Engine          │  │
│  │   - Company Lifecycle │  │   - Plan Builder & Pricing            │  │
│  │   - Provisioning Flow │  │   - Company Subscriptions             │  │
│  │   - Suspension/Resume │  │   - Custom Entitlement Overrides      │  │
│  └───────────────────────┘  └───────────────────────────────────────┘  │
│  ┌───────────────────────┐  ┌───────────────────────────────────────┐  │
│  │   Module Catalog      │  │   Platform Operations & Governance    │  │
│  │   - Module Publishing │  │   - Platform Admin RBAC & Audit       │  │
│  │   - Version Management│  │   - Tenant Storage & Resource Limits  │  │
│  │   - Company Grants    │  │   - Health Monitoring & Diagnostics   │  │
│  └───────────────────────┘  └───────────────────────────────────────┘  │
└────────────────────────────────────┬───────────────────────────────────┘
                                     │ Governs Entitlements & Policies
                                     ▼
┌────────────────────────────────────────────────────────────────────────┐
│                    TENANT BUSINESS RUNTIME (D-ARROW)                   │
│                                                                        │
│  ┌───────────────┐  ┌───────────────┐  ┌───────────────┐               │
│  │   Company A   │  │   Company B   │  │   Company C   │  ...          │
│  │   (RealEstate)│  │   (Agency)    │  │   (Trading)   │               │
│  └───────────────┘  └───────────────┘  └───────────────┘               │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Platform Administration Capabilities

### 3.1 Tenant Management
- **Provisioning:** One-click transactional company creation with slug validation, country, timezone, default currency, initial subscription plan, enabled modules, and administrator invite.
- **Lifecycle Operations:**
  - `ACTIVATE`: Normal operational state.
  - `SUSPEND`: Freezes tenant access (users receive `403 Tenant Suspended`), preserving all data.
  - `REACTIVATE`: Restores normal operations immediately.
  - `ARCHIVE`: Soft-deletes tenant data and revokes active sessions.

### 3.2 Subscription & Plan Management
- **Plan Definition:** Create and manage commercial subscription tiers (`Starter`, `Professional`, `Enterprise`, `Custom`).
- **Feature & Resource Limits:** Configure maximum active users, branches, storage gigabytes, and API request quotas per plan.
- **Tenant Assignment:** Assign or migrate companies between plans, manage billing intervals (monthly/annual), and extend trial periods.
- **Custom Overrides:** Authorize specific add-on modules or higher quotas for a single tenant without altering the base plan.

### 3.3 Module Catalog & Entitlements
- **Global Module Catalog:** Maintain the registry of standard and vertical business modules.
- **Version Governance:** Review and publish new semver releases of module schemas.
- **Independent Company Module Activation:** Selectively enable or disable any catalog module for any specific company.
- **Dependency Guard:** Enforces prerequisites (e.g. enabling `Contracts` automatically verifies `CRM` is enabled).

### 3.4 Platform Security & Operations
- **Platform Administrator RBAC:** Manage platform administrative staff with role-based restrictions.
- **Comprehensive Audit Trail:** Every privileged platform action (suspending a tenant, modifying subscriptions, toggling modules) is permanently logged to `PlatformAuditLog` with IP, timestamp, user ID, and before/after payloads.
- **Resource Monitoring:** Real-time visibility into database storage, disk usage per tenant, and active user counts.

---

## 4. Platform API Contract (`/api/v1/platform/*`)

| Endpoint | Method | Permission Required | Description |
|---|:---:|---|---|
| `/api/v1/platform/overview` | `GET` | `platform.overview.view` | Aggregated metrics: total tenants, users, MRR, storage, system health. |
| `/api/v1/platform/tenants` | `GET` | `platform.tenants.list` | Filterable, paginated list of all companies with subscription status. |
| `/api/v1/platform/tenants` | `POST` | `platform.tenants.create` | Transactional tenant provisioning. |
| `/api/v1/platform/tenants/:id` | `GET` | `platform.tenants.view` | Detailed tenant profile, active modules, limits, and audit history. |
| `/api/v1/platform/tenants/:id/status` | `PATCH` | `platform.tenants.manage` | Suspend, reactivate, or archive a company. |
| `/api/v1/platform/tenants/:id/modules` | `GET` | `platform.modules.view` | View enabled and available modules for a tenant. |
| `/api/v1/platform/tenants/:id/modules/:key`| `PUT` | `platform.modules.manage` | Enable or disable a module for a company (with dependency validation). |
| `/api/v1/platform/plans` | `GET` | `platform.plans.list` | List all subscription plans and limits. |
| `/api/v1/platform/plans` | `POST` | `platform.plans.create` | Create a new subscription plan. |
| `/api/v1/platform/tenants/:id/subscription`| `PUT` | `platform.subscriptions.manage`| Assign plan, change status, or set custom overrides. |
| `/api/v1/platform/catalog` | `GET` | `platform.catalog.view` | Global module registry and published versions. |
| `/api/v1/platform/catalog` | `POST` | `platform.catalog.manage` | Register or publish a new module version. |
| `/api/v1/platform/audit-logs` | `GET` | `platform.audit.view` | Searchable platform-wide audit log trail. |

---

## 5. Security & Authorization Guard (`PlatformAdminGuard`)

```ts
@Injectable()
export class PlatformAdminGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user || !user.id) {
      throw new UnauthorizedException("Authentication required");
    }

    // Verify platform administrator flag directly against the database
    const dbUser = await this.prisma.user.findUnique({
      where: { id: user.id, deletedAt: null },
      select: { isPlatformAdmin: true },
    });

    if (!dbUser || !dbUser.isPlatformAdmin) {
      throw new ForbiddenException("Platform Owner or Administrator privileges required");
    }

    return true;
  }
}
```

---

## 6. Frontend UI Layout (`PlatformAdminLayout`)

The Platform Administration UI operates under `/admin/*` and is strictly accessible to users with `isPlatformAdmin === true`:
1. **Platform Dashboard (`/admin/dashboard`):** High-level KPI cards (Total Companies, Active Subscriptions, Total Users, Storage Consumption).
2. **Tenants Management (`/admin/tenants`):** Search, filter by country/activity, view detailed tenant drawer.
3. **Tenant Provisioning Wizard (`/admin/tenants/new`):** Multi-step wizard to create company, assign plan, and select enabled modules.
4. **Subscription Plans (`/admin/plans`):** Pricing, module entitlements, and limit matrices.
5. **Global Module Catalog (`/admin/modules`):** Module versions, dependency graph visualization, and vertical templates.
6. **Platform Audit Logs (`/admin/audit`):** Immutable log of all administrative actions.
