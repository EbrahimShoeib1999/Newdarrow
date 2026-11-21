-- ==============================================================================
-- D-Arrow WP-09: Department Tasks, Comments, Sprints & Operational Data
-- Non-Destructive Safe SQL Migration Script (READ-ONLY PREVIEW - DO NOT AUTO-RUN)
-- ==============================================================================

-- 1. Create Sprints Table
CREATE TABLE IF NOT EXISTS "Sprint" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'planned',
    "scope" TEXT NOT NULL DEFAULT 'company',
    "goal" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "Sprint_pkey" PRIMARY KEY ("id")
);

-- 2. Create DepartmentTask Table
CREATE TABLE IF NOT EXISTS "DepartmentTask" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "status" TEXT NOT NULL DEFAULT 'todo',
    "priority" TEXT NOT NULL DEFAULT 'medium',
    "type" TEXT NOT NULL DEFAULT 'task',
    "parentId" TEXT,
    "sprintId" TEXT,
    "assigneeId" TEXT,
    "reporterId" TEXT,
    "department" TEXT,
    "estimatedHours" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "delayReason" TEXT,
    "sequenceOrder" INTEGER,
    "claimedAt" TIMESTAMP(3),
    "claimedBy" TEXT,
    "contractId" TEXT,
    "dealId" TEXT,
    "contactId" TEXT,
    "projectId" TEXT,
    "serviceItemId" TEXT,
    "tags" JSONB,
    "dueDate" TIMESTAMP(3),
    "startDate" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "commentsCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "DepartmentTask_pkey" PRIMARY KEY ("id")
);

-- 3. Create TaskComment Table
CREATE TABLE IF NOT EXISTS "TaskComment" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "taskId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "TaskComment_pkey" PRIMARY KEY ("id")
);

-- 4. Create TaskTimeLog Table
CREATE TABLE IF NOT EXISTS "TaskTimeLog" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "taskId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "hours" INTEGER NOT NULL DEFAULT 0,
    "minutes" INTEGER NOT NULL DEFAULT 0,
    "description" TEXT NOT NULL DEFAULT '',
    "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TaskTimeLog_pkey" PRIMARY KEY ("id")
);

-- 5. Create TaskHistory Table
CREATE TABLE IF NOT EXISTS "TaskHistory" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "taskId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "field" TEXT,
    "oldValue" TEXT,
    "newValue" TEXT,
    "userId" TEXT NOT NULL,
    "userName" TEXT,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TaskHistory_pkey" PRIMARY KEY ("id")
);

-- 6. Create TaskAttachment Table
CREATE TABLE IF NOT EXISTS "TaskAttachment" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "taskId" TEXT NOT NULL,
    "storageKey" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "fileSize" INTEGER NOT NULL,
    "mimeType" TEXT NOT NULL,
    "uploadedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TaskAttachment_pkey" PRIMARY KEY ("id")
);

-- ==============================================================================
-- INDEXES
-- ==============================================================================

-- Sprint Indexes
CREATE INDEX IF NOT EXISTS "Sprint_companyId_status_idx" ON "Sprint"("companyId", "status");
CREATE INDEX IF NOT EXISTS "Sprint_companyId_scope_idx" ON "Sprint"("companyId", "scope");

-- DepartmentTask Indexes
CREATE INDEX IF NOT EXISTS "DepartmentTask_companyId_status_idx" ON "DepartmentTask"("companyId", "status");
CREATE INDEX IF NOT EXISTS "DepartmentTask_companyId_department_idx" ON "DepartmentTask"("companyId", "department");
CREATE INDEX IF NOT EXISTS "DepartmentTask_companyId_contractId_idx" ON "DepartmentTask"("companyId", "contractId");
CREATE INDEX IF NOT EXISTS "DepartmentTask_companyId_dealId_idx" ON "DepartmentTask"("companyId", "dealId");
CREATE INDEX IF NOT EXISTS "DepartmentTask_companyId_assigneeId_idx" ON "DepartmentTask"("companyId", "assigneeId");
CREATE INDEX IF NOT EXISTS "DepartmentTask_parentId_idx" ON "DepartmentTask"("parentId");
CREATE INDEX IF NOT EXISTS "DepartmentTask_sprintId_idx" ON "DepartmentTask"("sprintId");
CREATE INDEX IF NOT EXISTS "DepartmentTask_dueDate_idx" ON "DepartmentTask"("dueDate");
CREATE INDEX IF NOT EXISTS "DepartmentTask_deletedAt_idx" ON "DepartmentTask"("deletedAt");

-- TaskComment Indexes
CREATE INDEX IF NOT EXISTS "TaskComment_companyId_taskId_idx" ON "TaskComment"("companyId", "taskId");
CREATE INDEX IF NOT EXISTS "TaskComment_authorId_idx" ON "TaskComment"("authorId");
CREATE INDEX IF NOT EXISTS "TaskComment_createdAt_idx" ON "TaskComment"("createdAt");

-- TaskTimeLog Indexes
CREATE INDEX IF NOT EXISTS "TaskTimeLog_companyId_taskId_idx" ON "TaskTimeLog"("companyId", "taskId");
CREATE INDEX IF NOT EXISTS "TaskTimeLog_userId_date_idx" ON "TaskTimeLog"("userId", "date");

-- TaskHistory Indexes
CREATE INDEX IF NOT EXISTS "TaskHistory_companyId_taskId_idx" ON "TaskHistory"("companyId", "taskId");
CREATE INDEX IF NOT EXISTS "TaskHistory_timestamp_idx" ON "TaskHistory"("timestamp");

-- TaskAttachment Indexes
CREATE INDEX IF NOT EXISTS "TaskAttachment_companyId_taskId_idx" ON "TaskAttachment"("companyId", "taskId");
CREATE INDEX IF NOT EXISTS "TaskAttachment_uploadedById_idx" ON "TaskAttachment"("uploadedById");

-- ==============================================================================
-- FOREIGN KEY CONSTRAINTS
-- ==============================================================================

-- Sprint Foreign Keys
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Sprint_companyId_fkey') THEN
        ALTER TABLE "Sprint" ADD CONSTRAINT "Sprint_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

-- DepartmentTask Foreign Keys
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'DepartmentTask_companyId_fkey') THEN
        ALTER TABLE "DepartmentTask" ADD CONSTRAINT "DepartmentTask_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'DepartmentTask_parentId_fkey') THEN
        ALTER TABLE "DepartmentTask" ADD CONSTRAINT "DepartmentTask_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "DepartmentTask"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'DepartmentTask_sprintId_fkey') THEN
        ALTER TABLE "DepartmentTask" ADD CONSTRAINT "DepartmentTask_sprintId_fkey" FOREIGN KEY ("sprintId") REFERENCES "Sprint"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'DepartmentTask_assigneeId_fkey') THEN
        ALTER TABLE "DepartmentTask" ADD CONSTRAINT "DepartmentTask_assigneeId_fkey" FOREIGN KEY ("assigneeId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'DepartmentTask_reporterId_fkey') THEN
        ALTER TABLE "DepartmentTask" ADD CONSTRAINT "DepartmentTask_reporterId_fkey" FOREIGN KEY ("reporterId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'DepartmentTask_contractId_fkey') THEN
        ALTER TABLE "DepartmentTask" ADD CONSTRAINT "DepartmentTask_contractId_fkey" FOREIGN KEY ("contractId") REFERENCES "CrmContract"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'DepartmentTask_dealId_fkey') THEN
        ALTER TABLE "DepartmentTask" ADD CONSTRAINT "DepartmentTask_dealId_fkey" FOREIGN KEY ("dealId") REFERENCES "Deal"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'DepartmentTask_contactId_fkey') THEN
        ALTER TABLE "DepartmentTask" ADD CONSTRAINT "DepartmentTask_contactId_fkey" FOREIGN KEY ("contactId") REFERENCES "Customer"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;

-- TaskComment Foreign Keys
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'TaskComment_companyId_fkey') THEN
        ALTER TABLE "TaskComment" ADD CONSTRAINT "TaskComment_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'TaskComment_taskId_fkey') THEN
        ALTER TABLE "TaskComment" ADD CONSTRAINT "TaskComment_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "DepartmentTask"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'TaskComment_authorId_fkey') THEN
        ALTER TABLE "TaskComment" ADD CONSTRAINT "TaskComment_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

-- TaskTimeLog Foreign Keys
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'TaskTimeLog_companyId_fkey') THEN
        ALTER TABLE "TaskTimeLog" ADD CONSTRAINT "TaskTimeLog_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'TaskTimeLog_taskId_fkey') THEN
        ALTER TABLE "TaskTimeLog" ADD CONSTRAINT "TaskTimeLog_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "DepartmentTask"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'TaskTimeLog_userId_fkey') THEN
        ALTER TABLE "TaskTimeLog" ADD CONSTRAINT "TaskTimeLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

-- TaskHistory Foreign Keys
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'TaskHistory_companyId_fkey') THEN
        ALTER TABLE "TaskHistory" ADD CONSTRAINT "TaskHistory_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'TaskHistory_taskId_fkey') THEN
        ALTER TABLE "TaskHistory" ADD CONSTRAINT "TaskHistory_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "DepartmentTask"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'TaskHistory_userId_fkey') THEN
        ALTER TABLE "TaskHistory" ADD CONSTRAINT "TaskHistory_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

-- TaskAttachment Foreign Keys
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'TaskAttachment_companyId_fkey') THEN
        ALTER TABLE "TaskAttachment" ADD CONSTRAINT "TaskAttachment_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'TaskAttachment_taskId_fkey') THEN
        ALTER TABLE "TaskAttachment" ADD CONSTRAINT "TaskAttachment_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "DepartmentTask"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'TaskAttachment_uploadedById_fkey') THEN
        ALTER TABLE "TaskAttachment" ADD CONSTRAINT "TaskAttachment_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;
