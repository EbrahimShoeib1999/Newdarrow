import * as React from "react";
import { PackageOpen, RefreshCw, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface PlatformEmptyStateProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export function PlatformEmptyState({
  title,
  description,
  action,
  className,
}: PlatformEmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-default-200 bg-default-50/50 px-6 py-12 text-center",
        className,
      )}
    >
      <div className="rounded-full bg-default-100 p-3 text-default-400">
        <PackageOpen className="h-5 w-5" />
      </div>
      <p className="text-sm font-semibold text-foreground">{title}</p>
      {description && (
        <p className="max-w-md text-xs font-medium text-default-500">{description}</p>
      )}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

interface PlatformErrorStateProps {
  title?: string;
  description?: string;
  onRetry?: () => void;
  className?: string;
}

export function PlatformErrorState({
  title = "Unable to load data",
  description = "We could not load the requested platform data. Retry to continue.",
  onRetry,
  className,
}: PlatformErrorStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-xl border border-danger/30 bg-danger/5 px-6 py-12 text-center",
        className,
      )}
    >
      <div className="rounded-full bg-danger/10 p-3 text-danger">
        <TriangleAlert className="h-5 w-5" />
      </div>
      <p className="text-sm font-semibold text-foreground">{title}</p>
      <p className="max-w-md text-xs font-medium text-default-500">{description}</p>
      {onRetry && (
        <Button size="sm" variant="outline" onClick={onRetry}>
          <RefreshCw className="mr-2 h-4 w-4" />
          Retry
        </Button>
      )}
    </div>
  );
}

export default PlatformEmptyState;
