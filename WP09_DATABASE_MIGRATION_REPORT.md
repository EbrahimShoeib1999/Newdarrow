# WP-09: Department Tasks — Database Migration Report

**Author**: Database Architect & Senior Backend Engineer  
**Date**: November 19, 2026  
**Target Engine**: PostgreSQL 16  
**Database**: `localhost:5432/darrow_dev`  
**Migration Strategy**: Non-destructive SQL DDL + Prisma Schema Alignment  
**Status**: APPLIED & VERIFIED (0 schema drift)

---

## 1. Migration Execution Details

- **DDL Artifact**: `migration_wp09_department_tasks.sql`
- **Execution Method**: `npx prisma db execute --file migration_wp09_department_tasks.sql`
- **Schema Parity Verification**: `npx prisma migrate diff --from-schema-datamodel prisma/schema.prisma --to-schema-datasource prisma/schema.prisma`
- **Verification Result**: `No difference detected` (exit code 0).
- **Client Generation**: `npx prisma generate` generated Prisma Client v6.19.3.

---

## 2. Relational Schema Summary

### Tables Created:
1. **`DepartmentTask`**:
   - `id`: TEXT PRIMARY KEY
   - `companyId`: TEXT NOT NULL (FK `Company.id` ON DELETE CASCADE)
   - `title`: TEXT NOT NULL
   - `description`: TEXT NOT NULL DEFAULT ''
   - `status`: TEXT NOT NULL DEFAULT 'todo'
   - `priority`: TEXT NOT NULL DEFAULT 'medium'
   - `type`: TEXT NOT NULL DEFAULT 'task'
   - `parentId`: TEXT (Self-referencing FK `DepartmentTask.id` ON DELETE SET NULL)
   - `sprintId`: TEXT (FK `Sprint.id` ON DELETE SET NULL)
   - `assigneeId`: TEXT (FK `User.id` ON DELETE SET NULL)
   - `reporterId`: TEXT NOT NULL (FK `User.id` ON DELETE RESTRICT)
   - `department`: TEXT
   - `estimatedHours`: DOUBLE PRECISION NOT NULL DEFAULT 0
   - `delayReason`: TEXT
   - `sequenceOrder`: INTEGER
   - `claimedAt`: TIMESTAMP(3)
   - `claimedBy`: TEXT
   - `contractId`: TEXT (FK `CrmContract.id` ON DELETE SET NULL)
   - `dealId`: TEXT (FK `Deal.id` ON DELETE SET NULL)
   - `contactId`: TEXT (FK `Customer.id` ON DELETE SET NULL)
   - `projectId`: TEXT
   - `serviceItemId`: TEXT
   - `tags`: TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[]
   - `dueDate`: TIMESTAMP(3)
   - `startDate`: TIMESTAMP(3)
   - `completedAt`: TIMESTAMP(3)
   - `commentsCount`: INTEGER NOT NULL DEFAULT 0
   - `deletedAt`: TIMESTAMP(3)
   - `createdAt`: TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
   - `updatedAt`: TIMESTAMP(3) NOT NULL

2. **`TaskComment`**:
   - `id`: TEXT PRIMARY KEY
   - `companyId`: TEXT NOT NULL (FK `Company.id` ON DELETE CASCADE)
   - `taskId`: TEXT NOT NULL (FK `DepartmentTask.id` ON DELETE CASCADE)
   - `authorId`: TEXT NOT NULL (FK `User.id` ON DELETE RESTRICT)
   - `content`: TEXT NOT NULL
   - `createdAt`: TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
   - `updatedAt`: TIMESTAMP(3) NOT NULL

3. **`Sprint`**:
   - `id`: TEXT PRIMARY KEY
   - `companyId`: TEXT NOT NULL (FK `Company.id` ON DELETE CASCADE)
   - `name`: TEXT NOT NULL
   - `goal`: TEXT
   - `scope`: TEXT NOT NULL DEFAULT 'company'
   - `status`: TEXT NOT NULL DEFAULT 'planned'
   - `startDate`: TIMESTAMP(3) NOT NULL
   - `endDate`: TIMESTAMP(3) NOT NULL
   - `createdAt`: TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
   - `updatedAt`: TIMESTAMP(3) NOT NULL

4. **`TaskTimeLog`**:
   - `id`: TEXT PRIMARY KEY
   - `companyId`: TEXT NOT NULL (FK `Company.id` ON DELETE CASCADE)
   - `taskId`: TEXT NOT NULL (FK `DepartmentTask.id` ON DELETE CASCADE)
   - `userId`: TEXT NOT NULL (FK `User.id` ON DELETE RESTRICT)
   - `hours`: INTEGER NOT NULL DEFAULT 0
   - `minutes`: INTEGER NOT NULL DEFAULT 0
   - `description`: TEXT NOT NULL DEFAULT ''
   - `date`: TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
   - `createdAt`: TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
   - `updatedAt`: TIMESTAMP(3) NOT NULL

5. **`TaskHistory`**:
   - `id`: TEXT PRIMARY KEY
   - `companyId`: TEXT NOT NULL (FK `Company.id` ON DELETE CASCADE)
   - `taskId`: TEXT NOT NULL (FK `DepartmentTask.id` ON DELETE CASCADE)
   - `userId`: TEXT NOT NULL (FK `User.id` ON DELETE RESTRICT)
   - `userName`: TEXT
   - `action`: TEXT NOT NULL
   - `field`: TEXT
   - `oldValue`: TEXT
   - `newValue`: TEXT
   - `timestamp`: TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP

6. **`TaskAttachment`**:
   - `id`: TEXT PRIMARY KEY
   - `companyId`: TEXT NOT NULL (FK `Company.id` ON DELETE CASCADE)
   - `taskId`: TEXT NOT NULL (FK `DepartmentTask.id` ON DELETE CASCADE)
   - `storageKey`: TEXT NOT NULL
   - `fileName`: TEXT NOT NULL
   - `fileSize`: INTEGER NOT NULL
   - `mimeType`: TEXT NOT NULL
   - `uploadedById`: TEXT NOT NULL (FK `User.id` ON DELETE RESTRICT)
   - `createdAt`: TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP

---

## 3. Indexes Created for Performance

- `DepartmentTask`:
  * `("companyId", "deletedAt")`
  * `("companyId", "status")`
  * `("companyId", "department")`
  * `("companyId", "assigneeId")`
  * `("parentId")`
  * `("sprintId")`
  * `("contractId")`
  * `("dealId")`
  * `("contactId")`
- `TaskComment`:
  * `("taskId", "createdAt")`
  * `("companyId")`
- `Sprint`:
  * `("companyId", "status")`
- `TaskTimeLog`:
  * `("taskId")`
  * `("companyId", "userId")`
- `TaskHistory`:
  * `("taskId", "timestamp")`
  * `("companyId")`
- `TaskAttachment`:
  * `("taskId")`
  * `("companyId")`

---

## 4. Zero Data Loss & Reversibility

- All DDL statements were purely additive (`CREATE TABLE IF NOT EXISTS`, `CREATE INDEX IF NOT EXISTS`).
- Existing CRM tables (`CrmContract`, `Deal`, `Customer`, `Company`, `User`, `CompanyMembership`) were unaltered except for non-locking bidirectional relation constraints.
- No existing records, companies, or users were modified or dropped.
