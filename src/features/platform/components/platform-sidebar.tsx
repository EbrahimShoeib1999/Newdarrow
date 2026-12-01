import { useEffect, useMemo, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Tooltip } from "@heroui/react";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Building2,
  Users,
  Tags,
  Repeat,
  Boxes,
  Power,
  ShieldAlert,
  History,
  ChevronDown,
  ClipboardCheck,
  FileText,
  Gauge,
  HeartPulse,
  UserCog,
  MonitorSmartphone,
  VenetianMask,
  Gift,
  Bell,
  ShieldCheck,
  Cog,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

interface NavItem {
  to: string;
  labelKey: string;
  icon: LucideIcon;
  end?: boolean;
}

interface NavGroup {
  id: string;
  labelKey: string;
  items: NavItem[];
}

export const PLATFORM_NAV_GROUPS: NavGroup[] = [
  {
    id: "overview",
    labelKey: "nav.group.overview",
    items: [{ to: "/platform", labelKey: "nav.dashboard", icon: LayoutDashboard, end: true }],
  },
  {
    id: "tenants",
    labelKey: "nav.group.tenants",
    items: [
      { to: "/platform/companies", labelKey: "nav.companies", icon: Building2 },
      { to: "/platform/users", labelKey: "nav.users", icon: Users },
    ],
  },
  {
    id: "commercial",
    labelKey: "nav.group.commercial",
    items: [
      { to: "/platform/plans", labelKey: "nav.plans", icon: Tags },
      { to: "/platform/subscriptions", labelKey: "nav.subscriptions", icon: Repeat },
      { to: "/platform/trials", labelKey: "nav.trials", icon: Gift },
      { to: "/platform/invoices", labelKey: "nav.invoices", icon: FileText },
      { to: "/platform/usage", labelKey: "nav.usage", icon: Gauge },
    ],
  },
  {
    id: "configuration",
    labelKey: "nav.group.configuration",
    items: [
      { to: "/platform/modules", labelKey: "nav.modules", icon: Boxes },
      { to: "/platform/company-modules", labelKey: "nav.companyModules", icon: Power },
      { to: "/platform/overrides", labelKey: "nav.overrides", icon: ShieldAlert },
    ],
  },
  {
    id: "team",
    labelKey: "nav.group.team",
    items: [
      { to: "/platform/staff", labelKey: "nav.staff", icon: UserCog },
      { to: "/platform/roles", labelKey: "nav.roles", icon: ShieldCheck },
      { to: "/platform/sessions", labelKey: "nav.sessions", icon: MonitorSmartphone },
    ],
  },
  {
    id: "operations",
    labelKey: "nav.group.operations",
    items: [
      { to: "/platform/onboarding", labelKey: "nav.onboarding", icon: ClipboardCheck },
      { to: "/platform/health", labelKey: "nav.health", icon: HeartPulse },
      { to: "/platform/jobs", labelKey: "nav.jobs", icon: Cog },
      { to: "/platform/notifications", labelKey: "nav.notifications", icon: Bell },
    ],
  },
  {
    id: "governance",
    labelKey: "nav.group.governance",
    items: [
      { to: "/platform/audit", labelKey: "nav.audit", icon: History },
      { to: "/platform/impersonation", labelKey: "nav.impersonation", icon: VenetianMask },
    ],
  },
];

export function isPlatformNavActive(pathname: string, to: string, end?: boolean) {
  if (end) return pathname === to;
  if (to === "/platform") return pathname === to || pathname.startsWith("/platform/");
  return pathname === to || pathname.startsWith(`${to}/`);
}

/** The group that owns the current route, so its section stays expanded. */
function activeGroupId(pathname: string): string | null {
  for (const group of PLATFORM_NAV_GROUPS) {
    if (group.items.some((item) => isPlatformNavActive(pathname, item.to, item.end))) {
      return group.id;
    }
  }
  return null;
}

interface PlatformSidebarNavProps {
  collapsed?: boolean;
  onNavigate?: () => void;
}

export function PlatformSidebarNav({ collapsed, onNavigate }: PlatformSidebarNavProps) {
  const { t } = useTranslation("platform");
  const location = useLocation();

  // Independent per-group collapse state (default: expanded).
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  // Keep the group that owns the active route expanded as the user navigates,
  // so the current page is always visible without a detour to the dashboard.
  useEffect(() => {
    const id = activeGroupId(location.pathname);
    if (id) {
      setCollapsedGroups((prev) => (prev[id] ? { ...prev, [id]: false } : prev));
    }
  }, [location.pathname]);

  const toggleGroup = (id: string) =>
    setCollapsedGroups((prev) => ({ ...prev, [id]: !prev[id] }));

  const groups = useMemo(() => PLATFORM_NAV_GROUPS, []);

  // ---- Collapsed rail: icon-only with tooltips ----------------------------
  if (collapsed) {
    return (
      <nav aria-label={t("title")} className="flex flex-col gap-2 p-2">
        {groups.map((group, gi) => (
          <div key={group.id} className="flex flex-col gap-1">
            {gi > 0 && <div className="mx-auto my-1 h-px w-8 bg-default-200/70" />}
            {group.items.map((item) => {
              const Icon = item.icon;
              const label = t(item.labelKey);
              return (
                <Tooltip key={item.to} content={label} placement="right" delay={150}>
                  <span className="inline-flex">
                    <NavLink
                      to={item.to}
                      end={item.end}
                      onClick={onNavigate}
                      aria-label={label}
                      className={({ isActive }) =>
                        cn(
                          "flex h-11 w-11 items-center justify-center rounded-xl border transition-all duration-200",
                          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60",
                          isActive
                            ? "border-primary bg-primary text-primary-foreground shadow-glow"
                            : "border-transparent text-muted-foreground hover:bg-default-100 hover:text-foreground",
                        )
                      }
                    >
                      <Icon className="h-5 w-5" />
                    </NavLink>
                  </span>
                </Tooltip>
              );
            })}
          </div>
        ))}
      </nav>
    );
  }

  // ---- Expanded: grouped list with independent collapse -------------------
  return (
    <nav aria-label={t("title")} className="flex h-full flex-col gap-1 overflow-y-auto p-3 custom-scrollbar">
      {groups.map((group, gi) => {
        const isCollapsed = !!collapsedGroups[group.id];
        const groupId = `platform-nav-group-${group.id}`;
        return (
          <div key={group.id} className="flex flex-col">
            {gi > 0 && <div className="mx-3 my-2 h-px bg-default-200/60" />}
            <button
              type="button"
              onClick={() => toggleGroup(group.id)}
              aria-expanded={!isCollapsed}
              aria-controls={groupId}
              className={cn(
                "flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground transition-colors",
                "hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50",
              )}
            >
              <span className="truncate">{t(group.labelKey)}</span>
              <ChevronDown
                className={cn(
                  "h-3.5 w-3.5 shrink-0 transition-transform duration-200 rtl:-scale-x-100",
                  isCollapsed && "-rotate-90 rtl:rotate-90",
                )}
                aria-hidden
              />
            </button>
            <div
              id={groupId}
              className={cn(
                "grid transition-[grid-template-rows,opacity] duration-200 ease-out",
                isCollapsed ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr] opacity-100",
              )}
            >
              <div className="overflow-hidden">
                <div className="flex flex-col gap-0.5 pb-1">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        end={item.end}
                        onClick={onNavigate}
                        className={({ isActive }) =>
                          cn(
                            "group flex items-center gap-3 rounded-xl border px-3 py-2.5 text-sm font-semibold transition-all duration-200",
                            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60",
                            isActive
                              ? "border-primary bg-primary text-primary-foreground shadow-glow"
                              : "border-transparent text-muted-foreground hover:bg-default-100 hover:text-foreground",
                          )
                        }
                      >
                        <Icon className="h-4.5 w-4.5 shrink-0 group-hover:scale-110 transition-transform duration-200" />
                        <span className="truncate">{t(item.labelKey)}</span>
                      </NavLink>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </nav>
  );
}

export default PlatformSidebarNav;