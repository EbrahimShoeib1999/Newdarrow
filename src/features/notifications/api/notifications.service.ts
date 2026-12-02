import { apiClient } from "@/lib/api-client";
import type { ApiResponse } from "@/types/api.types";
import type { AppNotification, CreateNotificationDTO, NotificationType } from "../types/notification.types";

interface BackendNotification {
  id: string;
  userId: string;
  type: string;
  title: string;
  body: string;
  entityType?: string | null;
  entityId?: string | null;
  read: boolean;
  createdAt: string;
  updatedAt?: string;
}

function mapBackend(b: BackendNotification): AppNotification {
  return {
    id: b.id,
    userId: b.userId,
    title: b.title || "",
    message: b.body || "",
    type: (b.type?.toLowerCase() as NotificationType) || "general",
    isRead: Boolean(b.read),
    // The backend persists the navigation target in entityId; the frontend
    // exposes it as `link` so existing consumers (navigate / http) keep working.
    link: b.entityId ?? undefined,
    createdAt: b.createdAt ? new Date(b.createdAt).toISOString() : new Date().toISOString(),
  };
}

export const NotificationsService = {
  /** Fetch recent notifications for a user (NestJS). */
  async getNotifications(_companyId: string, _userId: string): Promise<AppNotification[]> {
    const res = await apiClient.get<ApiResponse<BackendNotification[]>>("/crm/notifications");
    const list = Array.isArray(res.data?.data) ? res.data.data : [];
    return list
      .map(mapBackend)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  /**
   * Subscribe to notification updates. The backend exposes REST (no WebSocket
   * yet), so this is a lightweight polling shim that returns an unsubscribe
   * function — preserving the previous onSnapshot contract without Firebase.
   */
  subscribeToNotifications(
    _companyId: string,
    userId: string,
    callback: (notifications: AppNotification[]) => void,
    intervalMs = 30000
  ) {
    let stopped = false;
    const tick = async () => {
      if (stopped) return;
      try {
        const list = await this.getNotifications(_companyId, userId);
        if (!stopped) callback(list);
      } catch {
        /* transient errors are ignored; next tick retries */
      }
    };
    void tick();
    const timer = setInterval(tick, intervalMs);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  },

  /** Create a new notification (NestJS). `link` is persisted as entityId. */
  async createNotification(_companyId: string, data: CreateNotificationDTO): Promise<void> {
    await apiClient.post<ApiResponse<BackendNotification>>("/crm/notifications", {
      userId: data.userId,
      type: data.type,
      title: data.title,
      body: data.message,
      entityId: data.link,
    });
  },

  /** Mark a notification as read (NestJS). */
  async markAsRead(_companyId: string, notificationId: string): Promise<void> {
    await apiClient.patch<ApiResponse<BackendNotification>>(
      `/crm/notifications/${notificationId}/read`
    );
  },

  /** Mark all notifications as read for a user (NestJS). */
  async markAllAsRead(_companyId: string, _userId: string): Promise<void> {
    await apiClient.post<ApiResponse<{ count: number; success: boolean }>>(
      "/crm/notifications/mark-all-read"
    );
  },
};