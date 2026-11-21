# D-ARROW IMPLEMENTATION ROADMAP
## Phased Execution Strategy, Dependency Sequence, Risk Analysis & Acceptance Milestones

---

# 1. Executive Summary & Strategy

The complete evolution of D-Arrow into an enterprise-grade multi-tenant SaaS platform requires a disciplined, four-phase execution strategy. 

Rather than a risky "big bang" rewrite, each phase delivers demonstrable production value while preserving complete system stability and backward compatibility.

```
+==================================================================================================+
|                                  D-ARROW IMPLEMENTATION PHASES                                   |
+==================================================================================================+
|                                                                                                  |
|   PHASE 1: PLATFORM FOUNDATION & SAAS CONTROL PLANE                                              |
|   - Multi-tenant isolation engine (AsyncLocalStorage + Prisma Extensions)                        |
|   - Subscription plans, quotas, and state machine                                                |
|   - 4-Tier module entitlement engine & dynamic launcher                                         |
|   - Platform Admin Control Plane & RBAC firewall                                                 |
|                                                                                                  |
|   PHASE 2: BUSINESS MIGRATION CLOSURE (ZERO FIREBASE BUSINESS LOGIC)                            |
|   - WP-09: Department Tasks & Project Workflows (Closes CRM Contract-to-Tasks loop)              |
|   - WP-05: HR Core (Employees, Departments, Branches frontend cutover)                          |
|   - WP-06: HR Attendance & Leaves (Cutover & biometric sync)                                     |
|   - WP-07: Financial Invoicing & ZATCA Phase 2 compliance engine                                |
|   - WP-08: General Ledger, Vouchers & Double-Entry Accounting                                    |
|                                                                                                  |
|   PHASE 3: ENTERPRISE CUSTOM MODULES ENGINE                                                      |
|   - PostgreSQL EAV/JSONB Hybrid Engine (`ModuleDefinition`, `CustomRecord`)                      |
|   - Dynamic schema designer, validation engine, and relationship graph                           |
|   - Automated Prisma/JSONB index optimizer and dynamic RESTful API endpoints                     |
|                                                                                                  |
|   PHASE 4: PRODUCTION HARDENING, RECONCILIATION & FIREBASE SUNSET                                |
|   - Production Firestore-to-PostgreSQL data migration & checksum reconciliation                  |
|   - High-concurrency load testing & pgBouncer tuning                                             |
|   - Final Firebase SDK uninstallation & security sign-off                                        |
|                                                                                                  |
+==================================================================================================+
```

---

# 2. Detailed Phase Breakdown & Milestones

### Phase 1: Platform Foundation & SaaS Control Plane (Weeks 1 - 2)
- **Goal**: Establish the multi-tenant scaffolding, SaaS billing engine, and entitlement framework before migrating remaining business domains.
- **Key Deliverables**:
  1. Prisma schema migration: Add `SubscriptionPlan`, `PlanEntitlement`, `Subscription`, `CompanyModule`, `ModuleAuditLog`, `PlatformAuditLog`.
  2. Implement `TenantContextService` with Node.js `AsyncLocalStorage` and `TenantPrismaExtension` for automated query partitioning.
  3. Implement `ModuleActivationService` and `ModuleEntitlementGuard` to enforce the 4-Tier Entitlement pipeline.
  4. Implement `PlatformAdminGuard` and platform control plane endpoints (`/api/platform/tenants`, `/api/platform/plans`, `/api/platform/subscriptions`).
  5. Frontend integration: Mount dynamic launcher and entitlement hook `useTenantEntitlements()`.

---

### Phase 2: Business Migration Closure (Weeks 3 - 6)
- **Goal**: Transition all remaining business modules from Firestore to NestJS + PostgreSQL.
- **Execution Order**:
  1. **WP-09 (Department Tasks)**:
     - Implement `DepartmentTask` model and `TasksController` / `TasksService`.
     - Update CRM `convertContractToTasks` service to write directly to PostgreSQL instead of Firestore.
  2. **WP-05 & WP-06 (HR & People)**:
     - Cut over `src/features/people/api/` from Firebase SDK to NestJS endpoints (`/api/employees`, `/api/attendance`, `/api/leaves`).
     - Remove Firebase imports from HR components.
  3. **WP-07 & WP-08 (Finance, Invoicing & Ledger)**:
     - Expand `Invoice` with line items, tax breakdowns, and ZATCA Phase 2 QR generation.
     - Implement double-entry `JournalEntry` and `ChartOfAccounts` backend services.
     - Cut over `src/features/billing/api/` to NestJS.
  4. **WP-10 (Global Notifications & Audit Logs)**:
     - Migrate universal notification websocket and audit logging to PostgreSQL.

---

### Phase 3: Enterprise Custom Modules Engine (Weeks 7 - 9)
- **Goal**: Deliver a powerful, code-free custom entities engine matching enterprise ERP standards.
- **Key Deliverables**:
  1. Implement `ModuleDefinition`, `CustomField`, and `CustomRecord` Prisma models.
  2. Implement dynamic validation engine supporting 12 field types, regex, uniqueness, and cross-field formulas.
  3. Implement dynamic CRUD controller (`/api/custom-modules/:moduleKey/records`).
  4. Build UI Schema Designer in frontend with live form preview and table configurator.
  5. Migrate existing Firestore custom module definitions and records to PostgreSQL.

---

### Phase 4: Production Hardening, Reconciliation & Sunset (Weeks 10 - 11)
- **Goal**: Full data reconciliation, performance stress testing, and complete removal of Firebase dependencies.
- **Key Deliverables**:
  1. Run automated reconciliation scripts verifying 100% record counts, relations, and checksums between Firestore and PostgreSQL.
  2. Stress test PostgreSQL under 1,000 req/sec with pgBouncer connection pooling.
  3. Complete removal of `firebase` npm packages and environment variables from production builds.
  4. Final executive sign-off and production release tag (`v3.0.0-production`).

---

# 3. Risk Analysis & Mitigation Matrix

| Risk Event | Severity | Probability | Impact | Mitigation Strategy |
| :--- | :---: | :---: | :--- | :--- |
| **Cross-Tenant Data Leakage** | Critical | Very Low | Severe legal & compliance penalty | Enforced via 3 concentric rings: `AsyncLocalStorage`, NestJS Guards, and automated Prisma Tenancy Extensions. Verified by automated IDOR test suites. |
| **Contract-to-Task Conversion Failure** | High | Low | Disrupted sales-to-delivery operations | Immediate implementation of WP-09 (Department Tasks) in NestJS prior to other modules, closing the CRM boundary gap. |
| **ZATCA Non-Compliance on Invoices** | High | Low | Regulatory fines from ZATCA | Dedicated Phase 2 module with cryptographic SHA-256 hash chaining, TLV Base64 QR code generation, and standard 15% VAT calculation. |
| **Custom Module Query Latency** | Medium | Medium | Slow page loads for high-volume custom records | Hybrid PostgreSQL JSONB indexing (`gin_trgm_ops`, B-Tree on extracted jsonb keys) and mandatory pagination limits (max 100 rows). |
| **Breaking Existing CRM Workflows** | High | Very Low | Sales team operational stoppage | CRM is already 100% migrated and verified with 92 backend tests, 37 API tests, and 38 IDOR tests. Full regression test suite run on every commit. |

---

# 4. Immediate Recommended Next Step

### Recommended Work Package: WP-09 (Department Tasks Migration) followed by Phase 1 Scaffolding
**Rationale**:
1. In the previous CRM acceptance audit, the only remaining workflow boundary finding was that **Contract-to-Task conversion** still writes to Firestore `companies/{companyId}/tasks`.
2. By implementing **WP-09 (Department Tasks in NestJS + PostgreSQL)** immediately, we completely close the CRM operational boundary.
3. Once the CRM-to-Operations loop is 100% in PostgreSQL, we immediately introduce the **Phase 1 Platform Control Plane & Subscription Engine** Prisma models, creating the multi-tenant SaaS foundation for the remaining HR, Finance, and Custom Modules.

### Required Authorization
Before creating new tables, running database migrations, or modifying frontend/backend source code, we request explicit user authorization to proceed with:
- **Option A**: Proceed with **WP-09 (Department Tasks)** to close the CRM boundary completely.
- **Option B**: Proceed with **Phase 1 (Platform Control Plane, Subscriptions & Entitlements Schema)** first.
- **Option C**: Proceed with both in a unified architectural wave.
