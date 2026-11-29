import { useTranslation } from "react-i18next";
import { Fragment, useMemo } from "react";
import { useAuth } from "@/features/auth/context/auth-context";
import { useLayoutStore } from "@/stores/layout.store";
import { useThemeStore } from "@/stores/theme.store";
import { LanguageSwitcher } from "./language-switcher";
import { NotificationsDropdown } from "./notifications-dropdown";
import { ChatNavButton } from "./chat-nav-button";
import { MeetingsNavButton } from "@/features/meetings/components/MeetingsNavButton";
import { PlatformSidebarNav } from "@/features/platform/components/platform-sidebar";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Menu, Moon, Sun, LogOut, User, Clock, Settings, LayoutGrid, ShieldCheck } from "lucide-react";
import {
  Button,
  Dropdown,
  DropdownTrigger,
  DropdownMenu,
  DropdownItem,
  Avatar,
  Drawer,
  DrawerContent,
  Popover,
  PopoverTrigger,
  PopoverContent,
  Tooltip,
} from "@heroui/react";
import { cn } from "@/lib/utils";
import { initialsFromName, localizedName } from "@/lib/localized-name";
import { avatarSrc } from "@/lib/image-utils";
import { MobileSidebar } from "./mobile-sidebar";
import { NavHistoryControls } from "./nav-history-controls";
import type { useNavHistory } from "@/features/portals/hooks/use-nav-history";
import { Logo } from "../shared/logo";
import { useNavigate } from "react-router-dom";
import { useLocation } from "react-router-dom";
import { TimeTrackerWidget } from "@/features/people/components/TimeTrackerWidget";
import { useAttendanceTimer } from "@/features/people/hooks/use-attendance-timer";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";

export function Header({
  hasPortalSidebar = false,
  sidebarCollapsed = false,
  navHistory,
}: {
  hasPortalSidebar?: boolean;
  sidebarCollapsed?: boolean;
  navHistory?: ReturnType<typeof useNavHistory>;
}) {
  const { t, i18n } = useTranslation();
  const { user, logout } = useAuth();
  const { mobileSidebarOpen, setMobileSidebarOpen, setPortalPickerOpen } = useLayoutStore();
  const { mode, toggleMode } = useThemeStore();
  const navigate = useNavigate();
  const location = useLocation();

  const isPlatformRoute = location.pathname === "/platform" || location.pathname.startsWith("/platform/");

  const { isCheckedIn, isOnBreak } = useAttendanceTimer();
  const displayName = localizedName(i18n.language, {
    name: user?.name,
    nameAr: user?.nameAr,
  });
  const initials = initialsFromName(displayName || user?.email || "", "U");

  const platformCrumbs = useMemo(() => {
    const all = [
      { to: "/platform", labelKey: "nav.dashboard" },
      { to: "/platform/companies", labelKey: "nav.companies" },
      { to: "/platform/users", labelKey: "nav.users" },
      { to: "/platform/onboarding", labelKey: "nav.onboarding" },
      { to: "/platform/plans", labelKey: "nav.plans" },
      { to: "/platform/subscriptions", labelKey: "nav.subscriptions" },
      { to: "/platform/trials", labelKey: "nav.trials" },
      { to: "/platform/invoices", labelKey: "nav.invoices" },
      { to: "/platform/usage", labelKey: "nav.usage" },
      { to: "/platform/modules", labelKey: "nav.modules" },
      { to: "/platform/company-modules", labelKey: "nav.companyModules" },
      { to: "/platform/overrides", labelKey: "nav.overrides" },
      { to: "/platform/staff", labelKey: "nav.staff" },
      { to: "/platform/roles", labelKey: "nav.roles" },
      { to: "/platform/sessions", labelKey: "nav.sessions" },
      { to: "/platform/health", labelKey: "nav.health" },
      { to: "/platform/jobs", labelKey: "nav.jobs" },
      { to: "/platform/notifications", labelKey: "nav.notifications" },
      { to: "/platform/audit", labelKey: "nav.audit" },
      { to: "/platform/impersonation", labelKey: "nav.impersonation" },
    ];
    const found = all.filter((item) => location.pathname === item.to || location.pathname.startsWith(`${item.to}/`));
    const last = found[found.length - 1];
    const crumbs: { label: string; to?: string }[] = [];
    for (const item of found) {
      const isLast = item.to === last?.to;
      crumbs.push({
        label: t(`platform:${item.labelKey}`),
        to: isLast ? undefined : item.to,
      });
    }
    return crumbs;
  }, [location.pathname, t]);

  return (
    <header
      className={cn(
        "fixed top-0 z-40 flex h-16 sm:h-20 items-center justify-between gap-1.5 sm:gap-3",
        "border-b border-default-100 glass px-2 sm:px-4 shadow-premium",
        "inset-x-0 transition-[inset] duration-300 max-w-full overflow-hidden",
        hasPortalSidebar &&
        (sidebarCollapsed
          ? "md:inset-x-auto md:start-[5.5rem] md:end-0"
          : "md:inset-x-auto md:start-72 md:end-0")
      )}
    >
      {/* Start side controls */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {/* Global history Back/Forward — walks the real visit order. */}
        {navHistory && <NavHistoryControls history={navHistory} />}

        {/* Platform admin breadcrumbs */}
        {isPlatformRoute && (
          <Breadcrumb>
            <BreadcrumbList>
              {platformCrumbs.map((crumb, index) => (
                <Fragment key={`${crumb.label}-${index}`}>
                  {index > 0 && <BreadcrumbSeparator />}
                  {crumb.to ? (
                    <BreadcrumbItem>
                      <BreadcrumbLink to={crumb.to} className="font-medium text-default-600 hover:underline">
                        {crumb.label}
                      </BreadcrumbLink>
                    </BreadcrumbItem>
                  ) : (
                    <BreadcrumbItem>
                      <BreadcrumbPage>{crumb.label}</BreadcrumbPage>
                    </BreadcrumbItem>
                  )}
                </Fragment>
              ))}
            </BreadcrumbList>
          </Breadcrumb>
        )}

        {/* System / Portal Picker button */}
        <Tooltip content={t("portals.switchPortal", "اختر النظام")}>
          <Button
            isIconOnly
            variant="flat"
            color="primary"
            size="sm"
            onPress={() => setPortalPickerOpen(true)}
            aria-label={t("portals.switchPortal", "اختر النظام")}
            className="shrink-0 h-8 w-8 sm:h-9 sm:w-9 min-w-0 bg-primary/10 text-primary hover:bg-primary/20 transition-all font-bold"
          >
            <LayoutGrid className="h-4 w-4 sm:h-5 sm:w-5" />
          </Button>
        </Tooltip>

        {/* Mobile menu trigger */}
        {hasPortalSidebar && (
          <Button
            isIconOnly
            variant="light"
            size="sm"
            className="md:hidden shrink-0 h-8 w-8 min-w-0"
            onPress={() => setMobileSidebarOpen(true)}
          >
            <Menu className="h-4 w-4" />
          </Button>
        )}

        {hasPortalSidebar && (
          <Drawer
            isOpen={mobileSidebarOpen}
            onOpenChange={setMobileSidebarOpen}
            placement={i18n.dir() === "rtl" ? "right" : "left"}
            className="bg-background/80 backdrop-blur-xl"
          >
            <DrawerContent>
              <MobileSidebar />
            </DrawerContent>
          </Drawer>
        )}

        {/* Platform admin mobile navigation */}
        {isPlatformRoute && (
          <Button
            isIconOnly
            variant="light"
            size="sm"
            className="md:hidden shrink-0 h-8 w-8 min-w-0"
            onPress={() => setMobileSidebarOpen(true)}
            aria-label="Open platform navigation"
          >
            <Menu className="h-4 w-4" />
          </Button>
        )}

        {isPlatformRoute && (
          <Sheet open={mobileSidebarOpen} onOpenChange={setMobileSidebarOpen}>
            <SheetContent side={i18n.dir() === "rtl" ? "right" : "left"} className="w-80 overflow-y-auto p-0">
              <SheetTitle className="sr-only">Platform Administration</SheetTitle>
              <div className="flex h-full flex-col">
                <div className="flex h-16 shrink-0 items-center border-b border-default-200/70 px-4">
                  <p className="text-[10px] font-black uppercase tracking-[0.25em] text-default-400">
                    {t("subtitle")}
                  </p>
                </div>
                <div className="min-h-0 flex-1 overflow-y-auto">
                  <PlatformSidebarNav collapsed={false} onNavigate={() => setMobileSidebarOpen(false)} />
                </div>
              </div>
            </SheetContent>
          </Sheet>
        )}

        <Logo
          size="sm"
          variant="icon"
          to="/"
          title={t("portals.allApps")}
          className="shrink-0"
        />
      </div>

      {/* End side actions */}
      <div className="flex items-center gap-1 sm:gap-2 shrink-0 min-w-0">
        <div className="block sm:hidden shrink-0">
          <Popover placement="bottom">
            <PopoverTrigger>
              <Button
                isIconOnly
                variant="flat"
                size="sm"
                className={`min-w-0 w-8 h-8 ${isCheckedIn && !isOnBreak
                    ? "bg-success/10 text-success"
                    : isOnBreak && isCheckedIn
                      ? "bg-warning/10 text-warning"
                      : !isCheckedIn &&
                      !isOnBreak &&
                      "bg-default/10 text-primary"
                  }`}
              >
                <Clock
                  className={`w-3.5 h-3.5 ${isCheckedIn && !isOnBreak ? "animate-pulse" : ""}`}
                />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="p-0 border-none glass-card shadow-premium">
              <TimeTrackerWidget />
            </PopoverContent>
          </Popover>
        </div>

        <div className="hidden sm:block mr-0 sm:mr-1 shrink-0">
          <TimeTrackerWidget />
        </div>

        <div className="shrink-0"><MeetingsNavButton /></div>
        <div className="shrink-0"><ChatNavButton /></div>
        <div className="shrink-0"><NotificationsDropdown /></div>
        <div className="shrink-0"><LanguageSwitcher compact className="sm:hidden" /></div>
        <div className="shrink-0"><LanguageSwitcher className="hidden sm:flex" /></div>

        {user?.role === "platform_admin" && (
          <Button
            size="sm"
            color="primary"
            variant="flat"
            className="hidden sm:inline-flex font-semibold text-xs"
            startContent={<ShieldCheck className="w-3.5 h-3.5" />}
            onPress={() => navigate("/platform")}
          >
            Platform Hub
          </Button>
        )}

        <Button
          isIconOnly
          variant="flat"
          size="sm"
          onPress={toggleMode}
          className="bg-default-100/50 hover:bg-default-200/50 min-w-0 w-8 h-8 sm:w-9 sm:h-9 shrink-0"
        >
          {mode === "dark" ? (
            <Sun className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-warning" />
          ) : (
            <Moon className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-primary" />
          )}
        </Button>

        <Dropdown placement="bottom-end">
          <DropdownTrigger>
            <div className="flex items-center gap-1.5 cursor-pointer p-0.5 sm:p-1 rounded-full hover:bg-default-100/50 transition-colors shrink-0">
              <Avatar
                size="sm"
                src={avatarSrc(user?.avatar)}
                fallback={initials}
                showFallback
                className="h-8 w-8 sm:h-9 sm:w-9 text-xs ring-2 ring-primary/20 shrink-0"
              />
              <span className="hidden text-xs sm:text-sm font-semibold lg:inline-block pr-1 max-w-[100px] truncate">
                {displayName}
              </span>
            </div>
          </DropdownTrigger>
          <DropdownMenu aria-label="User Actions" variant="flat">
            {[
              ...(user?.role === "platform_admin"
                ? [
                    <DropdownItem
                      key="platform"
                      startContent={<ShieldCheck className="h-4 w-4 text-primary" />}
                      onPress={() => navigate("/platform")}
                    >
                      Platform Admin Hub
                    </DropdownItem>,
                  ]
                : []),
              <DropdownItem
                key="profile"
                startContent={<User className="h-4 w-4" />}
                onPress={() => navigate("/profile")}
              >
                {t("user.profile")}
              </DropdownItem>,
              <DropdownItem
                key="settings"
                startContent={<Settings className="h-4 w-4" />}
                onPress={() => navigate("/settings/company")}
              >
                {t("user.settings")}
              </DropdownItem>,
              <DropdownItem
                key="logout"
                className="text-danger"
                color="danger"
                onPress={logout}
                startContent={<LogOut className="h-4 w-4" />}
              >
                {t("user.logout")}
              </DropdownItem>,
            ]}
          </DropdownMenu>
        </Dropdown>
      </div>
    </header>
  );
}
