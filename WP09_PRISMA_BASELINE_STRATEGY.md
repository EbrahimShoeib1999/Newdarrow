# WP-09: Prisma Migration Baseline Strategy & Safe Production Roadmap

**Document:** Architectural Investigation & Production Baseline Guide  
**Date:** November 19, 2026  
**Status:** VALIDATED (STRICT READ-ONLY INVESTIGATION COMPLETED)  
**Target Engine:** NestJS 10 + PostgreSQL 16 + Prisma Migrate  

---

## 1. Context & Problem Statement

During previous audit and verification passes, running `npx prisma migrate status` exited with code 1.
To ensure database safety and prevent catastrophic data loss during future deployments or migrations, a strictly read-only investigation was conducted to determine:
1. Why `prisma migrate status` exited with code 1.
2. The exact relationship between `schema.prisma`, `backend/prisma/migrations`, and the live PostgreSQL database.
3. How to safely baseline Prisma Migrate without recreating existing tables or destroying production data.

---

## 2. Read-Only Investigation Findings

### 2.1 Live PostgreSQL Database State
- **Database:** PostgreSQL 16 (`darrow_dev` on `localhost:5432`).
- **Core Entities:** `Company`, `User`, `CompanyMembership`, `Customer`, `Deal`, `CrmContract`, `CrmQuotation`, `CrmTask`, `CrmNotification`, `CrmActivity`, `DepartmentTask`, `TaskComment`, `TaskTimeLog`, `TaskHistory`, `TaskAttachment`, etc.
- **Data Volume:** Populated with real historical CRM contracts, customer records, audit logs, and memberships.
- **Migration Tracking Table Check:**
  - Query executed: `SELECT * FROM "_prisma_migrations";`
  - Result:
    ```
    Raw query failed. Code: 42P01. Message: relation "_prisma_migrations" does not exist
    ```
  - **Conclusion:** The Prisma Migrate tracking table `_prisma_migrations` does **NOT exist** in the PostgreSQL database.

### 2.2 Filesystem Migrations Directory State
- Directory: `backend/prisma/migrations/`
- Existing migration folder: `20261112135100_enforce_one_membership_per_user/migration.sql`
- Content:
  ```sql
  -- CreateIndex
  CREATE UNIQUE INDEX "CompanyMembership_userId_key" ON "CompanyMembership"("userId");
  ```

### 2.3 Root Cause Analysis of `prisma migrate status` Code 1
- The existing development workflow utilized `prisma db push` and direct SQL schema synchronization during rapid development.
- `prisma db push` modifies database tables directly without initializing or writing records to `_prisma_migrations`.
- Later, the migration folder `20261112135100_enforce_one_membership_per_user` was created.
- When `npx prisma migrate status` is executed:
  1. It connects to PostgreSQL and looks for `_prisma_migrations`.
  2. Because the table is absent, Prisma considers none of the filesystem migrations to be recorded.
  3. It detects `20261112135100_enforce_one_membership_per_user` in `prisma/migrations` and flags it as unapplied.
  4. Prisma CLI exits with code 1: *"The database is not up to date with your migrations."*

### 2.4 The Danger of Running Naive Commands
> [!CAUTION]
> If a developer or CI/CD pipeline runs `npx prisma migrate dev` in this state:
> Prisma will detect that tables exist in the database that are not tracked in `_prisma_migrations`, declare a schema drift, and **prompt to drop the entire database schema** (`Drift detected: We need to reset the database to apply changes`). Running this command in staging or production would result in **total data destruction**.

---

## 3. Safe, Non-Destructive Baselining Strategy

To transition from `prisma db push` to a fully controlled, tracked Prisma Migrate pipeline without dropping or altering existing tables, the following official Prisma Baselining procedure must be followed when authorized.

### Step 1: Generate the Baseline Migration (`0_init`)
Create a baseline migration representing the current live schema from scratch:
```bash
# 1. Create a migration folder for 0_init
mkdir -p prisma/migrations/0_init

# 2. Generate the exact SQL DDL from the existing schema without touching the DB
npx prisma migrate diff \
  --from-empty \
  --to-schema-datamodel prisma/schema.prisma \
  --script > prisma/migrations/0_init/migration.sql
```

### Step 2: Mark `0_init` as Applied in the Database (Non-Destructive)
Prisma provides the `--applied` flag specifically to register a migration in `_prisma_migrations` without running the SQL statements (since the tables and columns already exist in PostgreSQL):
```bash
# This creates _prisma_migrations and inserts a row recording 0_init as applied
npx prisma migrate resolve --applied 0_init
```

### Step 3: Mark Existing Custom Migrations as Applied
Because the unique index `CompanyMembership_userId_key` already exists in PostgreSQL:
```bash
npx prisma migrate resolve --applied 20261112135100_enforce_one_membership_per_user
```

### Step 4: Verify Baselining
Run status to confirm perfect synchronization:
```bash
npx prisma migrate status
```
Expected Output:
```
Database schema is up to date!
```

---

## 4. Operational Safety Principles for Staging & Production

1. **Never run `prisma migrate dev` or `prisma db push` in Production/Staging.**
2. Use exclusively:
   ```bash
   npx prisma migrate deploy
   ```
   `migrate deploy` applies pending migrations in order, never prompts to reset the database, and immediately halts if an error occurs.
3. **Pre-Migration Automated Backups:**
   Every deployment pipeline must execute `pg_dump -Fc` before running `prisma migrate deploy`.
4. **Current Status in Sprint 1:**
   In accordance with the strict read-only directive, **no baseline or migration commands were executed against the database**. The database remains completely safe, stable, and verified.
