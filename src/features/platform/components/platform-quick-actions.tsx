import * as React from "react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

interface PlatformQuickActionsProps {
  actions: {
    label: string;
    to: string;
    variant?: "default" | "outline";
    icon?: React.ComponentType<{ className?: string }>;
  }[];
  className?: string;
}

export function PlatformQuickActions({
  actions,
  className,
}: PlatformQuickActionsProps) {
  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      {actions.map((action) => {
        const Icon = action.icon;
        return (
          <Link key={`${action.to}-${action.label}`} to={action.to}>
            <button
              type="button"
              className={cn(
                "inline-flex h-9 items-center gap-2 rounded-md border border-default-200 bg-background px-3 text-sm font-medium text-foreground shadow-sm transition-colors hover:bg-default-100",
              )}
            >
              {Icon && <Icon className="h-4 w-4 text-primary" />}
              {action.label}
            </button>
          </Link>
        );
      })}
    </div>
  );
}

export default PlatformQuickActions;
