import apiClient from "@/lib/api-client";
import type { ApiResponse } from "@/types/api.types";
import { withLogging } from "@/lib/service-utils";

export interface AuditLogEntry {
  id: string;
  actorUid: string;
  actorEmail?: string;
  action: string;
  targetEntity: string;
  targetId?: string;
  companyId?: string;
  timestamp: string;
  details?: Record<string, unknown>;
  result: "SUCCESS" | "FAILURE" | "DENIED";
}

const SERVICE_NAME = "AuditLogService";

export const AuditLogService = {
  /**
   * Record an audit entry via the NestJS backend (POST /audit).
   * The backend derives companyId and actorUserId from the authenticated token,
   * applies sensitive-field redaction, and persists to PostgreSQL.
   */
  async record(entry: Omit<AuditLogEntry, "id" | "timestamp">): Promise<void> {
    return withLogging(SERVICE_NAME, "record", (async () => {
      await apiClient.post<ApiResponse<unknown>>("/audit", {
        action: entry.action,
        resourceType: entry.targetEntity,
        resourceId: entry.targetId,
        after: entry.details ?? undefined,
      });
      // companyId / actorUserId are intentionally NOT sent — the backend derives
      // them from the authenticated session and rejects client-supplied values.
    })());
  },

  async listRecent(maxEntries: number = 50): Promise<AuditLogEntry[]> {
    return withLogging(SERVICE_NAME, "listRecent", (async () => {
      const response = await apiClient.get<ApiResponse<{ items: any[] }>>("/platform/audit", {
        params: { page: 1, limit: maxEntries },
      });
      return (response.data.data?.items ?? []).map((entry) => ({
        id: entry.id,
        actorUid: entry.actorId,
        actorEmail: entry.actorEmail,
        action: entry.action,
        targetEntity: entry.targetEntity ?? "platform",
        targetId: entry.targetId ?? undefined,
        companyId: entry.targetTenant ?? undefined,
        timestamp: entry.timestamp,
        details: entry.details ?? undefined,
        result: "SUCCESS",
      }));
    })());
  },
};