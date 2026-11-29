import {
  doc,
  setDoc,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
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
  async record(entry: Omit<AuditLogEntry, "id" | "timestamp">): Promise<void> {
    return withLogging(SERVICE_NAME, "record", (async () => {
      const logId = `audit_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
      const logRef = doc(db, "audit_logs", logId);

      const payload = {
        ...entry,
        timestamp: new Date().toISOString(),
        createdAt: serverTimestamp(),
      };

      await setDoc(logRef, payload);

      if (entry.companyId) {
        try {
          const compLogRef = doc(db, "companies", entry.companyId, "audit_logs", logId);
          await setDoc(compLogRef, payload);
        } catch {
          // company-specific log best-effort mirror
        }
      }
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

