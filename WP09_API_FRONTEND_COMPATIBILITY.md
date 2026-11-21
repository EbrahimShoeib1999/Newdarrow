# WP-09 API & FRONTEND COMPATIBILITY MATRIX
## Seamless Contract Mapping, Endpoint Specifications & UI Preservation Strategy

---

# 1. Executive Summary & Compatibility Objective

A core requirement of WP-09 is that the frontend user experience must remain **100% identical**:
- Kanban board columns (`todo`, `in_progress`, `in_review`, `done`) and drag-and-drop reordering.
- Task list filtering (by status, priority, department, assignee, sprint, contract, overdue).
- Task detail drawer/modal (subtasks, comments, time logs, history, attachments).
- Sprint iterations board (planned, active, completed, date metrics).

To achieve this without rewriting any UI components, the NestJS Tasks API responses will return data matching the existing TypeScript interfaces in `src/features/tasks/types/task.types.ts`.

---

# 2. Comprehensive Endpoint Mapping Table

| Frontend Operation (Existing) | Existing Service Method | Proposed NestJS Endpoint | HTTP Method | Target Backend Handler |
| :--- | :--- | :--- | :---: | :--- |
| **Fetch Tasks (Paginated/Filtered)** | `TaskService.getTasks` | `/api/tasks` | `GET` | `TasksController.findAll` |
| **Fetch Single Task Detail** | `TaskService.getTask` | `/api/tasks/:id` | `GET` | `TasksController.findOne` |
| **Create New Task / Subtask** | `TaskService.createTask` | `/api/tasks` | `POST` | `TasksController.create` |
| **Update Task (Status, Assignee, etc.)**| `TaskService.updateTask` | `/api/tasks/:id` | `PUT` | `TasksController.update` |
| **Delete Task (Soft Delete)** | `TaskService.deleteTask` | `/api/tasks/:id` | `DELETE` | `TasksController.remove` |
| **Convert Contract Services to Tasks** | Client-side Firestore loop | `/api/tasks/convert-contract` | `POST` | `TasksController.convertContract` |
| **Fetch Task Comments** | `CommentService.getComments` | `/api/tasks/:taskId/comments` | `GET` | `TaskCommentsController.findAll` |
| **Add Comment** | `CommentService.addComment` | `/api/tasks/:taskId/comments` | `POST` | `TaskCommentsController.create` |
| **Update Comment** | `CommentService.updateComment` | `/api/tasks/:taskId/comments/:id` | `PUT` | `TaskCommentsController.update` |
| **Delete Comment** | `CommentService.deleteComment` | `/api/tasks/:taskId/comments/:id` | `DELETE` | `TaskCommentsController.remove` |
| **Log Hours (Time Tracking)** | Inlined in `updateTask` | `/api/tasks/:taskId/time-logs` | `POST` | `TaskTimeLogsController.create` |
| **Fetch Sprints** | `TaskService.getSprints` | `/api/sprints` | `GET` | `SprintsController.findAll` |
| **Create Sprint** | `TaskService.createSprint` | `/api/sprints` | `POST` | `SprintsController.create` |
| **Update Sprint** | `TaskService.updateSprint` | `/api/sprints/:id` | `PUT` | `SprintsController.update` |
| **Upload Task Attachment** | `TaskService.uploadTaskAttachment`| `/api/tasks/:taskId/attachments` | `POST` | `TaskAttachmentsController.upload` |
| **Download Task Attachment** | Firebase Storage URL | `/api/tasks/attachments/:id/download` | `GET` | `TaskAttachmentsController.download` |

---

# 3. Payload & Response Serialization Compatibility

### 3.1 Task Object Serialization (`mapTaskToResponse`)
When `TasksService` queries PostgreSQL, it normalizes and serializes the entity to guarantee 100% field parity with frontend expectations:

```typescript
function mapTaskToResponse(task: any) {
  return {
    id: task.id,
    title: task.title,
    description: task.description || '',
    status: task.status,
    priority: task.priority,
    type: task.type,
    parentId: task.parentId ?? null,
    sprintId: task.sprintId ?? null,
    assigneeId: task.assigneeId ?? null,
    assignee: task.assignee ? {
      id: task.assignee.id,
      name: task.assignee.name,
      nameAr: task.assignee.nameAr,
      email: task.assignee.email,
      avatar: task.assignee.avatar,
    } : null,
    reporterId: task.reporterId ?? null,
    department: task.department ?? undefined,
    estimatedHours: task.estimatedHours ?? 0,
    delayReason: task.delayReason ?? undefined,
    sequenceOrder: task.sequenceOrder ?? undefined,
    claimedAt: task.claimedAt ? task.claimedAt.toISOString() : null,
    claimedBy: task.claimedBy ?? null,
    contractId: task.contractId ?? undefined,
    dealId: task.dealId ?? undefined,
    contactId: task.contactId ?? undefined,
    serviceItemId: task.serviceItemId ?? undefined,
    tags: Array.isArray(task.tags) ? task.tags : [],
    dueDate: task.dueDate ? task.dueDate.toISOString() : null,
    startDate: task.startDate ? task.startDate.toISOString() : null,
    completedAt: task.completedAt ? task.completedAt.toISOString() : null,
    commentsCount: task.commentsCount ?? (task.comments ? task.comments.length : 0),
    // Map normalized attachments to URL strings for UI thumbnail component
    attachments: (task.attachments || []).map((att: any) => 
      `/api/tasks/attachments/${att.id}/download`
    ),
    // Map normalized time logs
    timeLogs: (task.timeLogs || []).map((tl: any) => ({
      id: tl.id,
      userId: tl.userId,
      hours: tl.hours,
      minutes: tl.minutes,
      description: tl.description,
      date: tl.date instanceof Date ? tl.date.toISOString() : tl.date,
    })),
    // Map normalized history
    history: (task.history || []).map((h: any) => ({
      id: h.id,
      action: h.action,
      field: h.field,
      oldValue: h.oldValue,
      newValue: h.newValue,
      userId: h.userId,
      userName: h.userName || (h.user ? h.user.name : undefined),
      timestamp: h.timestamp instanceof Date ? h.timestamp.toISOString() : h.timestamp,
    })),
    createdAt: task.createdAt instanceof Date ? task.createdAt.toISOString() : task.createdAt,
    updatedAt: task.updatedAt instanceof Date ? task.updatedAt.toISOString() : task.updatedAt,
  };
}
```

---

# 4. Impacted Frontend Components Inventory

The following table lists every component in `src/features/tasks/` and confirms zero UI code changes are needed when `TaskService` routes to NestJS:

| Component | Path | Status | Impact Analysis |
| :--- | :--- | :---: | :--- |
| **`KanbanBoard`** | `components/kanban-board.tsx` | **NO CHANGES** | Uses `useTasksQuery` & `useUpdateTask`. Reordering logic relies on task `id` and `status`. |
| **`TasksListView`** | `components/tasks-list-view.tsx` | **NO CHANGES** | Uses standard `TaskFilters`. Fully compatible with backend query params. |
| **`TaskDetailPage`** | `pages/task-detail-page.tsx` | **NO CHANGES** | Renders subtasks, comments, history, and attachments using the normalized response. |
| **`TaskForm`** | `components/task-form.tsx` | **NO CHANGES** | Emits `CreateTaskDTO` / `UpdateTaskDTO`. Fully validated by NestJS class-validator DTOs. |
| **`TaskComments`** | `components/task-comments.tsx` | **NO CHANGES** | Delegates to `useCommentsQuery`, `useAddComment`, `useDeleteComment`. |
| **`SprintsPage`** | `pages/sprints-page.tsx` | **NO CHANGES** | Uses `useSprintsQuery`. Receives same JSON array with calculated date metrics. |
| **`ContractBuilderForm`**| `src/features/crm/components/...`| **MINIMAL UPDATE** | Replaces the multi-call client-side loop with a single call to `POST /api/tasks/convert-contract`. |

---

# 5. Frontend Service Migration Implementation

In `src/features/tasks/api/tasks.service.ts`:
```typescript
import { apiClient } from "@/lib/api-client";
import type { ApiResponse, PaginatedResponse } from "@/types/api.types";
import type { Task, Sprint, CreateTaskDTO, UpdateTaskDTO, TaskFilters } from "../types/task.types";

export const TaskService = {
  async getTasks(companyId: string, filters?: TaskFilters): Promise<PaginatedResponse<Task>> {
    const res = await apiClient.get<PaginatedResponse<Task>>("/tasks", { params: filters });
    return res.data;
  },

  async getTask(companyId: string, id: string): Promise<ApiResponse<Task>> {
    const res = await apiClient.get<ApiResponse<Task>>(`/tasks/${id}`);
    return res.data;
  },

  async createTask(companyId: string, data: CreateTaskDTO, actor?: any): Promise<ApiResponse<Task>> {
    const res = await apiClient.post<ApiResponse<Task>>("/tasks", { ...data, actor });
    return res.data;
  },

  async updateTask(companyId: string, id: string, data: UpdateTaskDTO, actor?: any): Promise<ApiResponse<Task>> {
    const res = await apiClient.put<ApiResponse<Task>>(`/tasks/${id}`, { ...data, actor });
    return res.data;
  },

  async deleteTask(companyId: string, id: string): Promise<void> {
    await apiClient.delete(`/tasks/${id}`);
  },

  async getSprints(companyId: string): Promise<ApiResponse<Sprint[]>> {
    const res = await apiClient.get<ApiResponse<Sprint[]>>("/sprints");
    return res.data;
  },

  async createSprint(companyId: string, data: Partial<Sprint>): Promise<ApiResponse<Sprint>> {
    const res = await apiClient.post<ApiResponse<Sprint>>("/sprints", data);
    return res.data;
  },

  async updateSprint(companyId: string, id: string, data: Partial<Sprint>): Promise<ApiResponse<Sprint>> {
    const res = await apiClient.put<ApiResponse<Sprint>>(`/sprints/${id}`, data);
    return res.data;
  },
};
```
