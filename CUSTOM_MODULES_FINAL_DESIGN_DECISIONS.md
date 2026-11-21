# CUSTOM MODULES FINAL DESIGN DECISIONS
## Architectural Comparison, Security Boundaries & Relational vs. Dynamic Storage Trade-offs

---

# 1. Executive Summary & Design Paradigm

The D-Arrow Custom Modules Engine enables tenants and platform administrators to define, deploy, and operate domain-specific business entities (e.g., Fleet Assets, Real Estate Units, Maintenance Work Orders, Legal Cases) without writing backend code or running database schema migrations.

This document formalizes the final architectural decisions based on a comparative evaluation between:
1. The **`CustomModules~` Reference Implementation** (Next.js + Prisma standalone app)
2. The **Proposed Hybrid EAV/JSONB PostgreSQL Architecture** for D-Arrow

```
+==================================================================================================+
|                         CUSTOM MODULES ARCHITECTURAL COMPARISON                                  |
+================================+================================+================================+
| Feature Capability             | CustomModules~ Reference       | D-Arrow Hybrid EAV/JSONB       |
+================================+================================+================================+
| Data Storage Strategy          | Relational Schema Generation   | Hybrid PostgreSQL JSONB + EAV  |
| Schema Modification at Runtime | Requires 'prisma db push/migrate| Zero DDL / Pure Schema Metadata|
| Tenant Data Partitioning       | Multi-DB / Schema Isolation    | Row-level companyId Indexing   |
| Field Type System              | Basic Prisma Types (5 types)   | 12 Enterprise Field Types      |
| Dynamic Validation Engine      | Basic Zod / Client-only        | Server-side Declarative Rules  |
| Arbitrary Code Execution Risk  | HIGH (Dynamic code imports)    | ZERO (Declarative JSON schemas)|
| Query & Filter Performance     | Standard SQL B-Trees           | PostgreSQL GIN + JSONB indexes |
| Cross-Module Relationships     | Prisma Foreign Keys            | Virtual Relation Graph Engine  |
+================================+================================+================================+
```

---

# 2. Comprehensive Capability Validation Matrix

The proposed Hybrid EAV/JSONB architecture has been verified against all 15 enterprise extensibility requirements:

| # | Extensibility Requirement | Supported? | Implementation & Security Mechanism |
| :--- | :--- | :---: | :--- |
| **1** | **Custom Modules** | **YES** | Defined in `ModuleDefinition` with metadata, icon, category, and minimum plan. |
| **2** | **Custom Entities** | **YES** | Multi-entity per module support via `entityKey` in `ModuleDefinition.schema`. |
| **3** | **Custom Fields** | **YES** | 12 field types: `text`, `number`, `currency`, `date`, `select`, `multiselect`, `boolean`, `user_ref`, `record_ref`, `file`, `formula`, `rich_text`. |
| **4** | **Dynamic Forms** | **YES** | Layout metadata (tabs, sections, grids, column spans, conditional visibility rules). |
| **5** | **Relationships** | **YES** | Virtual foreign keys linking `CustomRecord` to standard models (`Customer`, `Employee`) or other custom entities. |
| **6** | **Validations** | **YES** | Declarative regex patterns, min/max numbers, mandatory flags, unique constraints scoped to tenant. |
| **7** | **Custom Permissions** | **YES** | Granular CRUD permissions per entity (`mod_<key>:view`, `mod_<key>:create`, `mod_<key>:edit`, `mod_<key>:delete`). |
| **8** | **Workflow State Machines** | **YES** | Defined stage transitions (Draft -> Review -> Approved -> Archived) with authorized transition roles. |
| **9** | **Notifications** | **YES** | Event triggers on stage changes or field updates dispatching through global notification engine. |
| **10** | **Reporting & Aggregations** | **YES** | PostgreSQL JSONB aggregation functions (`jsonb_array_elements`, `jsonb_extract_path`, `SUM`, `AVG`). |
| **11** | **Search & Filtering** | **YES** | Indexed full-text search via PostgreSQL GIN indexes on `CustomRecord.data`. |
| **12** | **Versioning** | **YES** | Semantic versioning (`1.0.0` -> `1.1.0`) with schema evolution migration pipelines. |
| **13** | **Safe Upgrades** | **YES** | Backward-compatible schema evolution: existing records retain deprecated fields without data loss. |
| **14** | **Tenant Isolation** | **YES** | Mandatory `companyId` non-nullable column with composite index `@@index([companyId, moduleKey])`. |
| **15** | **Module Dependencies** | **YES** | DAG dependency graph validation in `ModuleActivationService` preventing orphan states. |

---

# 3. Relational vs. Dynamic Storage Boundaries

A critical architectural failure in naive modular systems is attempting to store core accounting or high-volume transactional entities in dynamic JSONB fields. 

D-Arrow enforces a strict boundary between **Dedicated Relational Tables** and **Generic Custom Records**:

```
+--------------------------------------------------------------------------------------------------+
|                              STORAGE ARCHITECTURE PARTITIONING                                   |
+--------------------------------------------------------------------------------------------------+
|                                                                                                  |
|   DEDICATED RELATIONAL TABLES (Rigid Schema, High Concurrency, ACID & Compliance)                |
|   - CRM Customers, Leads, Deals, Contacts, Contracts (Strict sales pipelines, analytics)         |
|   - HR Employees, Attendance, Leave Balances (Biometric sync, payroll compliance)                |
|   - Financial Invoices, Items, Taxes, ZATCA QR (ZATCA Phase 2 statutory 6-year retention)       |
|   - General Ledger, Journal Entries, Chart of Accounts (Double-entry debits=credits balance)     |
|   - Department Tasks & Milestones (High-frequency status boards)                                 |
|                                                                                                  |
|   GENERIC CUSTOM RECORDS / HYBRID JSONB (Flexible Schema, Domain Extensibility)                  |
|   - Real Estate Units & Leases                                                                   |
|   - Fleet Vehicles, Maintenance Logs, Insurance Policies                                        |
|   - Legal Cases, Court Hearing Schedules, Legal Documents                                       |
|   - Custom Field Extensions on standard entities (e.g. custom client industry fields)            |
|                                                                                                  |
+--------------------------------------------------------------------------------------------------+
```

---

# 4. Security & Arbitrary Code Execution Prevention

### The Vulnerability in Naive Extensibility:
In some modular systems (and prototype reference scripts), custom modules allow uploading `.ts` or `.js` script bundles that execute server-side functions (e.g. custom webhooks, formula evaluators). This introduces **Remote Code Execution (RCE)** vulnerabilities, cross-tenant process hijacking, and server crashes.

### D-Arrow Security Guarantees:
1. **Pure Declarative JSON Schemas**:
   Custom module packages contain **zero executable JavaScript/TypeScript code**. Modules are packaged and uploaded strictly as declarative JSON manifests (`module.json`, `schema.json`, `views.json`).
2. **Deterministic Sandboxed Formulas**:
   Calculated fields (e.g. `total = unitPrice * quantity * (1 - discount)`) are evaluated exclusively by an AST-based expression parser with no access to Node.js `eval()`, `Function()`, `process`, or network sockets.
3. **Schema Sanitization & Schema Validation**:
   Uploaded module definitions are strictly validated against a hardcoded JSON Schema meta-validator prior to installation. Any attempt to inject dangerous keys (e.g. `__proto__`, `constructor`, `eval`) triggers immediate rejection.
4. **Tenant Isolation Enforcement**:
   Custom record CRUD controllers strictly validate `companyId` extracted from JWT context. No custom query can span across company partitions.
