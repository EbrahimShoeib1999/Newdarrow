import * as React from "react";
import { cn } from "@/lib/utils";

interface PlatformMetricCardProps {
  label: string;
  value: React.ReactNode;
  icon: React.ComponentType<{ className?: string }>;
  hint?: string;
  trend?: React.ReactNode;
  loading?: boolean;
  onPress?: () => void;
  className?: string;
}

export function PlatformMetricCard({
  label,
  value,
  icon: Icon,
  hint,
  trend,
  loading = false,
  onPress,
  className,
}: PlatformMetricCardProps) {
  const body = (
    <div
      className={cn(
        "rounded-xl border border-default-200/70 bg-background p-5 shadow-sm transition-all duration-300",
        onPress && "hover:border-primary/40 hover:shadow-md",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] font-black uppercase tracking-[0.15em] text-default-400">
            {label}
          </p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-black tracking-tight tabular-nums">
              {loading ? "—" : value}
            </span>
          </div>
          {hint && <p className="mt-2 text-xs font-medium text-default-500">{hint}</p>}
        </div>
        <div className="rounded-xl bg-primary/10 p-2.5 text-primary">
          <Icon className="h-5 w-5" />
        </div>
      </div>
      {trend && <div className="mt-3">{trend}</div>}
    </div>
  );

  if (!onPress) return body;

  return (
    <button type="button" onClick={onPress} className={cn("w-full text-start", className)}>
      {body}
    </button>
  );
}

export default PlatformMetricCard;
