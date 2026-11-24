import emailjs from "@emailjs/browser";
import type { Task } from "../types/task.types";
import { NotificationsService } from "@/features/notifications/api/notifications.service";
import type { NotificationType } from "@/features/notifications/types/notification.types";
import { apiClient } from "@/lib/api-client";
import type { NotificationType } from "@/features/notifications/types/notification.types";

export const TaskNotificationService = {
  /**
   * Send an email notification when a task is updated or created.
   * 
   * @param task The task that was modified
   * @param companyId The company ID
   * @param updateType "created" | "updated" | "assigned"
   * @param currentUserEmail The email of the person making the change (to avoid emailing them)
   */
  async notifyTaskChange(
    task: Task | { id: string; title?: string; assigneeId?: string | null; reporterId?: string; [key: string]: any },
    companyId: string,
    updateType: "created" | "updated" | "assigned",
    currentUserEmail?: string
  ): Promise<void> {
    try {
      const usersToNotify = new Map<string, string>(); // userId -> email

      const serviceId = import.meta.env.VITE_EMAILJS_SERVICE_ID as string;
      const templateId = (import.meta.env.VITE_EMAILJS_TASK_TEMPLATE_ID as string) || (import.meta.env.VITE_EMAILJS_TEMPLATE_ID as string);
      const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY as string;

      const taskLink = `/tasks/${task.id}`;
      const taskTitle = task.title || "Untitled Task";
      const actionBy = currentUserEmail || "Someone";
      const notifType: NotificationType = `task_${updateType}` as NotificationType;

      // 1. Get reporter (owner) email via backend API (replaces Firestore getDoc)
      if (task.reporterId) {
        const { data: reporter } = await apiClient.get(`/api/crm/notifications/user-info?userId=${task.reporterId}&companyId=${companyId}`);
        if (reporter?.user?.email) {
          usersToNotify.set(task.reporterId, reporter.user.email);
        }
      }

      // 2. Get assignee email via backend API (replaces Firestore getDoc)
      if (task.assigneeId) {
        const { data: assignee } = await apiClient.get(`/api/crm/notifications/user-info?userId=${task.assigneeId}&companyId=${companyId}`);
        if (assignee?.user?.email) {
          usersToNotify.set(task.assigneeId, assignee.user.email);
        }
      }

      // 3. Get admin emails via backend API (replaces Firestore query)
      const { data: admins } = await apiClient.get(`/api/crm/notifications/admins?companyId=${companyId}`);
      admins.forEach((admin: { id: string; email: string }) => {
        if (admin.email) {
          usersToNotify.set(admin.id, admin.email);
        }
      });

      // 4. Remove the person making the change (preserved logic)
      if (currentUserEmail) {
        console.log(`[TaskNotification] Current user is ${currentUserEmail}. (Filter disabled for testing)`);
        // for (const [userId, email] of usersToNotify.entries()) {
        //   if (email === currentUserEmail) {
        //     usersToNotify.delete(userId);
        //   }
        // }
      }

      console.log(`[TaskNotification] Will notify users:`, Array.from(usersToNotify.entries()));

      if (usersToNotify.size === 0) {
        console.warn("[TaskNotification] No valid recipients found to notify.");
        return; // No one to notify
      }

      // 5. Send In-App Notifications via NestJS backend API (replaces NotificationsService.createNotification)
      //    The backend creates the notification in PostgreSQL and validates company membership
      const inAppPromises = Array.from(usersToNotify.keys()).map((userId) => {
        return apiClient.post(`/api/crm/notifications/create`, {
          userId,
          type: notifType,
          title: `Task ${updateType}`,
          body: `The task "${taskTitle}" was ${updateType} by ${actionBy}.`,
          link: taskLink,
        }).catch((err) =>
          console.error(`[TaskNotification] Failed to create in-app notification for ${userId}`, err)
        );
      });
      await Promise.allSettled(inAppPromises);

      // 6. Send EmailJS Emails (preserved as-is, still uses collected emails)
      if (serviceId && templateId && publicKey) {
        const emailPromises = Array.from(usersToNotify.values()).map((email) => {
          return emailjs.send(
            serviceId,
            templateId,
            {
              to_email: email,
              task_title: taskTitle,
              update_type: updateType,
              action_by: actionBy,
              task_id: task.id,
              task_link: window.location.origin + taskLink,
            },
            { publicKey }
          ).catch((err) => {
            console.error(`[TaskNotification] Failed to send email to ${email}`, err);
          });
        });
        await Promise.allSettled(emailPromises);
      } else {
        console.warn("[TaskNotification] Skipping EmailJS because env variables are missing.");
      }
    } catch (error) {
      console.error("[TaskNotification] Error in notifyTaskChange:", error);
    }
  },
};