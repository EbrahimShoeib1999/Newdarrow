import { apiClient } from "@/lib/api-client";
import type { ApiResponse } from "@/types/api.types";
import { NotificationsService } from "./notifications.service";
import { canApproveDocuments } from "@/lib/permissions/document-approval";
import type { UserRole } from "@/features/auth/types/auth.types";

export type ApprovalDocumentKind = "quotation" | "contract" | "invoice";

const LINKS: Record<ApprovalDocumentKind, string> = {
  quotation: "/crm/quotations",
  contract: "/crm/contracts",
  invoice: "/billing/invoices",
};

interface CompanyUser {
  id: string;
  role: UserRole;
}

/**
 * Pings admins, managers, and super admins (except the creator) that a
 * document is waiting for their approval before print/send.
 * Recipients are resolved from the NestJS users API (tenant-scoped), not Firestore.
 */
export async function notifyDocumentApprovers(input: {
  companyId: string;
  senderId: string;
  senderName: string;
  kind: ApprovalDocumentKind;
  title: string;
}): Promise<void> {
  const res = await apiClient.get<ApiResponse<CompanyUser[]>>("/users");
  const users = Array.isArray(res.data?.data) ? res.data.data : [];

  const recipients = users.filter(
    (user) => user.id !== input.senderId && canApproveDocuments(user.role)
  );

  if (!recipients.length) return;

  await Promise.allSettled(
    recipients.map((user) =>
      NotificationsService.createNotification(input.companyId, {
        userId: user.id,
        type: "document_approval",
        title: input.senderName,
        message: input.title,
        link: LINKS[input.kind],
      })
    )
  );
}