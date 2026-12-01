"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { ChevronRight, LayoutDashboard, Building2, Users, Tags, Repeat, Boxes, Power, ShieldAlert, History, ClipboardCheck, FileText, Gauge, HeartPulse, UserCog, MonitorSmartphone, VenetianMask, Gift, Bell, ShieldCheck, Cog } from "lucide-react";
import { Separator } from "@/components/ui/separator";

interface BreadcrumbItem {
  label: string;
  href?: string;
  icon?: React.ComponentType<{ className?: string }>;
}

const routeToBreadcrumb: Record<string, BreadcrumbItem> = {
  "/platform": { label: "Dashboard", href: "/platform", icon: LayoutDashboard },
  "/platform/companies": { label: "Companies & Tenants", href: "/platform/companies", icon: Building2 },
  "/platform/companies/": { label: "Company Detail", icon: Building2 },
  "/platform/users": { label: "Global User Directory", href: "/platform/users", icon: Users },
  "/platform/plans": { label: "Plans Management", href: "/platform/plans", icon: Tags },
  "/platform/subscriptions": { label: "Subscriptions", href: "/platform/subscriptions", icon: Repeat },
  "/platform/trials": { label: "Trial Management", href: "/platform/trials", icon: Gift },
  "/platform/invoices": { label: "Invoices", href: "/platform/invoices", icon: FileText },
  "/platform/usage": { label: "Usage & Quotas", href: "/platform/usage", icon: Gauge },
  "/platform/modules": { label: "Module Catalog", href: "/platform/modules", icon: Boxes },
  "/platform/company-modules": { label: "Company Module Activation", href: "/platform/company-modules", icon: Power },
  "/platform/overrides": { label: "Platform Module Overrides", href: "/platform/overrides", icon: ShieldAlert },
  "/platform/audit": { label: "Audit Trail", href: "/platform/audit", icon: History },
  "/platform/impersonation": { label: "Impersonation", href: "/platform/impersonation", icon: VenetianMask },
  "/platform/onboarding": { label: "Onboarding", href: "/platform/onboarding", icon: ClipboardCheck },
  "/platform/health": { label: "Platform Health", href: "/platform/health", icon: HeartPulse },
  "/platform/jobs": { label: "Background Jobs", href: "/platform/jobs", icon: Cog },
  "/platform/notifications": { label: "Notifications", href: "/platform/notifications", icon: Bell },
  "/platform/staff": { label: "Platform Staff", href: "/platform/staff", icon: UserCog },
  "/platform/sessions": { label: "Sessions", href: "/platform/sessions", icon: MonitorSmartphone },
  "/platform/roles": { label: "Roles & Permissions", href: "/platform/roles", icon: ShieldCheck },
};

function getBreadcrumbs(pathname: string, t: (key: string) => string): Array<{ label: string; href?: string; icon?: React.ComponentType<{ className?: string }> }> {
  const segments = pathname.split("/").filter(Boolean);
  
  if (segments.length === 0 || (segments.length === 1 && segments[0] === "platform")) {
    return [
      { label: t("nav.dashboard"), href: "/platform", icon: LayoutDashboard },
    ];
  }

  const breadcrumbs: Array<{ label: string; href?: string; icon?: React.ComponentType<{ className?: string }> }> = [
    { label: t("nav.dashboard"), href: "/platform", icon: LayoutDashboard },
  ];

  let currentPath = "";
  for (let i = 1; i < segments.length; i++) {
    currentPath = "/" + segments.slice(0, i + 1).join("/");
    const breadcrumb = routeToBreadcrumb[currentPath];
    if (breadcrumb) {
      breadcrumbs.push({
        label: breadcrumb.label,
        href: breadcrumb.href,
        icon: breadcrumb.icon,
      });
    } else if (i === segments.length - 1) {
      // Dynamic route (like company detail)
      breadcrumbs.push({
        label: segments[i],
      });
    }
  }

  return breadcrumbs;
}

export function PlatformBreadcrumbs() {
  const location = useLocation();
  const { t } = useTranslation("platform");
  const breadcrumbs = getBreadcrumbs(location.pathname, t);

  if (breadcrumbs.length <= 1) return null;

  return (
    <motion.nav
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className="mb-6"
      aria-label="Breadcrumb"
    >
      <ol className="flex items-center gap-1.5 text-sm" role="list">
        {breadcrumbs.map((item, index) => (
          <li key={item.href ?? index} className="flex items-center gap-1.5">
            {index > 0 && (
              <motion.span
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: index * 0.05 }}
                className="text-muted-foreground"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </motion.span>
            )}
            {item.href ? (
              <a
                href={item.href}
                className={cn(
                  "flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-medium transition-all duration-200",
                  "text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60",
                )}
              >
                {item.icon && <item.icon className="h-3.5 w-3.5" />}
                <span>{item.label}</span>
              </a>
            ) : (
              <span className={cn("flex items-center gap-1.5 px-2 py-1.5 text-sm font-medium", "text-foreground")}>
                {item.icon && <item.icon className="h-3.5 w-3.5 text-primary" />}
                <span>{item.label}</span>
              </span>
            )}
          </li>
        ))}
      </ol>
    </motion.nav>
  );
}

export default PlatformBreadcrumbs;