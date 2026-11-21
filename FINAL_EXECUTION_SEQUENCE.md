# FINAL EXECUTION SEQUENCE & IMPLEMENTATION ROADMAP
## Dependency-Driven Work Package Sequence, Sprint Boundaries & Milestone Gates

---

# 1. Executive Summary & Sequence Evaluation

The prompt establishes an 11-step sequence bridging the Firebase migration with the unified SaaS architecture. 

A rigorous architectural dependency analysis confirms that **this proposed sequence is technically optimal and must be adopted as the master execution plan**.

```
+==================================================================================================+
|                                MASTER EXECUTION SEQUENCE GATES                                   |
+==================================================================================================+
|                                                                                                  |
|   GATE 0: WP-04 Final Acceptance & Storage Fix Verification                                      |
|   Status: [COMPLETED & ACCEPTED] (Commit 15f937e, 92 BE tests, 37 API tests, 38 IDOR tests)       |
|                                                                                                  |
|                                         |                                                        |
|                                         v                                                        |
|   SPRINT 1: Immediate CRM Operational Closure                                                    |
|   >> WP-09: Department Tasks Migration & Contract-to-Tasks Conversion Integration                |
|   - Eliminates the only remaining Firebase dependency in operational delivery                    |
|   - Replaces Firestore 'companies/{id}/tasks' with NestJS + PostgreSQL TasksModule               |
|                                                                                                  |
|                                         |                                                        |
|                                         v                                                        |
|   SPRINT 2: Minimum Safe SaaS Foundation                                                         |
|   >> Tenant Management, Subscription Representation & Module Entitlement Engine                  |
|   - Non-destructive onboarding for existing 106 companies (Grandfathered Plan)                   |
|   - 5-Tier Entitlement pipeline & Dynamic UI Launcher hydration                                  |
|   - Platform Admin Control Plane endpoints & RBAC firewall                                       |
|                                                                                                  |
|                                         |                                                        |
|                                         v                                                        |
|   SPRINT 3: Human Resources Complete Migration                                                   |
|   >> WP-05 (Attendance & Shifts) & WP-06 (Leave Management & Approvals)                           |
|   - Decouple frontend 'src/features/people/' from Firestore SDK                                  |
|   - Full PostgreSQL cutover for employee profiles, biometric logs, and balances                   |
|                                                                                                  |
|                                         |                                                        |
|                                         v                                                        |
|   SPRINT 4: Financial & Accounting Foundation                                                     |
|   >> WP-07 (Invoices & ZATCA Phase 2) & WP-08 (General Ledger & Double-Entry Accounting)          |
|   - Expand Invoicing with VAT 15%, QR code TLV Base64, and line items                            |
|   - Double-entry balance sheet, journal entries, and financial vouchers                          |
|   - Decouple frontend 'src/features/billing/' from Firestore                                     |
|                                                                                                  |
|                                         |                                                        |
|                                         v                                                        |
|   SPRINT 5: Enterprise Custom Modules Engine & Extensibility                                     |
|   >> Custom Modules Engine Implementation & Firebase Collection Migration                        |
|   - PostgreSQL EAV/JSONB Hybrid Engine ('ModuleDefinition', 'CustomRecord')                      |
|   - Dynamic UI Schema Designer & dynamic CRUD REST endpoints                                     |
|                                                                                                  |
|                                         |                                                        |
|                                         v                                                        |
|   SPRINT 6: Universal Platform Services & Complete Firebase Decoupling                           |
|   >> WP-10 (Global Notifications & Audit Logs) & Full Firebase SDK Removal                       |
|   - PostgreSQL-backed universal audit log & notification websockets                              |
|   - Uninstall 'firebase' npm package from production bundle                                      |
|                                                                                                  |
|                                         |                                                        |
|                                         v                                                        |
|   GATE FINAL: Production Hardening, Reconciliation & Sign-off                                    |
|   - Checksum-verified data reconciliation between historical Firestore and PostgreSQL            |
|   - Stress testing under high concurrency with pgBouncer connection pooling                      |
|                                                                                                  |
+==================================================================================================+
```

---

# 2. Detailed Dependency Justifications

### Why WP-09 (Tasks) Precedes the SaaS Foundation:
1. **Closing the CRM Boundary**: The CRM module was accepted as Production Ready, but our boundary audit revealed that `ContractBuilderForm.tsx` still calls `TaskService.createTask()`, which writes to Firestore `companies/{companyId}/tasks`.
2. **Immediate Stability**: By implementing WP-09 first, the entire sales-to-delivery lifecycle (Lead -> Customer -> Deal -> Contract -> Department Tasks) becomes 100% PostgreSQL-native immediately.
3. **Tasks as a Core Module**: Once Tasks are in PostgreSQL, Tasks can be treated as a standard system module (`tasks`) when the SaaS Foundation is deployed in the very next sprint.

### Why SaaS Foundation Precedes HR (WP-05/WP-06) and Finance (WP-07/WP-08):
1. **Preventing Double Migrations**: If HR and Finance were migrated before the SaaS Foundation, they would be built without module entitlement guards or subscription quota limits, requiring a second refactoring pass once the subscription engine landed.
2. **Plug-and-Play Architecture**: With the SaaS Foundation established in Sprint 2, when HR and Finance are cut over in Sprints 3 and 4, they immediately inherit `@RequireModule('hr_core')` and `@RequireModule('finance')` protections from day one.

---

# 3. Sprint Breakdown & Acceptance Gates

| Sprint | Scope / Work Package | Target Deliverables | Acceptance Gate Criteria |
| :--- | :--- | :--- | :--- |
| **Sprint 1** | **WP-09: Department Tasks & Contract Conversion** | - `DepartmentTask`, `TaskComment` models in Prisma.<br>- NestJS `TasksModule` (CRUD, filtering, comments, subtasks).<br>- Update `TaskService` in frontend to call NestJS.<br>- Contract-to-task conversion in PostgreSQL. | 1. 0 Firestore calls during contract conversion.<br>2. Tasks board loads from PostgreSQL.<br>3. Unit & integration tests passing (100%). |
| **Sprint 2** | **SaaS Foundation & Entitlement Engine** | - Baseline Prisma migration resolve.<br>- `SubscriptionPlan`, `Subscription`, `CompanyModule`.<br>- Non-destructive onboarding for existing 106 companies.<br>- 5-Tier Entitlement Guard & Dynamic UI Launcher.<br>- Platform Control Plane endpoints. | 1. Existing 106 companies onboarded without disruption.<br>2. Dynamic launcher hides unentitled modules.<br>3. IDOR and tenant isolation verified. |
| **Sprint 3** | **WP-05 & WP-06: Human Resources Migration** | - Prisma models for Departments, Shifts, Leave Balances.<br>- NestJS endpoints for `/api/employees`, `/api/attendance`, `/api/leaves`.<br>- Decouple `src/features/people/` from Firestore. | 1. Employee directory and attendance load from PostgreSQL.<br>2. Zero Firestore imports in `src/features/people/`.<br>3. Full test coverage. |
| **Sprint 4** | **WP-07 & WP-08: Invoicing & Accounting** | - Prisma models for `InvoiceItem`, `ZatcaMetadata`, `JournalEntry`, `ChartOfAccounts`.<br>- ZATCA Phase 2 QR code generation.<br>- Decouple `src/features/billing/` from Firestore. | 1. Invoices generate compliant QR codes.<br>2. Double-entry ledger enforces balanced debits=credits.<br>3. Zero Firestore imports in `billing/`. |
| **Sprint 5** | **Custom Modules Engine & Data Migration** | - Hybrid EAV/JSONB models (`ModuleDefinition`, `CustomRecord`).<br>- Dynamic validation engine (12 field types).<br>- Dynamic REST API (`/api/custom-modules/:key/records`).<br>- Migration of existing Firestore custom collections. | 1. Custom modules create/read records in PostgreSQL.<br>2. Dynamic validation catches invalid payloads.<br>3. Zero arbitrary code execution risk. |
| **Sprint 6** | **WP-10 & Complete Firebase Decoupling** | - Universal PostgreSQL notification and audit logging.<br>- Remove Firebase SDK from `package.json`.<br>- Production hardening & load tests. | 1. 0 references to `firebase` in build output.<br>2. Complete audit trail in PostgreSQL.<br>3. 100% production sign-off. |
