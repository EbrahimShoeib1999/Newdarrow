import * as React from "react";
import { cn } from "@/lib/utils";

export type BadgeVariant =
  | "default"
  | "secondary"
  | "success"
  | "warning"
  | "danger"
  | "destructive"
  | "neutral"
  | "primary"
  | "outline";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  dot?: boolean;
}

function Badge({ className, variant = "default", dot = false, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors",
        variant === "default" && "border-transparent bg-primary/10 text-primary",
        variant === "secondary" && "border-transparent bg-secondary/15 text-secondary",
        variant === "success" && "border-transparent bg-success/15 text-success",
        variant === "warning" && "border-transparent bg-warning/20 text-warning",
        variant === "danger" && "border-transparent bg-danger/15 text-danger",
        variant === "destructive" && "border-transparent bg-danger/15 text-danger",
        variant === "neutral" &&
          "border-default-200 bg-default-100 text-default-600",
        variant === "primary" && "border-transparent bg-primary/10 text-primary",
        variant === "outline" && "border-default-200 text-default-600",
        className,
      )}
      {...props}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
      {props.children}
    </span>
  );
}

export { Badge };
