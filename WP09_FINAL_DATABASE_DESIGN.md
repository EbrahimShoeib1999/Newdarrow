# WP-09 FINAL DATABASE DESIGN
## Normalized Operational Data Model, Relational Integrity & Schema Architecture

---

# 1. Executive Summary & Design Principles

Pursuant to the **WP-09 Architecture Refinement Directive**, the data model for Department Tasks has been comprehensively normalized.

Rather than storing operational history, time logs, and file attachments as opaque, unindexed JSON arrays, D-Arrow introduces **5 dedicated relational tables** in PostgreSQL:
1. **`DepartmentTask`**: Core task and subtask execution entity.
2. **`TaskComment`**: Threaded task discussions with author tracking.
3. **`Sprint`**: Time-boxed sprint iterations supporting both department and company scopes.
4. **`TaskTimeLog`**: Granular billable and operational time tracking.
5. **`TaskHistory`**: Immutable change-log capturing status, assignment, priority, and due-date audits.
6. **`TaskAttachment`**: Normalized file attachment metadata pointing to persistent object storage.

### Core Architectural Invariants:
- **Tenant Partitioning**: Every single table carries a mandatory, non-nullable foreign key `companyId: String` referencing `Company.id` with `ON DELETE CASCADE`.
- **Relational Integrity**: Deleting a parent task automatically cascades deletion to its subtasks, comments, time logs, history entries, and attachment metadata.
- **Cross-Entity Safeguards**: Deleting a CRM Contract, Deal, Customer, or Sprint does **NOT** delete the task; it sets the corresponding reference column to `NULL` (`ON DELETE SET NULL`) to protect operational audit records.

---

# 2. Comprehensive Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
    Company ||--o{ DepartmentTask : "owns"
    Company ||--o{ Sprint : "owns"
    Company ||--o{ TaskComment : "owns"
    Company ||--o{ TaskTimeLog : "owns"
    Company ||--o{ TaskHistory : "owns"
    Company ||--o{ TaskAttachment : "owns"

    DepartmentTask ||--o{ DepartmentTask : "subtasks (parentId)"
    DepartmentTask ||--o{ TaskComment : "has"
    DepartmentTask ||--o{ TaskTimeLog : "logs"
    DepartmentTask ||--o{ TaskHistory : "records"
    DepartmentTask ||--o{ TaskAttachment : "attaches"

    Sprint ||--o{ DepartmentTask : "groups"
    CrmContract ||--o{ DepartmentTask : "originates"
    Deal ||--o{ DepartmentTask : "links"
    Customer ||--o{ DepartmentTask : "relates"
    User ||--o{ DepartmentTask : "assigned to"
    User ||--o{ DepartmentTask : "reported by"
    User ||--o{ TaskComment : "authored by"
    User ||--o{ TaskTimeLog : "logged by"
    User ||--o{ TaskHistory : "acted by"
```

---

# 3. Normalized Prisma Schema Definition

The following Prisma models will be integrated into `backend/prisma/schema.prisma` without modifying or dropping any existing CRM, HR, or core identity tables:

```prisma
// ===========================================================================
// WP-09: Department Tasks, Sprints, Comments & Operational History
// ===========================================================================

model DepartmentTask {
  id             String           @id @default(cuid())
  companyId      String
  company        Company          @relation(fields: [companyId], references: [id], onDelete: Cascade)
  
  title          String
  description    String           @default("")
  status         String           @default("todo")      // "todo" | "in_progress" | "in_review" | "done"
  priority       String           @default("medium")    // "low" | "medium" | "high" | "urgent"
  type           String           @default("task")      // "task" | "subtask"
  
  // Hierarchy & Iterations
  parentId       String?
  parent         DepartmentTask?  @relation("TaskHierarchy", fields: [parentId], references: [id], onDelete: Cascade)
  subtasks       DepartmentTask[] @relation("TaskHierarchy")
  
  sprintId       String?
  sprint         Sprint?          @relation(fields: [sprintId], references: [id], onDelete: SetNull)
  
  // Assignments & Roles (Scoped to Company)
  assigneeId     String?
  assignee       User?            @relation("TaskAssignee", fields: [assigneeId], references: [id], onDelete: SetNull)
  reporterId     String?
  reporter       User?            @relation("TaskReporter", fields: [reporterId], references: [id], onDelete: SetNull)
  department     String?          // e.g. "sales", "legal", "hr", "operations", "tech"
  
  // Estimation & Metrics
  estimatedHours Float            @default(0)
  delayReason    String?
  sequenceOrder  Int?
  claimedAt      DateTime?
  claimedBy      String?
  
  // Cross-Module Traceability (CRM & Operations)
  contractId     String?
  contract       CrmContract?     @relation(fields: [contractId], references: [id], onDelete: SetNull)
  dealId         String?
  deal           Deal?            @relation(fields: [dealId], references: [id], onDelete: SetNull)
  contactId      String?
  contact        Customer?        @relation(fields: [contactId], references: [id], onDelete: SetNull)
  projectId      String?
  serviceItemId  String?
  
  // Metadata & Timestamps
  tags           Json?            // string[]
  dueDate        DateTime?
  startDate      DateTime?
  completedAt    DateTime?
  commentsCount  Int              @default(0)
  
  createdAt      DateTime         @default(now())
  updatedAt      DateTime         @updatedAt
  deletedAt      DateTime?

  // Normalized Relations
  comments       TaskComment[]
  timeLogs       TaskTimeLog[]
  history        TaskHistory[]
  attachments    TaskAttachment[]

  @@index([companyId, status])
  @@index([companyId, department])
  @@index([companyId, contractId])
  @@index([companyId, dealId])
  @@index([companyId, assigneeId])
  @@index([parentId])
  @@index([sprintId])
  @@index([dueDate])
  @@index([deletedAt])
}

model TaskComment {
  id         String          @id @default(cuid())
  companyId  String
  company    Company         @relation(fields: [companyId], references: [id], onDelete: Cascade)
  
  taskId     String
  task       DepartmentTask  @relation(fields: [taskId], references: [id], onDelete: Cascade)
  
  authorId   String
  author     User            @relation(fields: [authorId], references: [id], onDelete: Cascade)
  
  content    String
  createdAt  DateTime        @default(now())
  updatedAt  DateTime        @updatedAt
  deletedAt  DateTime?

  @@index([companyId, taskId])
  @@index([authorId])
  @@index([createdAt])
}

model Sprint {
  id         String           @id @default(cuid())
  companyId  String
  company    Company          @relation(fields: [companyId], references: [id], onDelete: Cascade)
  
  name       String
  startDate  DateTime
  endDate    DateTime
  status     String           @default("planned") // "planned" | "active" | "completed"
  scope      String           @default("company") // "department" | "company"
  goal       String?
  
  createdAt  DateTime         @default(now())
  updatedAt  DateTime         @updatedAt
  deletedAt  DateTime?
  
  tasks      DepartmentTask[]

  @@index([companyId, status])
  @@index([companyId, scope])
}

model TaskTimeLog {
  id          String          @id @default(cuid())
  companyId   String
  company     Company         @relation(fields: [companyId], references: [id], onDelete: Cascade)
  
  taskId      String
  task        DepartmentTask  @relation(fields: [taskId], references: [id], onDelete: Cascade)
  
  userId      String
  user        User            @relation(fields: [userId], references: [id], onDelete: Cascade)
  
  hours       Int             @default(0)
  minutes     Int             @default(0)
  description String          @default("")
  date        DateTime        @default(now())
  
  createdAt   DateTime        @default(now())
  updatedAt   DateTime        @updatedAt

  @@index([companyId, taskId])
  @@index([userId, date])
}

model TaskHistory {
  id         String          @id @default(cuid())
  companyId  String
  company    Company         @relation(fields: [companyId], references: [id], onDelete: Cascade)
  
  taskId     String
  task       DepartmentTask  @relation(fields: [taskId], references: [id], onDelete: Cascade)
  
  action     String          // "created" | "updated" | "attachment_added" | "time_logged"
  field      String?         // "status", "assigneeId", "priority", "dueDate", etc.
  oldValue   String?
  newValue   String?
  
  userId     String
  user       User            @relation(fields: [userId], references: [id], onDelete: Cascade)
  userName   String?
  
  timestamp  DateTime        @default(now())

  @@index([companyId, taskId])
  @@index([timestamp])
}

model TaskAttachment {
  id          String          @id @default(cuid())
  companyId   String
  company     Company         @relation(fields: [companyId], references: [id], onDelete: Cascade)
  
  taskId      String
  task        DepartmentTask  @relation(fields: [taskId], references: [id], onDelete: Cascade)
  
  storageKey  String          // Path on persistent local disk or S3
  fileName    String
  fileSize    Int             // Bytes
  mimeType    String
  
  uploadedById String
  uploadedBy   User           @relation(fields: [uploadedById], references: [id], onDelete: Cascade)
  
  createdAt   DateTime        @default(now())

  @@index([companyId, taskId])
  @@index([uploadedById])
}
```

---

# 4. Relations Added to Existing Models

To establish bidirectional navigation in Prisma Client, the following relation fields are registered on existing parent models:

1. **`Company`**:
   - `departmentTasks DepartmentTask[]`
   - `taskComments TaskComment[]`
   - `sprints Sprint[]`
   - `taskTimeLogs TaskTimeLog[]`
   - `taskHistories TaskHistory[]`
   - `taskAttachments TaskAttachment[]`
2. **`User`**:
   - `assignedTasks DepartmentTask[] @relation("TaskAssignee")`
   - `reportedTasks DepartmentTask[] @relation("TaskReporter")`
   - `taskComments TaskComment[]`
   - `taskTimeLogs TaskTimeLog[]`
   - `taskHistories TaskHistory[]`
   - `taskAttachments TaskAttachment[]`
3. **`CrmContract`**:
   - `tasks DepartmentTask[]`
4. **`Deal`**:
   - `departmentTasks DepartmentTask[]`
5. **`Customer`**:
   - `departmentTasks DepartmentTask[]`
