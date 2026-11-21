# CUSTOM MODULES REFERENCE ANALYSIS

**Analysis Date:** November 19, 2026  
**Auditor:** Principal Software Architect & Migration Lead  
**Reference Artifacts Inspected:**
1. `E:\real projects\DArrow\NewDArrow\CustomModules~` (Full standalone reference application: Next.js 15, Prisma ORM, TailwindCSS, Lucide).
2. `E:\real projects\DArrow\NewDArrow\d-arrow-business\docs\merger\11-custom-module-architecture.md` (Unified Custom Module Architecture).
3. `E:\real projects\DArrow\NewDArrow\d-arrow-business\docs\transformation\phase-1\04-custom-module-platform.md` (Unified Customization & Module Platform).
4. `E:\real projects\DArrow\NewDArrow\d-arrow-business\src\features\custom-modules\lib\module-engine.ts` (Active runtime engine: 28,344 bytes).

---

## 1. Executive Summary & Original Purpose

The reference implementation in `CustomModules~` and its accompanying merger design documents represent a comprehensive architectural blueprint for a multi-tenant business modularization system.

**The Original Purpose:**
To allow a SaaS platform to serve completely disparate business verticals (clinics, car washes, real estate, restaurants, contracting, trading, marketing agencies) from a **single codebase and database engine**, allowing:
1. **The Platform Owner** to maintain a centralized catalog of modules and curated vertical templates (e.g. "Restaurant Template", "Real Estate Template").
2. **Individual Companies** to activate only the modules they need, with zero code deployment or schema migration required per tenant.
3. **Company Administrators** to build custom business entities, fields, lifecycle stages, forms, and relationships on top of their permitted modules.

---

## 2. In-Depth Analysis of Reference Application (`CustomModules~`)

### 2.1 Core Domain Models (Prisma Reference)
The reference application separates modularity into four distinct relational layers:
1. **Activity Layer (`Activity` & `BusinessTemplate`):**
   - Represents the business domain (e.g., `car_wash`, `clinic`, `real_estate`, `restaurant`).
   - Carries bilingual descriptions, icons, categories, and default configurations.
   - `BusinessTemplate` groups a curated set of modules (`BusinessTemplateModule`) with `isRequired`, `sortOrder`, and default JSON configurations.
2. **Global Module Registry (`Module`):**
   - Global catalog items identified by a unique `key` (e.g., `pos`, `kitchen`, `appointments`, `inventory`).
   - Metadata: `name`, `nameAr`, `category`, `route`, `dependencies` (JSON array of prerequisite module keys), `isCore`, `isOptional`, `status`, `sortOrder`.
3. **Company Activation Layer (`OrganizationModule`):**
   - Links an `Organization` (Company) to a `Module`.
   - Fields: `isEnabled`, `config` (JSON string), `enabledAt`.
   - Distinct from the global definition: toggling `isEnabled` enables/disables the module for that specific tenant only.
4. **Tenant Context & RBAC (`Organization`, `OrganizationMember`, `Role`, `Permission`, `RolePermission`):**
   - Tenants have `name`, `slug`, `activityId`, `templateId`, `settings`.
   - Roles and permissions are scoped to the organization (`Role.organizationId`).

### 2.2 Strengths of the `CustomModules~` Reference
- **Clean Relational Catalog:** Distinct separation between what exists on the platform (`Module`), what is bundled for a vertical (`BusinessTemplate`), and what a company has activated (`OrganizationModule`).
- **Dependency Awareness:** Modules declare dependencies (`dependencies: ["crm", "billing"]`), enabling topological checks to prevent activating a module whose prerequisites are missing.
- **Activity Templates:** Onboarding is template-driven: picking an activity automatically pre-configures the recommended module bundle.

### 2.3 Limitations & Gaps in `CustomModules~`
- **Missing Dynamic Record Engine:** In `CustomModules~`, the modules are largely static route descriptors or mock dashboards. It lacks a generic runtime engine that can dynamically accept arbitrary custom fields, validate them, execute transactional revisions, and manage state transitions.
- **SQLite Single-File Limitations:** The reference uses SQLite with stringified JSON rather than PostgreSQL native JSONB with GIN indexing.
- **No Entitlement Guard:** It does not differentiate between "a company has this module installed" and "the company's subscription plan entitles them to this module".

---

## 3. Analysis of D-Arrow's Existing Runtime Engine (`module-engine.ts`)

While `CustomModules~` provided the catalog and template concepts, D-Arrow already possesses a battle-tested, verified runtime engine located at `src/features/custom-modules/lib/module-engine.ts` (19/19 unit tests passing):

### 3.1 Capabilities of D-Arrow's Engine
1. **Field Types Supported (12 Types):**
   - `text`, `textarea`, `number`, `currency`, `date`, `boolean`, `select`, `multiselect`, `relation`, `email`, `phone`, `url`.
2. **Strict Field Coercion & Validation:**
   - Numbers coerced to integers/floats; dates validated to ISO-8601; select options checked against declared keys; regex validation for emails, URLs, and phone numbers.
3. **Mass-Assignment Protection:**
   - `splitRecordInput()` strips protected internal fields (`id`, `moduleKey`, `revision`, `stageHistory`, `createdAt`, `updatedAt`, `createdBy`, `updatedBy`) from the incoming user payload, preventing privilege escalation or data corruption.
4. **Configurable State Machine & Stages:**
   - `ModuleStageDefinition`: Each stage defines outgoing allowed transitions (`next: string[]`) and a `terminal` flag.
   - `canMoveStage()` validates transitions and records a timestamped audit entry in `stageHistory`.
5. **Polymorphic Relations:**
   - Supports linking custom records to standard core records: `contact`, `project`, `task`, `employee`, `invoice`, or another custom `module`.
6. **Optimistic Concurrency & Revision Locking:**
   - Definitions and records carry a `revision: number`. Updates must match the current revision, rejecting concurrent stale overwrites.

---

## 4. Synthesis: The Unified D-Arrow Custom Modules Architecture

The Master Architecture synthesizes the best of both designs:
- **From `CustomModules~`:** Global module catalog, dependency resolution, business activity templates, subscription plan entitlements, and company enablement toggles.
- **From D-Arrow `module-engine.ts`:** Pure mathematical validation, mass-assignment rejection, revision control, lifecycle state machine, and polymorphic relation targets.
- **PostgreSQL / NestJS Target:** Moving the engine's validation from client-side / Firestore rules to a dedicated NestJS `CustomModulesRuntimeModule` backed by PostgreSQL tables (`ModuleDefinition`, `ModuleVersion`, `CompanyModule`, `ModuleRecord`).

This synthesis preserves 100% of the existing user experience while moving security, validation, and multi-tenancy server-side.
