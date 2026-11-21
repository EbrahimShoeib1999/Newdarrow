# PLATFORM ADMIN & TENANT RBAC MATRIX
## Two-Tier Security Boundary, Identity Claims & Comprehensive Role-Based Access Control

---

# 1. Executive Summary & Two-Tier Security Model

D-Arrow enforces a strict, cryptographically verified separation of duties between two distinct administrative planes:
1. **Platform Control Plane**: Governs cross-tenant operations, global SaaS configuration, subscription plans, tenant provisioning, and platform infrastructure. Accessible **only** to internal D-Arrow platform operators.
2. **Tenant Application Plane**: Governs day-to-day business operations (CRM, HR, Accounting, Tasks) strictly scoped to a single company. Accessible to customer employees and tenant administrators.

```
+==================================================================================================+
|                                    PLATFORM CONTROL PLANE                                        |
|  Roles: PLATFORM_SUPER_ADMIN, PLATFORM_SUPPORT, PLATFORM_FINANCE_ADMIN, PLATFORM_AUDITOR          |
|  Scope: Cross-Tenant Governance, SaaS Billing, Global Subscriptions, System Health, Provisioning   |
+==================================================================================================+
                                                ||
                           [ STRICT SECURITY FIREWALL / AIR-GAP ]
       * Zero ambient access for Platform Admins to tenant business records without audit.
       * Zero access for Tenant Users to Platform Control Plane routes under any circumstances.
                                                ||
+==================================================================================================+
|                                    TENANT APPLICATION PLANE                                      |
|  Roles: SUPER_ADMIN (Tenant Owner), ADMIN, MANAGER, GLOBAL_HR_MANAGER, EMPLOYEE, VIEWER          |
|  Scope: Single Company Data (Customer, Deal, Employee, Invoice, Task, Custom Record)            |
+==================================================================================================+
```

---

# 2. Role Definitions & Hierarchies

### 2.1 Platform Control Plane Roles
| Role | Identifier | Description |
| :--- | :--- | :--- |
| **Platform Super Admin** | `PLATFORM_SUPER_ADMIN` | Complete authority over the entire platform, plans, system settings, tenant lifecycle, and platform roles. |
| **Platform Support** | `PLATFORM_SUPPORT` | L2/L3 customer support. Can view tenant health, logs, and initiate time-bounded audited impersonation sessions. |
| **Platform Finance Admin**| `PLATFORM_FINANCE_ADMIN` | Manages subscription tiers, payment gateways, custom contracts, enterprise discounts, and platform revenue reports. |
| **Platform Auditor** | `PLATFORM_AUDITOR` | Read-only compliance access to platform audit logs, security events, and data protection registries. |

### 2.2 Tenant Application Plane Roles
| Role | Identifier | Description |
| :--- | :--- | :--- |
| **Tenant Super Admin** | `SUPER_ADMIN` | Company owner / Managing Director. Complete control over their single company, memberships, modules, and billing. |
| **Company Administrator**| `ADMIN` | General system administrator for the company. Can configure workflows, manage employees, and oversee all departments. |
| **Department Manager** | `MANAGER` | Manages departmental operations (Sales Manager, Operations Lead). Full access to branch/department records. |
| **Global HR Manager** | `GLOBAL_HR_MANAGER` | Oversees employee profiles, payroll, leave approvals, attendance records, and branch human resources. |
| **Standard Employee** | `EMPLOYEE` | Standard worker. Operates own CRM leads/deals, submits attendance/leaves, and completes assigned tasks. |
| **Read-Only Viewer** | `VIEWER` | Read-only stakeholder or external accountant. Can view dashboards and reports without edit capabilities. |

---

# 3. JWT Claims & Security Token Architecture

To prevent privilege escalation and ensure fast, stateless authorization, the JWT payload clearly delineates plane boundaries:

### 3.1 Platform Admin Token Claims
```json
{
  "sub": "usr_plt_001928",
  "email": "ebrahim@darrow.sa",
  "isPlatformAdmin": true,
  "platformRole": "PLATFORM_SUPER_ADMIN",
  "permissions": [
    "platform:tenants:*",
    "platform:plans:*",
    "platform:subscriptions:*",
    "platform:audit:read",
    "platform:impersonate"
  ],
  "iat": 1731940000,
  "exp": 1731954400
}
```

### 3.2 Tenant User Token Claims
```json
{
  "sub": "usr_tnt_882910",
  "email": "salman@alphaco.sa",
  "companyId": "cmp_alpha_101",
  "membershipId": "mem_00182",
  "isPlatformAdmin": false,
  "role": "SUPER_ADMIN",
  "branchId": "br_ruh_01",
  "permissions": [
    "crm:*",
    "hr:*",
    "finance:*",
    "tasks:*",
    "tenant:modules:manage",
    "tenant:users:manage"
  ],
  "iat": 1731940000,
  "exp": 1731976000
}
```

---

# 4. Cross-Plane Security Rules & Audited Impersonation

### 4.1 Strict Cross-Plane Firewall
1. **Tenant User Isolation**: If a request to `/api/platform/*` contains `isPlatformAdmin !== true`, the NestJS `PlatformAdminGuard` terminates the request immediately with HTTP 403 (`ACCESS_DENIED_PLATFORM_ONLY`).
2. **Platform Admin Data Privacy**: Platform administrators cannot directly query customer business records (deals, employees, bank transactions) in standard queries.

### 4.2 Time-Bounded Audited Impersonation Workflow
When a customer requests support assistance:
1. The company `SUPER_ADMIN` grants a **Support Authorization Code** from their dashboard (or explicit written consent).
2. A `PLATFORM_SUPPORT` or `PLATFORM_SUPER_ADMIN` requests an impersonation session specifying `companyId`, `reason`, and `ticketNumber`.
3. The platform issues a **Short-Lived Impersonation Token** (max validity: 60 minutes) containing:
   `{ "isImpersonated": true, "impersonatedBy": "usr_plt_001928", "companyId": "cmp_alpha_101" }`.
4. Every single action taken during the session is logged to `TenantImpersonationAuditLog` with before/after state diffs, IP address, and timestamp.
5. Impersonation sessions cannot alter financial bank account details, transfer ownership, or delete audit histories.

---

# 5. Comprehensive RBAC Permissions Matrix

### 5.1 Platform Control Plane Matrix
| Resource & Action | Platform Super Admin | Platform Support | Platform Finance Admin | Platform Auditor | Tenant Users (Any) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Create / Provision Tenant** | Full | No | No | No | Blocked |
| **Suspend / Reactivate Tenant**| Full | No | Blocked (Approval req) | No | Blocked |
| **Purge Tenant (Data Erasure)**| Full (2FA) | Blocked | Blocked | Blocked | Blocked |
| **Manage Subscription Plans** | Full | View Only | Full | View Only | Blocked |
| **Override Tenant Quotas** | Full | View Only | Full | View Only | Blocked |
| **View Cross-Tenant Metrics** | Full | Limited | Financials Only | Full (Read) | Blocked |
| **Initiate Support Impersonation**| Full (Audited)| Full (Ticket req)| Blocked | Blocked | Blocked |
| **Inspect Platform Audit Logs** | Full | No | No | Full (Read) | Blocked |

### 5.2 Tenant Application Plane Matrix
| Resource & Action | Super Admin (Owner) | Admin | Manager | Global HR Mgr | Employee | Viewer |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Company Settings & Branding** | Full | Manage | View | View | View | View |
| **Enable / Disable Modules** | Full | Blocked | Blocked | Blocked | Blocked | Blocked |
| **Manage Billing & Payment** | Full | Blocked | Blocked | Blocked | Blocked | Blocked |
| **Invite / Deactivate Users** | Full | Full | Branch Only | HR Staff Only | Blocked | Blocked |
| **CRM Leads & Deals (Create/Edit)**| Full | Full | Branch/Team | Blocked | Own Records | View Only |
| **CRM Delete Deal / Customer** | Full | Full | Blocked | Blocked | Blocked | Blocked |
| **Employee Profiles (Create/Edit)**| Full | Full | Blocked | Full | View Own | View Only |
| **Leave Approval & Attendance** | Full | Full | Team Approvals| Full | Submit Own | Blocked |
| **Financial Invoices (Create/Edit)**| Full | Full | Create (Scoped)| Blocked | Blocked | View Only |
| **Financial Ledger & Vouchers** | Full | Full | Blocked | Blocked | Blocked | View Only |
| **Department Tasks (Assign/Close)**| Full | Full | Full (Dept) | HR Tasks | Assigned Only | View Only |
| **Custom Module Record Creation** | Full | Full | Scoped | Scoped | Scoped | View Only |
| **Custom Module Schema Designer** | Full | Full | Blocked | Blocked | Blocked | Blocked |
