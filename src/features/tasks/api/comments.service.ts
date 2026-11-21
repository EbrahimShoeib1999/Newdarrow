import { apiClient } from "@/lib/api-client";
import type { ApiResponse } from "@/types/api.types";
import { withLogging } from "@/lib/service-utils";
import type { Comment } from "../types/task.types";

const SERVICE_NAME = "CommentService";

export const CommentService = {
  async getComments(
    _companyId: string,
    taskId: string
  ): Promise<ApiResponse<Comment[]>> {
    return withLogging(SERVICE_NAME, "getComments", (async () => {
      const res = await apiClient.get<ApiResponse<Comment[]>>(`/tasks/${taskId}/comments`);
      return res.data;
    })());
  },

  async addComment(
    _companyId: string,
    taskId: string,
    content: string
  ): Promise<ApiResponse<Comment>> {
    return withLogging(SERVICE_NAME, "addComment", (async () => {
      const res = await apiClient.post<ApiResponse<Comment>>(`/tasks/${taskId}/comments`, {
        content,
      });
      return res.data;
    })());
  },

  async updateComment(
    _companyId: string,
    _taskId: string,
    commentId: string,
    content: string
  ): Promise<ApiResponse<Comment>> {
    return withLogging(SERVICE_NAME, "updateComment", (async () => {
      const res = await apiClient.put<ApiResponse<Comment>>(`/tasks/comments/${commentId}`, {
        content,
      });
      return res.data;
    })());
  },

  async deleteComment(
    _companyId: string,
    _taskId: string,
    commentId: string
  ): Promise<ApiResponse<null>> {
    return withLogging(SERVICE_NAME, "deleteComment", (async () => {
      const res = await apiClient.delete<ApiResponse<null>>(`/tasks/comments/${commentId}`);
      return res.data;
    })());
  },
};
