# WP-09: Department Tasks — Firestore Decoupling Report

**Author**: Migration Engineer & Technical Architect  
**Date**: November 19, 2026  
**Scope**: Work Package 09 (Department Tasks, Comments, Sprints, Time Logs, Contract Conversion)  
**Status**: FULLY DECOUPLED & VERIFIED

---

## 1. Eliminated Firestore Pathways

Prior to Sprint 1 (WP-09), the following Firebase Firestore collections were actively utilized:

| Firestore Collection / Path | Operation Type | Previous Mechanism | New PostgreSQL + NestJS Mechanism | Status |
| :--- | :--- | :--- | :--- | :--- |
| `companies/{companyId}/tasks` | Read / Write | `collection()`, `getDocs()`, `addDoc()`, `updateDoc()`, `deleteDoc()` | `DepartmentTask` model via `/api/v1/tasks` | **ELIMINATED** |
| `companies/{companyId}/tasks/{taskId}/comments` | Read / Write | Subcollection `addDoc()`, `getDocs()`, `deleteDoc()` | `TaskComment` model via `/api/v1/tasks/:taskId/comments` | **ELIMINATED** |
| `companies/{companyId}/sprints` | Read / Write | `collection()`, `addDoc()`, `updateDoc()` | `Sprint` model via `/api/v1/sprints` | **ELIMINATED** |
| `ContractBuilderForm.tsx` (Task Conversion) | Multiple writes | Client-side loop invoking Firestore `addDoc` for tasks & subtasks | Server-side transaction `POST /api/v1/tasks/convert-contract` | **ELIMINATED** |
| `tasks/{companyId}/attachments/*` (Firebase Storage) | Binary Upload | REST / SDK Firebase Storage upload | `StorageService` local filesystem adapter via `/api/v1/tasks/:taskId/attachments` | **ELIMINATED** |

---

## 2. Decoupled Code Files & Changes

### 2.1 `src/features/tasks/api/tasks.service.ts`
- **Removed**:
  * `import { collection, getDocs, getDoc, doc, addDoc, updateDoc, deleteDoc, query, where, limit, serverTimestamp, Timestamp } from "firebase/firestore"`
  * `import { db, storage, auth } from "@/lib/firebase"`
- **Added**:
  * `import { apiClient } from "@/lib/api-client"`
  * All CRUD, pagination, filtering, sprint operations now route through `apiClient`.

### 2.2 `src/features/tasks/api/comments.service.ts`
- **Removed**:
  * `import { collection, getDocs, addDoc, updateDoc, deleteDoc, query, orderBy, limit, serverTimestamp, doc, getDoc, increment, Timestamp } from "firebase/firestore"`
  * `import { db, auth } from "@/lib/firebase"`
- **Added**:
  * `import { apiClient } from "@/lib/api-client"`
  * Comment operations now route through `/api/v1/tasks/:taskId/comments`.

### 2.3 `src/features/crm/components/ContractBuilderForm.tsx`
- **Removed**:
  * Direct invocation of `TaskService.createTask` in a loop.
  * Direct client-side creation of main tasks and subtasks.
- **Added**:
  * Atomic call to `apiClient.post("/tasks/convert-contract", { contractId })`.
  * The contract conversion is completely decoupled from Firebase.

---

## 3. Preserved Application Behavior & Backward Compatibility

- **Task Board / Kanban**: Fully compatible with status columns (`todo`, `in_progress`, `in_review`, `done`).
- **Subtasks Hierarchy**: Intact with recursive parent-child linking and executive sequence ordering (`sequenceOrder`).
- **Time Logs & History**: Recorded and formatted identically in the task detail view.
- **Sprint Association**: Preserved for sprint filtering and assignment.
- **Attachments**: Accessible through authenticated endpoints.

---

## 4. Remaining Firebase Dependencies (Outside WP-09 Scope)

As mandated by Sprint 1 execution boundaries, Firebase was NOT removed globally because other modules still rely on it:
1. `src/features/people/` (HR / Attendance / Leaves / Org Chart).
2. `src/features/billing/` (Billing & Invoicing).
3. `src/features/chat/` & `src/features/notifications/` (Live chat & notifications).
4. `src/features/auth/` (Legacy Firebase Auth token exchange).

These will be systematically decoupled in subsequent work packages (WP-10, WP-11, WP-12).
