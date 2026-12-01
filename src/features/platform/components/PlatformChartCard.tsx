"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { PlatformCard, PlatformCardHeader, PlatformCardTitle, PlatformCardDescription, PlatformCardContent } from "./PlatformCard";

interface PlatformChartCardProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export function PlatformChartCard({
  title,
  description,
  action,
  children,
  className,
}: PlatformChartCardProps) {
  return (
    <PlatformCard variant="default" padding="none" className={cn("overflow-hidden", className)}>
      <PlatformCardHeader className="flex flex-row items-start justify-between gap-2 p-5 border-b border-default-200/50">
        <div className="space-y-1.5 min-w-0">
          <PlatformCardTitle>{title}</PlatformCardTitle>
          {description && <PlatformCardDescription>{description}</PlatformCardDescription>}
        </div>
        {action && (
          <motion.div
            initial={{ opacity: 0, x: 4 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
          >
            {action}
          </motion.div>
        )}
      </PlatformCardHeader>
      <PlatformCardContent className="p-5">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        >
          {children}
        </motion.div>
      </PlatformCardContent>
    </PlatformCard>
  );
}

export default PlatformChartCard;