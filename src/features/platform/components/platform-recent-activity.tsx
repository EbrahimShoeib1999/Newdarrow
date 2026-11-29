import * as React from "react";
import { Activity } from "lucide-react";
import { cn } from "@/lib/utils";

interface PlatformRecentActivityProps {
  items: {
    id: string;
    action: string;
    actorEmail?: string;
    actorId?: string;
    targetEntity?: string | null;
    targetId?: string | null;
    targetTenant?: string | null;
    details?: Record<string, unknown> | null;
    timestamp: string;
  }[];
  onSelect?: (item: { id: string; action: string }) => void;
  className?: string;
}

function formatTimestamp(timestamp: string): string {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return "—";
  const diffMs = Date.now() - date.getTime();
  const minutes = Math.floor(diffMs / (60 * 1000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return date.toLocaleDateString();
}

export function PlatformRecentActivity({
  items,
  onSelect,
  className,
}: PlatformRecentActivityProps) {
  if (items.length === 0) {
    return (
      <p className="text-sm font-medium text-default-500">
        No administrative activity recorded yet.
      </p>
    );
  }

  return (
    <ul className={cn("divide-y divide-default-100", className)}>
      {items.map((item) => (
        <li
          key={item.id}
          className="flex items-center justify-between gap-3 py-2.5"
        >
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Activity className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{item.action}</p>
              <p className="truncate text-xs text-default-500">
                {item.actorEmail ?? item.actorId ?? "System"} ·{" "}
                {item.targetEntity ?? "Platform"}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <span className="text-xs font-medium text-default-400">
              {formatTimestamp(item.timestamp)}
            </span>
            {onSelect && (
              <button
                type="button"
                onClick={() => onSelect(item)}
                className="text-xs font-semibold text-primary hover:underline"
              >
                View
              </button>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

export default PlatformRecentActivity;
