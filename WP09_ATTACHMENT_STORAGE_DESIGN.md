# WP-09 ATTACHMENT STORAGE ARCHITECTURE
## Secure Storage Abstraction, File Lifecycle, Authenticated Streaming & S3 Compatibility

---

# 1. Executive Summary & Design Overview

In the existing application, the Tasks feature uploads files directly to Firebase Storage via client-side REST calls or base64 fallbacks (`src/features/tasks/api/tasks.service.ts`). This presents critical security risks:
- Lack of centralized server-side authentication for downloads.
- Exposure of raw Firebase Storage bucket endpoints.
- Absence of tenant metadata tracking in PostgreSQL.

For WP-09, D-Arrow adopts the **proven storage abstraction engine established in WP-04 (CRM Attachments)**. File binaries are separated from metadata, stored on persistent disks with UUID object keys, and served exclusively through authenticated, tenant-isolated API streaming endpoints.

```
+--------------------------------------------------------------------------------------------------+
|                            TASKS ATTACHMENT STORAGE PIPELINE                                     |
+--------------------------------------------------------------------------------------------------+
|                                                                                                  |
|   1. Upload Flow:                                                                                |
|   Frontend Form -> Multipart POST /api/tasks/:id/attachments (Bearer JWT)                        |
|                                         |                                                        |
|                                         v                                                        |
|   NestJS TaskAttachmentsController:                                                              |
|   - Authenticates user & derives companyId from JWT                                              |
|   - Validates MIME type (PDF, PNG, JPG, DOCX, XLSX) & Max Size (10 MB)                           |
|   - Generates UUID Key: tasks/{companyId}/{taskId}/{uuid}.{ext}                                  |
|   - Streams binary to StorageService (LocalStorageAdapter or future S3Adapter)                   |
|   - Persists metadata record in PostgreSQL 'TaskAttachment'                                      |
|   - Returns TaskAttachment metadata with download URL                                            |
|                                                                                                  |
|   2. Download / Preview Flow:                                                                    |
|   Frontend Image/Link -> GET /api/tasks/attachments/:attachmentId/download (Bearer JWT)           |
|                                         |                                                        |
|                                         v                                                        |
|   NestJS TaskAttachmentsController:                                                              |
|   - Verifies attachment exists and attachment.companyId === user.companyId                        |
|   - Streams binary with Content-Type & Content-Disposition headers                               |
|                                                                                                  |
+--------------------------------------------------------------------------------------------------+
```

---

# 2. Separation of Concerns: Metadata vs. Binary Storage

### 2.1 Metadata in PostgreSQL (`TaskAttachment` Model)
All file properties, audit ownership, and operational linkages are stored in the PostgreSQL relational schema:
- `id`: Unique cuid.
- `companyId`: Foreign key to `Company`.
- `taskId`: Foreign key to `DepartmentTask` (`ON DELETE CASCADE`).
- `storageKey`: Physical object storage path (`tasks/{companyId}/{taskId}/{uuid}.ext`).
- `fileName`: Original sanitized client filename (e.g., `audit-report.pdf`).
- `fileSize`: File size in bytes (integer).
- `mimeType`: Verified MIME type (e.g., `application/pdf`, `image/png`).
- `uploadedById`: Foreign key to `User`.
- `createdAt`: Timestamp.

### 2.2 Binary Object Storage (`StorageService`)
The binary stream is handled by `StorageService` (`backend/src/storage/storage.service.ts`), which delegates to an injected `StorageAdapter`:
- **Current Development & Production Baseline**: `LocalStorageAdapter` stores binaries on the host filesystem under a dedicated, configurable directory outside the web root (`backend/storage/tasks/...`).
- **Future Cloud Expansion**: Can swap to an `S3StorageAdapter` (AWS S3, Cloudflare R2, MinIO) via environment configuration (`STORAGE_DRIVER=s3`) without modifying a single line of Tasks business logic.

---

# 3. Security, Validation & Tenant Validation

### 3.1 Upload Security Policies
1. **Magic Number & MIME Type Verification**:
   - Files are validated against an allowed whitelist:
     `image/jpeg`, `image/png`, `image/webp`, `application/pdf`, `application/msword`, `application/vnd.openxmlformats-officedocument.wordprocessingml.document`, `application/vnd.ms-excel`, `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`.
   - Executable files (`.exe`, `.sh`, `.bat`, `.js`, `.php`, `.svg` with scripts) are strictly rejected.
2. **File Size Constraints**:
   - Maximum allowed upload size: **10 MB per file**.
   - Requests exceeding this threshold are terminated with HTTP 413 (`Payload Too Large`).
3. **Key Sanitization & Traversal Prevention**:
   - User-supplied filenames are never used as physical storage paths.
   - The storage key is strictly constructed using generated UUIDs and sanitized alphanumeric IDs:
     ```typescript
     const key = `tasks/${cleanCompanyId}/${cleanTaskId}/${uuidv4()}${ext}`;
     ```

### 3.2 Authenticated Streaming & Download Security
- **No Public URLs**: Attachments are never exposed via public static directories or unauthenticated URLs.
- **No Tokens in Query Strings**: Download requests require standard `Authorization: Bearer <JWT>` headers.
- **IDOR Check**: The controller queries:
  ```typescript
  const attachment = await this.prisma.taskAttachment.findFirst({
    where: { id: attachmentId, companyId: user.companyId },
  });
  if (!attachment) throw new NotFoundException('Attachment not found');
  ```
  If an employee from Company A requests an attachment belonging to Company B, the server responds with HTTP 404, preventing information leakage.

---

# 4. Deletion & Retention Lifecycle

1. **Explicit Attachment Deletion**:
   - When a user deletes an attachment via `DELETE /api/tasks/attachments/:attachmentId`:
     1. Authenticates that the user is the uploader, a company `ADMIN`, or a `SUPER_ADMIN`.
     2. Deletes the physical file from storage via `storageService.deleteFile(attachment.storageKey)`.
     3. Removes the `TaskAttachment` row from PostgreSQL.
2. **Cascading Task Deletion**:
   - When a `DepartmentTask` is permanently deleted, PostgreSQL cascades deletion to all associated `TaskAttachment` rows.
   - A NestJS lifecycle hook or background cleanup worker removes orphaned storage binaries.

---

# 5. Preservation of Existing Firebase Storage Files

- **Zero Deletion of Historical Files**: Historical task attachments currently stored in Firebase Storage will **NOT** be deleted, overwritten, or disrupted during this migration.
- **Dual Compatibility in Frontend**:
  The frontend `AttachmentThumbnail` component will support both:
  1. Legacy Firebase URLs (detected by `firebasestorage.googleapis.com` domain).
  2. New PostgreSQL authenticated endpoints (`/api/tasks/attachments/:id/download`).
- This guarantees that legacy tasks retain their preview thumbnails while all new uploads utilize PostgreSQL and local storage.
