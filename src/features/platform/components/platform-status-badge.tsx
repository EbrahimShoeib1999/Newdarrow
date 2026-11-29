import * as React from "react";
import { cn } from "@/lib/utils";
import { Badge, type BadgeVariant } from "@/components/ui/badge";

export type PlatformStatusTone =
  | "success"
  | "warning"
  | "danger"
  | "neutral"
  | "primary";

interface PlatformStatusBadgeProps {
  status: string;
  tone?: PlatformStatusTone;
  className?: string;
}

const TONE_MAP: Record<string, BadgeVariant> = {
  ACTIVE: "success",
  SUSPENDED: "warning",
  ARCHIVED: "danger",
  PROVISIONING: "primary",
  PENDING_SETUP: "warning",
  TRIALING: "warning",
  EXPIRED: "danger",
  CANCELLED: "danger",
  PAST_DUE: "warning",
  GRACE_PERIOD: "primary",
  // User directory statuses (membership-derived).
  active: "success",
  suspended: "warning",
  REMOVED: "danger",
};

export function PlatformStatusBadge({
  status,
  tone,
  className,
}: PlatformStatusBadgeProps) {
  const resolved: BadgeVariant =
    tone ?? TONE_MAP[String(status ?? "").toUpperCase()] ?? "neutral";

  return (
    <Badge variant={resolved} dot className={cn("capitalize", className)}>
      {status}
    </Badge>
  );
}

export default PlatformStatusBadge;
