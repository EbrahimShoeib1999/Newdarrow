"use client";

import * as React from "react";
import { motion, HTMLMotionProps } from "framer-motion";
import { cn } from "@/lib/utils";

interface PlatformCardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "elevated" | "outlined" | "ghost";
  padding?: "none" | "sm" | "md" | "lg";
  hover?: boolean;
  onClick?: () => void;
}

const variantStyles = {
  default: "border border-default-200/70 bg-background shadow-sm",
  elevated: "border border-default-200/50 bg-background shadow-lg",
  outlined: "border-2 border-default-200 bg-transparent",
  ghost: "border-transparent bg-transparent",
};

const paddingStyles = {
  none: "p-0",
  sm: "p-4",
  md: "p-5",
  lg: "p-6",
};

interface PlatformCardRef extends HTMLDivElement {}

export const PlatformCard = React.forwardRef<PlatformCardRef, PlatformCardProps>(
  ({ className, variant = "default", padding = "md", hover = false, onClick, children, ...props }, ref) => {
    const Component = onClick ? "button" : "div";

    return (
      <motion.div
        ref={ref as React.Ref<motion.div>}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        whileHover={hover && !onClick ? { y: -2, boxShadow: "var(--shadow-lg)" } : undefined}
        whileTap={onClick ? { scale: 0.98 } : undefined}
        className={cn(
          "rounded-2xl transition-all duration-200 ease-out",
          variantStyles[variant],
          paddingStyles[padding],
          onClick && "cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60",
          props.className,
        )}
        {...props}
      >
        {children}
      </motion.div>
    );
  }
);

PlatformCard.displayName = "PlatformCard";

interface PlatformCardHeaderProps extends React.HTMLAttributes<HTMLDivElement> {}

export const PlatformCardHeader = React.forwardRef<HTMLDivElement, PlatformCardHeaderProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <motion.div
        ref={ref}
        initial={{ opacity: 0, y: -4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className={cn("flex flex-col gap-1.5", className)}
        {...props}
      >
        {children}
      </motion.div>
    );
  }
);

PlatformCardHeader.displayName = "PlatformCardHeader";

interface PlatformCardTitleProps extends React.HTMLAttributes<HTMLHeadingElement> {}

export const PlatformCardTitle = React.forwardRef<HTMLHeadingElement, PlatformCardTitleProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <motion.h3
        ref={ref}
        initial={{ opacity: 0, x: -4 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.2 }}
        className={cn("text-base font-bold tracking-tight", className)}
        {...props}
      >
        {children}
      </motion.h3>
    );
  }
);

PlatformCardTitle.displayName = "PlatformCardTitle";

interface PlatformCardDescriptionProps extends React.HTMLAttributes<HTMLParagraphElement> {}

export const PlatformCardDescription = React.forwardRef<HTMLParagraphElement, PlatformCardDescriptionProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <motion.p
        ref={ref}
        initial={{ opacity: 0, x: -4 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.2, delay: 0.05 }}
        className={cn("text-sm font-medium text-muted-foreground", className)}
        {...props}
      >
        {children}
      </motion.p>
    );
  }
);

PlatformCardDescription.displayName = "PlatformCardDescription";

interface PlatformCardContentProps extends React.HTMLAttributes<HTMLDivElement> {}

export const PlatformCardContent = React.forwardRef<HTMLDivElement, PlatformCardContentProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <motion.div
        ref={ref}
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, delay: 0.1 }}
        className={cn("pt-0", className)}
        {...props}
      >
        {children}
      </motion.div>
    );
  }
);

PlatformCardContent.displayName = "PlatformCardContent";

interface PlatformCardFooterProps extends React.HTMLAttributes<HTMLDivElement> {}

export const PlatformCardFooter = React.forwardRef<HTMLDivElement, PlatformCardFooterProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <motion.div
        ref={ref}
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, delay: 0.15 }}
        className={cn("flex items-center gap-2 border-t border-default-200/50 pt-4", className)}
        {...props}
      >
        {children}
      </motion.div>
    );
  }
);

PlatformCardFooter.displayName = "PlatformCardFooter";

export const PlatformCardAction = ({ children, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) => {
  return (
    <motion.button
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-all duration-200",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60",
        props.className,
      )}
      {...props}
    >
      {children}
    </motion.button>
  );
};