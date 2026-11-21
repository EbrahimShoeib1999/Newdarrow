import { apiClient } from "@/lib/api-client";
import type { ApiResponse, PaginatedResponse } from "@/types/api.types";
import { withLogging } from "@/lib/service-utils";
import type {
  Task,
  Sprint,
  CreateTaskDTO,
  UpdateTaskDTO,
  TaskFilters,
} from "../types/task.types";

const SERVICE_NAME = "TaskService";

export interface TaskActor {
  userId: string;
  userName?: string;
}

export const TaskService = {
  async getTasks(
    _companyId: string,
    filters?: TaskFilters
  ): Promise<PaginatedResponse<Task>> {
    return withLogging(SERVICE_NAME, "getTasks", (async () => {
      const res = await apiClient.get<ApiResponse<PaginatedResponse<Task>>>("/tasks", {
        params: filters,
      });

      const envelope = res.data;
      if (envelope?.data && typeof envelope.data === "object" && "data" in envelope.data) {
        return envelope.data as PaginatedResponse<Task>;
      }

      // Fallback in case of raw paginated object
      return (
        (envelope as unknown as PaginatedResponse<Task>) || {
          data: [],
          total: 0,
          page: 1,
          pageSize: 10,
          totalPages: 0,
        }
      );
    })());
  },

  async getTask(_companyId: string, id: string): Promise<ApiResponse<Task>> {
    return withLogging(SERVICE_NAME, "getTask", (async () => {
      const res = await apiClient.get<ApiResponse<Task>>(`/tasks/${id}`);
      return res.data;
    })());
  },

  async createTask(
    _companyId: string,
    data: CreateTaskDTO & { projectId?: string | null },
    actor?: TaskActor
  ): Promise<ApiResponse<Task>> {
    return withLogging(SERVICE_NAME, "createTask", (async () => {
      const payload = {
        ...data,
        actor: actor ? { userId: actor.userId, userName: actor.userName } : undefined,
      };
      const res = await apiClient.post<ApiResponse<Task>>("/tasks", payload);
      return res.data;
    })());
  },

  async updateTask(
    _companyId: string,
    id: string,
    data: UpdateTaskDTO,
    actor?: TaskActor
  ): Promise<ApiResponse<Task>> {
    return withLogging(SERVICE_NAME, "updateTask", (async () => {
      const payload = {
        ...data,
        actor: actor ? { userId: actor.userId, userName: actor.userName } : undefined,
      };
      const res = await apiClient.put<ApiResponse<Task>>(`/tasks/${id}`, payload);
      return res.data;
    })());
  },

  async uploadTaskAttachment(
    _companyId: string,
    file: File,
    taskId?: string
  ): Promise<string> {
    return withLogging(SERVICE_NAME, "uploadTaskAttachment", (async () => {
      if (taskId) {
        const formData = new FormData();
        formData.append("file", file);
        const res = await apiClient.post<ApiResponse<{ url: string }>>(
          `/tasks/${taskId}/attachments`,
          formData,
          {
            headers: { "Content-Type": "multipart/form-data" },
          }
        );
        return res.data.data.url;
      }

      // Base64 fallback for draft task creation
      return new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
    })());
  },

  async deleteTask(_companyId: string, id: string): Promise<void> {
    return withLogging(SERVICE_NAME, "deleteTask", (async () => {
      await apiClient.delete(`/tasks/${id}`);
    })());
  },

  async deleteAllTasks(companyId: string): Promise<void> {
    return withLogging(SERVICE_NAME, "deleteAllTasks", (async () => {
      const paginated = await TaskService.getTasks(companyId, { pageSize: 500 });
      if (paginated?.data?.length) {
        await Promise.all(
          paginated.data.map((task) => TaskService.deleteTask(companyId, task.id))
        );
      }
    })());
  },

  // Sprint Management
  async getSprints(_companyId: string): Promise<ApiResponse<Sprint[]>> {
    return withLogging(SERVICE_NAME, "getSprints", (async () => {
      const res = await apiClient.get<ApiResponse<Sprint[]>>("/sprints");
      return res.data;
    })());
  },

  async createSprint(
    _companyId: string,
    data: Partial<Sprint>
  ): Promise<ApiResponse<Sprint>> {
    return withLogging(SERVICE_NAME, "createSprint", (async () => {
      const res = await apiClient.post<ApiResponse<Sprint>>("/sprints", data);
      return res.data;
    })());
  },

  async updateSprint(
    _companyId: string,
    id: string,
    data: Partial<Sprint>
  ): Promise<ApiResponse<Sprint>> {
    return withLogging(SERVICE_NAME, "updateSprint", (async () => {
      const res = await apiClient.put<ApiResponse<Sprint>>(`/sprints/${id}`, data);
      return res.data;
    })());
  },
};
