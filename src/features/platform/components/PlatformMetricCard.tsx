"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface PlatformMetricCardProps {
  label: string;
  value: React.ReactNode;
  icon: React.ComponentType<{ className?: string }>;
  hint?: string;
  trend?: React.ReactNode;
  loading?: boolean;
  onClick?: () => void;
  className?: string;
}

export function PlatformMetricCard({
  label,
  value,
  icon: Icon,
  hint,
  trend,
  loading = false,
  onClick,
  className,
}: PlatformMetricCardProps) {
  const body = (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      whileHover={onClick ? { y: -2, boxShadow: "var(--shadow-lg)" } : undefined}
      whileTap={onClick ? { scale: 0.98 } : undefined}
      className={cn(
        "rounded-2xl border border-default-200/70 bg-background p-5 shadow-sm transition-all duration-300",
        onClick && "cursor-pointer hover:border-primary/40 hover:shadow-md",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] font-black uppercase tracking-[0.15em] text-muted-foreground">
            {label}
          </p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-black tracking-tight tabular-nums text-foreground">
              {loading ? (
                <span className="skeleton-pulse w-16 h-10 inline-block rounded-md bg-muted" />
              ) : (
                value
              )}
            </span>
          </div>
          {hint && <p className="mt-2 text-xs font-medium text-muted-foreground">{hint}</p>}
        </div>
        <motion.div
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.2, type: "spring", stiffness: 300, damping: 20 }}
          className="rounded-xl bg-primary/10 p-2.5 text-primary"
        >
          <Icon className="h-5 w-5" />
        </motion.div>
      </div>
      {trend && (
        <motion.div
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          {trend}
        </motion.div>
      )}
    </motion.div>
  );

  if (!onClick) return body;

  return (
    <button type="button" onClick={onClick} className={cn("w-full text-start", className)}>
      {body}
    </button>
  );
}

export default PlatformMetricCard;