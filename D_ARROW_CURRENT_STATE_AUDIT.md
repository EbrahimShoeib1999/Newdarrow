# D-ARROW — CURRENT STATE TECHNICAL & ARCHITECTURAL AUDIT

**Audit Date:** November 19, 2026  
**Auditor:** Principal Software & Migration Architect  
**Repository Working Tree:** `E:\real projects\DArrow\NewDArrow\d-arrow-business`  
**Git Branch / Commit:** `main` @ `15f937e5e0b0b183cbba78799268c549b86de545`  
**Database:** PostgreSQL 16 (`localhost:5432/darrow_dev`)  
**Backend:** NestJS 12.4.2 + Prisma 6.19.3 (`http://localhost:3005/api/v1`)  
**Frontend:** React 18.3.1 + Vite 7.3.6 + HeroUI + TailwindCSS (`http://localhost:5173`)  

---

## 1. Executive Summary

This comprehensive, read-only technical audit establishes the verified baseline of the D-Arrow application across its frontend, backend, database, security, and migration architecture. It distinguishes verified facts, active production implementations, legacy Firebase dependencies, and missing capabilities required to achieve the four core objectives of the Master Directive:
1. Complete Firebase-to-NestJS migration.
2. Platform Control Plane for the Platform Owner.
3. Independent Company Module Configuration.
4. Production-grade Custom Modules Engine.

---

## 2. Infrastructure & Workspace Baseline

| Component | Path / Configuration | Verified Status |
|---|---|---|
| **Project Root** | `E:\real projects\DArrow\NewDArrow\d-arrow-business` | Active Git repository tracking `origin/main` (`https://github.com/EbrahimShoeib1999/Newdarrow.git`). Clean tree. |
| **Reference Project** | `E:\real projects\DArrow\NewDArrow\CustomModules~` | Full standalone Next.js + Prisma (SQLite) reference project for modular activities, templates, and dynamic definitions. |
| **Backend Monolith** | `d-arrow-business/backend` | Modular NestJS monolith with its own `package.json`, `tsconfig.json`, and Jest runner. |
| **Prisma ORM** | `d-arrow-business/backend/prisma/schema.prisma` | 804 lines of schema definitions. Validated with `npx prisma validate` and `npx prisma migrate diff` (0 drift). |
| **PostgreSQL Database** | `postgresql://darrow:***@localhost:5432/darrow_dev` | Contains 28 relational tables, 106 companies, 103 users, 99 memberships, and all migrated CRM records. |
| **Legacy Firebase** | `d-arrow-business/firebase.json` | Local emulators (Auth: 9099, Firestore: 8080, Storage: 9199). 73 KB `firestore.rules` and 7.7 KB `storage.rules`. No Cloud Functions. |

---

## 3. Approved Roadmap & Work Package Execution Status

The application roadmap is structured into 8 stages. Stages 1 through 4.3 are completed and verified:
- **Phase 1 → Phase 4.3 (COMPLETED):** Platform foundation, architecture, company isolation, and Core Platform preparation.
- **Stage 5 (Core Migration — IN PROGRESS):** Detailed status below.
- **Stage 6 (Complete Firebase Decoupling — PENDING):** Excising remaining Firestore/Storage dependencies.
- **Stage 7 (Custom Modules Engine — DESIGNED, PENDING IMPLEMENTATION):** Extensible business module runtime.
- **Stage 8 (Business Verticals & Production — PENDING):** Multi-vertical delivery (Real Estate, Contracting, Retail, Restaurant, Healthcare).

### Stage 5 Work Package Status Breakdown

| Work Package | Domain Scope | Backend (NestJS / Prisma) | Frontend API Integration | Database State | Status |
|---|---|---|---|---|:---:|
| **WP-01** | Customers / Contacts | Implemented (`CustomersController`, `CustomersService`) | Fully migrated via `apiClient` (`/crm/customers`) | 42 records in `Customer` table | **ACCEPTED** ✅ |
| **WP-02** | Leads & Lead Conversion | Implemented (`LeadsController`, `LeadsService`, `LeadConversionService`) | Fully migrated via `apiClient` (`/crm/leads`) | 35 records in `Lead` table | **ACCEPTED** ✅ |
| **WP-03** | Deals & Deal-to-Contact | Implemented (`DealsController`, `DealsService`) | Fully migrated via `apiClient` (`/crm/deals`), contactId linked | 14 records in `Deal` table | **ACCEPTED** ✅ |
| **WP-04** | Activities & Notifications | Implemented for CRM (`CrmActivity`, `CrmNotification`) | Fully migrated for CRM. Global notifications still on Firestore | 48 activities, 13 notifications in PostgreSQL | **ACCEPTED (CRM Domain)** ✅ |
| **WP-05** | Attendance & Shifts | Partially implemented in backend (`backend/src/hr/attendance.*`) | **NOT STARTED (Frontend reads/writes Firestore)** | 0 attendance rows in PostgreSQL | **NOT STARTED** ⏳ |
| **WP-06** | Leave Management | Partially implemented in backend (`backend/src/hr/leave-requests.*`) | **NOT STARTED (Frontend reads/writes Firestore)** | 0 leave rows in PostgreSQL | **NOT STARTED** ⏳ |
| **WP-07** | Invoices | Partially implemented in backend (`backend/src/finance/invoices.*`) | **NOT STARTED (Frontend reads/writes Firestore)** | 0 invoices in PostgreSQL | **NOT STARTED** ⏳ |
| **WP-08** | Accounting & Vouchers | Not implemented in backend (no models for Journals, Vouchers, Ledger) | **NOT STARTED (Frontend reads/writes Firestore)** | No accounting models in PostgreSQL | **NOT STARTED** ⏳ |
| **WP-09** | Tasks & Comments | Department/Project tasks not implemented in backend | **NOT STARTED (Frontend reads/writes Firestore)** | Only `CrmTask` exists in PostgreSQL | **NOT STARTED** ⏳ |
| **WP-10** | Global Notifications & Audit | Backend AuditLog exists, but no global notifications service | **NOT STARTED (Frontend reads/writes Firestore)** | Global audit logs still write to Firestore | **NOT STARTED** ⏳ |

---

## 4. Architectural Analysis of the Frontend (Vite + React)

1. **Routing and Layout:**
   - Single-Page Application driven by React Router DOM 6.27.
   - Root router in `src/app/router.tsx` dynamically mounts portal routes:
     - `/tasks/*`
     - `/crm/*`
     - `/people/*`
     - `/billing/*`
     - `/chat/*`
     - `/projects/*`
     - `/modules/*` (Custom Modules)
     - `/admin/*` (Platform Admin Dashboard)
2. **Current Launcher & Portal Switcher:**
   - Defined in `src/components/layout/portal-switcher.tsx` and `src/features/portals/components/PortalPickerDrawer.tsx`.
   - Accessible portals are computed in `src/features/portals/hooks/use-portals.ts`:
     ```ts
     return getAccessiblePortals(user?.role, user?.portalAccess).filter((portal) =>
       portalAllowedForActivity(portal, config)
     );
     ```
   - **Architectural Gap:** Portal visibility is determined statically from `user.role` + `user.portalAccess` + `company.primaryActivity`. It does **not** query dynamic server-side company module entitlements.
3. **Data Access Layers:**
   - Dual-seam architecture:
     - **NestJS Path:** Utilizes `src/lib/api-client.ts` with Axios, pointing to `/api/v1` (with Vite dev proxy to `localhost:3005`). Used by CRM (`/crm/*`) and Companies (`/companies/*`).
     - **Firebase Path:** Utilizes direct Firebase SDK (`firebase/firestore`, `firebase/auth`, `firebase/storage`) across 20+ feature directories.

---

## 5. Architectural Analysis of the Backend (NestJS Monolith)

1. **Active Modules in `AppModule`:**
   - `EnvModule`: Centralized environment validation using Zod.
   - `HealthModule`: Liveness and readiness endpoints.
   - `AuthModule`: Local JWT authentication, password hashing (bcryptjs), refresh token rotation, Firebase token bridge.
   - `CompaniesModule`: Company lifecycle, CRUD, settings.
   - `BranchesModule`: Multi-branch organization support.
   - `HrModule`: Employee profiles, attendance, leave requests.
   - `CrmModule`: Comprehensive CRM engine (12 controllers, 11 services, 100% PostgreSQL).
   - `FinanceModule`: Invoice CRUD and line items.
2. **Security & Request Pipeline:**
   - `JwtAuthGuard`: Validates Bearer JWT.
   - `TenantGuard` / `@CurrentCompany()`: Derives company context strictly from the authenticated user's active membership.
   - `PermissionsGuard` / `@RequirePermission()`: Validates role and user permissions against the 70 permission atoms in `manifest.ts`.
3. **Missing Backend Architecture Domains:**
   - `PlatformAdminModule`: No dedicated backend module for platform-level management (companies, subscriptions, module catalog, platform settings).
   - `SubscriptionsModule`: No backend module for subscription plans, company subscriptions, or billing cycles.
   - `ModuleCatalogModule` & `CompanyModulesModule`: No backend module managing global modules, company entitlements, and activation checks.
   - `CustomModulesRuntimeModule`: No backend module serving dynamic entity definitions, dynamic schemas, and custom records.

---

## 6. Multi-Tenant Architecture & Business Invariants

1. **The "One Account = One Company" Rule:**
   - Business Rule: Each user account belongs to exactly one company. No multi-company membership and no company switching for the same account.
   - Enforced in `schema.prisma`:
     ```prisma
     model CompanyMembership {
       id        String   @id @default(cuid())
       userId    String   @unique
       companyId String
       ...
     }
     ```
   - Physical PostgreSQL unique index: `CREATE UNIQUE INDEX "CompanyMembership_userId_key" ON public."CompanyMembership" USING btree ("userId")`.
   - Verified: 0 users have multiple memberships in the database.
2. **Platform Owner vs Tenant Separation:**
   - In `User` model: `isPlatformAdmin Boolean @default(false)`.
   - In `RoleSlug` enum: `PLATFORM_ADMIN`.
   - Gap: Currently, Platform Admin privileges in the frontend rely on `user.role === 'platform_admin'`. There is no dedicated Platform Control Plane API boundary separating platform commands from tenant business routes.

---

## 7. Audit Findings & Risk Register

| ID | Domain | Severity | Finding | Architectural Remedy |
|---|---|:---:|---|---|
| **F-01** | Database Migration Ledger | Low | `_prisma_migrations` table does not exist because database was synced via `prisma db push`. `prisma migrate status` exits 1. | Keep database baseline documented; use `prisma db push` or create a clean baseline migration for production release. |
| **F-02** | HR Frontend-Backend Seam | High | Backend has attendance and leave endpoints, but frontend `src/features/people/api/` still calls Firestore directly. | Execute WP-05 and WP-06: rewire frontend to NestJS APIs and reconcile data. |
| **F-03** | Finance Frontend-Backend Seam | High | Backend has invoice endpoints, but frontend `src/features/billing/api/` still calls Firestore directly. | Execute WP-07 and WP-08: rewire frontend to NestJS APIs. |
| **F-04** | Module Launcher Entitlements | High | Portal launcher is hardcoded to roles and primary activity without server-side entitlement validation. | Implement `ModuleEntitlementEngine` and dynamic `/api/v1/companies/:id/modules` launcher hydration. |
| **F-05** | Custom Modules Runtime | High | Custom modules currently persist in Firestore (`companies/{companyId}/module_definitions` and `mod_<act>_rec_<key>`). | Build `CustomModulesRuntimeModule` in NestJS + PostgreSQL adhering to the verified engine contract. |
| **F-06** | Subscription Modeling | Medium | Subscriptions are currently represented as unvalidated fields without plan objects, pricing, or lifecycle states. | Implement `SubscriptionEngine` with plans, company subscriptions, and entitlement guards. |

---

## 8. Conclusion

D-Arrow possesses a solid architectural foundation. The core platform, RBAC, tenant isolation, and CRM domain are completely migrated and accepted as production-ready. The path forward requires sequencing the remaining Stage 5 migrations (WP-05 through WP-10) in lockstep with the Platform Control Plane, Subscription Engine, Independent Company Module Configuration, and Custom Modules Engine without breaking the existing monolithic frontend.
