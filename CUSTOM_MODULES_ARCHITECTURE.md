# D-ARROW — CUSTOM MODULES ENGINE ARCHITECTURE

**Specification Version:** 2.0 (PostgreSQL + NestJS Enterprise Edition)  
**Status:** Architectural Blueprint  
**Owning Domain:** Custom Modules & Extensibility Platform  

---

## 1. Architectural Vision & Scope

The Custom Modules Engine transforms D-Arrow from a fixed software suite into a customizable, multi-tenant enterprise application platform. It enables the Platform Owner to manage standard business modules across multiple verticals and empowers individual company administrators to configure custom entities, fields, validation rules, relationship links, dynamic forms, and lifecycle workflows without altering backend code or running database schema migrations.

---

## 2. The Nine Separated Concerns

To avoid coupling and architectural collapse, the engine enforces nine strictly separated concerns:

```
┌────────────────────────────────────────────────────────────────────────┐
│ 1. GLOBAL MODULE DEFINITION (Identity, Key, Owning Activity)           │
│ 2. GLOBAL MODULE CATALOG (Published, Searchable, Curated Descriptors) │
│ 3. MODULE VERSIONS (Semver-tagged, Immutable JSONB Field & Stage Specs)│
├────────────────────────────────────────────────────────────────────────┤
│ 4. SUBSCRIPTION PLAN ENTITLEMENTS (Plan-level allowed module grants)   │
│ 5. COMPANY MODULE INSTALLATION (Pins Version, Enabled / Disabled state)│
│ 6. TENANT MODULE CONFIGURATION (Company-specific settings JSONB)       │
│ 7. MODULE RBAC & PERMISSIONS (Permission atoms + Role grants)          │
├────────────────────────────────────────────────────────────────────────┤
│ 8. DEPENDENCY GRAPH & GUARD (Prerequisites, DAG, Topological checks)  │
│ 9. MODULE BUSINESS DATA (PostgreSQL hybrid relational + JSONB records) │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Database Architecture & Schema (Prisma Models)

```prisma
// ---------------------------------------------------------------------------
// 1. Module Definition & Catalog (Platform Scope)
// ---------------------------------------------------------------------------

enum ModuleKind {
  CORE          // Mandatory platform capability (Auth, Settings)
  STANDARD      // Standard business module (CRM, Tasks, HR, Billing)
  VERTICAL      // Vertical-specific module (Real Estate, Contracting, School)
  CUSTOM        // Company-created declarative module
}

enum ModuleStatus {
  DRAFT
  PUBLISHED
  DEPRECATED
  ARCHIVED
}

model ModuleDefinition {
  id            String           @id @default(cuid())
  key           String           @unique // e.g. "crm", "properties", "vehicles"
  kind          ModuleKind       @default(STANDARD)
  activityId    String?          // Owning business activity (null = shared)
  name          Json             // BilingualText { ar, en }
  description   Json?            // BilingualText { ar, en }
  icon          String           // Validated Lucide icon name
  category      String?          // e.g. "sales", "operations", "finance"
  isCore        Boolean          @default(false)
  isOptional    Boolean          @default(true)
  status        ModuleStatus     @default(DRAFT)
  sortOrder     Int              @default(0)
  createdAt     DateTime         @default(now())
  updatedAt     DateTime         @updatedAt

  versions      ModuleVersion[]
  companyModules CompanyModule[]
  dependencies  ModuleDependency[] @relation("DependentModule")
  dependedOnBy  ModuleDependency[] @relation("RequiredModule")

  @@index([status])
  @@index([activityId])
}

model ModuleVersion {
  id            String           @id @default(cuid())
  moduleId      String
  module        ModuleDefinition @relation(fields: [moduleId], references: [id], onDelete: Cascade)
  version       String           // Semver: "1.0.0", "1.1.0"
  schema        Json             // Complete CustomModuleDefinition schema (fields, stages, listConfig)
  changelog     Json?            // BilingualText { ar, en }
  publishedAt   DateTime         @default(now())
  isCurrent     Boolean          @default(true)

  companyModules CompanyModule[]
  records        ModuleRecord[]

  @@unique([moduleId, version])
  @@index([moduleId, isCurrent])
}

model ModuleDependency {
  id             String           @id @default(cuid())
  dependentId    String
  dependent      ModuleDefinition @relation("DependentModule", fields: [dependentId], references: [id], onDelete: Cascade)
  requiredId     String
  required       ModuleDefinition @relation("RequiredModule", fields: [requiredId], references: [id], onDelete: Restrict)
  requiredVersion String?         // Semver range: e.g. ">=1.0.0"

  @@unique([dependentId, requiredId])
}

// ---------------------------------------------------------------------------
// 2. Company Module Activation & Configuration (Tenant Scope)
// ---------------------------------------------------------------------------

model CompanyModule {
  id            String           @id @default(cuid())
  companyId     String
  company       Company          @relation(fields: [companyId], references: [id], onDelete: Cascade)
  moduleId      String
  module        ModuleDefinition @relation(fields: [moduleId], references: [id], onDelete: Restrict)
  versionId     String
  version       ModuleVersion    @relation(fields: [versionId], references: [id], onDelete: Restrict)
  isEnabled     Boolean          @default(true)
  config        Json             @default("{}") // Company-specific settings
  activatedAt   DateTime         @default(now())
  deactivatedAt DateTime?
  updatedAt     DateTime         @updatedAt

  records       ModuleRecord[]

  @@unique([companyId, moduleId])
  @@index([companyId, isEnabled])
}

// ---------------------------------------------------------------------------
// 3. Module Records (Data Storage Engine)
// ---------------------------------------------------------------------------

model ModuleRecord {
  id            String           @id @default(cuid())
  companyId     String
  company       Company          @relation(fields: [companyId], references: [id], onDelete: Cascade)
  companyModuleId String
  companyModule CompanyModule    @relation(fields: [companyModuleId], references: [id], onDelete: Cascade)
  versionId     String
  version       ModuleVersion    @relation(fields: [versionId], references: [id], onDelete: Restrict)
  moduleKey     String           // Redundant for fast querying and indexing
  code          String?          // Human-readable sequential reference (e.g. "PRP-001")
  status        String           // Current lifecycle stage key
  values        Json             // Validated field payload (GIN indexed in PostgreSQL)
  stageHistory  Json             // ModuleStageChange[] history
  revision      Int              @default(1) // Optimistic locking
  archived      Boolean          @default(false)
  createdAt     DateTime         @default(now())
  updatedAt     DateTime         @updatedAt
  createdBy     String?
  updatedBy     String?
  deletedAt     DateTime?

  @@index([companyId, moduleKey, archived])
  @@index([companyId, status])
  @@index([companyId, createdAt])
}
```

---

## 4. Field System & Validation Architecture

The engine implements 12 native field types with deterministic server-side validation:

| Field Type | Storage Representation | Validation & Coercion Rules |
|---|---|---|
| `text` | String | `minLen`, `maxLen`, regex pattern, trim whitespace. |
| `textarea` | String | `maxLen` (up to 65,536 chars), XSS sanitization. |
| `number` | Float / Int | `min`, `max`, precision checks. |
| `currency` | Integer (minor units) | Currency ISO code (`SAR`), non-negative validation. |
| `date` | ISO-8601 String | Valid calendar date verification. |
| `boolean` | Boolean | Strict boolean coercion (`true` / `false`). |
| `select` | String | Must match one of the declared `options[].key`. |
| `multiselect` | String[] | Array of declared option keys, max selection count. |
| `relation` | String (Entity ID) | Verifies foreign entity exists and belongs to the **same companyId**. |
| `email` | String | Standard RFC 5322 email syntax validation. |
| `phone` | String | E.164 international phone number format. |
| `url` | String | Valid HTTP/HTTPS URI scheme. |

### Server-Side Validation Pipeline (`CustomModulesRuntimeService`)
```ts
async createRecord(companyId: string, moduleKey: string, input: ModuleRecordInput, user: UserContext) {
  // 1. Verify CompanyModule is enabled
  const cm = await this.getEnabledCompanyModule(companyId, moduleKey);

  // 2. Extract active version definition
  const definition = cm.version.schema as CustomModuleDefinition;

  // 3. Strip protected fields (Mass-Assignment Protection)
  const sanitizedValues = splitRecordInput(input.values, definition);

  // 4. Validate values against field definitions
  const errors = validateRecordValues(sanitizedValues, definition.fields);
  if (errors.length > 0) throw new BadRequestException({ message: "Validation failed", errors });

  // 5. Verify unique field constraints within the company
  await this.assertFieldUniqueness(companyId, moduleKey, sanitizedValues, definition.fields);

  // 6. Verify relation targets (IDOR protection on referenced entities)
  await this.verifyRelationOwnership(companyId, sanitizedValues, definition.fields);

  // 7. Write record inside PostgreSQL transaction
  return this.prisma.moduleRecord.create({
    data: {
      companyId,
      companyModuleId: cm.id,
      versionId: cm.versionId,
      moduleKey,
      status: input.status || definition.initialStage,
      values: sanitizedValues,
      stageHistory: [{ from: "none", to: definition.initialStage, at: new Date().toISOString(), by: user.id }],
      revision: 1,
      createdBy: user.id,
    },
  });
}
```

---

## 5. Lifecycle Stage Transitions & State Machine

Each module definition configures an explicit directed acyclic graph (DAG) or finite state machine:
- `stages: ModuleStageDefinition[]`
- Every stage declares:
  - `key`: Unique stage identifier (e.g., `in_progress`, `approved`, `closed`).
  - `next: string[]`: Allowlist of permissible target stages.
  - `terminal: boolean`: If true, no transitions out of this stage are permitted.
- `canMoveStage(currentStage, targetStage, definition)`:
  - Enforced server-side in `POST /api/v1/modules/:key/records/:id/stage`.
  - Rejects arbitrary status tampering.
  - Generates immutable `stageHistory` records with timestamp, author, and optional note.

---

## 6. Security, Tenant Isolation & RBAC Integration

1. **Strict Tenant Boundaries:** Every query includes `where: { companyId, moduleKey, deletedAt: null }`.
2. **Permission Atom Integration:** Every module definition defines its required atoms:
   - `view`: e.g. `modules.<key>.view`
   - `create`: e.g. `modules.<key>.create`
   - `update`: e.g. `modules.<key>.update`
   - `archive`: e.g. `modules.<key>.archive`
3. **Role-Based Overlays:** `roleGrants` define which company roles (`admin`, `manager`, `employee`, `viewer`) can perform each operation within the company.
4. **Data Isolation:** Disabling a module sets `CompanyModule.isEnabled = false`. **Zero records are deleted.** Re-enabling the module instantly restores complete data access.
