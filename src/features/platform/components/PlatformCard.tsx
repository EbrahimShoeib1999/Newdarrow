"use client";

import * as React from "react";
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
    return (
      <div
        ref={ref}
        onClick={onClick}
        className={cn(
          "rounded-2xl transition-all duration-200 ease-out",
          variantStyles[variant],
          paddingStyles[padding],
          hover && "hover:-translate-y-0.5 hover:shadow-lg",
          onClick && "cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60",
          className,
        )}
        {...props}
      >
        {children}
      </div>
    );
  }
);

PlatformCard.displayName = "PlatformCard";

interface PlatformCardHeaderProps extends React.HTMLAttributes<HTMLDivElement> {}

export const PlatformCardHeader = React.forwardRef<HTMLDivElement, PlatformCardHeaderProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <div ref={ref} className={cn("flex flex-col gap-1.5", className)} {...props}>
        {children}
      </div>
    );
  }
);

PlatformCardHeader.displayName = "PlatformCardHeader";

interface PlatformCardTitleProps extends React.HTMLAttributes<HTMLHeadingElement> {}

export const PlatformCardTitle = React.forwardRef<HTMLHeadingElement, PlatformCardTitleProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <h3 ref={ref} className={cn("text-base font-bold tracking-tight", className)} {...props}>
        {children}
      </h3>
    );
  }
);

PlatformCardTitle.displayName = "PlatformCardTitle";

interface PlatformCardDescriptionProps extends React.HTMLAttributes<HTMLParagraphElement> {}

export const PlatformCardDescription = React.forwardRef<HTMLParagraphElement, PlatformCardDescriptionProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <p ref={ref} className={cn("text-sm font-medium text-muted-foreground", className)} {...props}>
        {children}
      </p>
    );
  }
);

PlatformCardDescription.displayName = "PlatformCardDescription";

interface PlatformCardContentProps extends React.HTMLAttributes<HTMLDivElement> {}

export const PlatformCardContent = React.forwardRef<HTMLDivElement, PlatformCardContentProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <div ref={ref} className={cn("pt-0", className)} {...props}>
        {children}
      </div>
    );
  }
);

PlatformCardContent.displayName = "PlatformCardContent";

interface PlatformCardFooterProps extends React.HTMLAttributes<HTMLDivElement> {}

export const PlatformCardFooter = React.forwardRef<HTMLDivElement, PlatformCardFooterProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn("flex items-center gap-2 border-t border-default-200/50 pt-4", className)}
        {...props}
      >
        {children}
      </div>
    );
  }
);

PlatformCardFooter.displayName = "PlatformCardFooter";

export const PlatformCardAction = ({ children, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) => {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-all duration-200",
        "hover:scale-[1.02] active:scale-[0.98]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60",
        props.className,
      )}
      {...props}
    >
      {children}
    </button>
  );
};