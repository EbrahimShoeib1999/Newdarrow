import * as React from "react";
import { cn } from "@/lib/utils";

interface PlatformPageHeaderProps {
  title: React.ReactNode;
  description?: string;
  eyebrow?: string;
  actions?: React.ReactNode;
  className?: string;
}

export function PlatformPageHeader({
  title,
  description,
  eyebrow,
  actions,
  className,
}: PlatformPageHeaderProps) {
  return (
    <header className={cn("space-y-3", className)}>
      {eyebrow && (
        <p className="text-[10px] font-black uppercase tracking-[0.3em] text-primary opacity-80">
          {eyebrow}
        </p>
      )}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-black tracking-tight text-start sm:text-3xl lg:text-4xl text-gradient leading-tight">
            {title}
          </h1>
          {description && (
            <p className="mt-2 max-w-2xl text-sm font-medium text-default-500 text-start">
              {description}
            </p>
          )}
        </div>
        {actions && (
          <div className="flex flex-wrap items-center gap-2">{actions}</div>
        )}
      </div>
    </header>
  );
}

export default PlatformPageHeader;
