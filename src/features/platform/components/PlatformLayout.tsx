"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Outlet, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { useLayoutStore } from "@/stores/layout.store";
import { usePlatformTheme } from "../theme/PlatformThemeProvider";
import { PlatformSidebarNav } from "./platform-sidebar";
import { PlatformBreadcrumbs } from "./PlatformBreadcrumbs";
import { PlatformHeader } from "./PlatformHeader";
import { PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PlatformLayout() {
  const { t } = useTranslation("platform");
  const { isDark, toggleTheme, sidebarCollapsed, setSidebarCollapsed, toggleSidebar } = usePlatformTheme();
  const { mobileSidebarOpen, setMobileSidebarOpen } = useLayoutStore();
  const location = useLocation();

  // Check if we're on a mobile viewport
  const [isMobile, setIsMobile] = React.useState(false);
  React.useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 1024);
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  // Sync layout store with local mobile state
  React.useEffect(() => {
    setMobileSidebarOpen(false);
  }, [isMobile, setMobileSidebarOpen]);

  // Determine if we're on the dashboard
  const isDashboard = location.pathname === "/platform";

  return (
    <div className="min-h-screen bg-background font-sans antialiased">
      <div className="relative min-h-screen bg-background">
        {/* Mobile sidebar overlay */}
        <AnimatePresence>
          {mobileSidebarOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-40 bg-black/50 md:hidden"
              onClick={() => useLayoutStore.getState().setMobileSidebarOpen(false)}
            />
          )}
        </AnimatePresence>

        {/* Desktop sidebar */}
        <AnimatePresence mode="wait">
          <motion.aside
            initial={false}
            animate={{
              width: sidebarCollapsed ? "5rem" : "18rem",
            }}
            transition={{ type: "spring", stiffness: 400, damping: 30 }}
            className={cn(
              "fixed bottom-0 top-20 z-30 hidden flex-col border-r border-default-200/70 bg-background/95 backdrop-blur-xl md:flex",
              sidebarCollapsed ? "w-20" : "w-72",
            )}
          >
            <motion.div
              layout
              className="flex h-full flex-col"
              initial={false}
              animate={{ opacity: sidebarCollapsed ? 0.5 : 1 }}
              transition={{ duration: 0.2 }}
            >
              <motion.div
                layoutId="sidebar-header"
                className="flex h-16 shrink-0 items-center border-b border-default-200/70 px-4"
                initial={false}
              >
                <motion.span
                  initial={{ opacity: sidebarCollapsed ? 0 : 1, x: sidebarCollapsed ? -10 : 0 }}
                  animate={{ opacity: sidebarCollapsed ? 0 : 1, x: 0 }}
                  transition={{ duration: 0.15 }}
                  className="text-[10px] font-black uppercase tracking-[0.25em] text-muted-foreground truncate"
                >
                  {t("subtitle")}
                </motion.span>
              </motion.div>
              <div className="min-h-0 flex-1 overflow-y-auto custom-scrollbar">
                <PlatformSidebarNav collapsed={sidebarCollapsed} onNavigate={() => useLayoutStore.getState().setMobileSidebarOpen(false)} />
              </div>
              <motion.div
                layoutId="sidebar-footer"
                className="border-t border-default-200/70 p-3"
                initial={false}
              >
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full justify-start gap-2"
                  onClick={() => toggleSidebar()}
                  aria-label={sidebarCollapsed ? t("nav.expand") : t("nav.collapse")}
                >
                  {sidebarCollapsed ? (
                    <PanelLeftOpen className="h-4 w-4" />
                  ) : (
                    <>
                      <PanelLeftClose className="h-4 w-4" />
                      <span className="text-xs font-semibold">Platform Admin</span>
                    </>
                  )}
                </Button>
              </motion.div>
            </motion.div>
          </motion.aside>
        </AnimatePresence>

        {/* Mobile sidebar */}
        <AnimatePresence>
          {mobileSidebarOpen && (
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 400, damping: 30 }}
              className="fixed bottom-0 top-20 z-50 w-72 flex-col border-r border-default-200/70 bg-background md:hidden"
            >
              <div className="flex h-16 shrink-0 items-center border-b border-default-200/70 px-4">
                <p className="text-[10px] font-black uppercase tracking-[0.25em] text-muted-foreground">
                  {t("subtitle")}
                </p>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto custom-scrollbar">
                <PlatformSidebarNav collapsed={false} onNavigate={() => useLayoutStore.getState().setMobileSidebarOpen(false)} />
              </div>
              <div className="border-t border-default-200/70 p-3">
                <Button variant="ghost" size="sm" className="w-full justify-start" onClick={() => useLayoutStore.getState().setMobileSidebarOpen(false)}>
                  <X className="h-4 w-4 mr-2" />
                  <span>{t("nav.close")}</span>
                </Button>
              </div>
            </motion.aside>
          )}
        </AnimatePresence>

        {/* Main content area */}
        <motion.div
          layout
          className={cn(
            "min-h-screen transition-all duration-300 ease-out",
            sidebarCollapsed ? "md:pl-20" : "md:pl-72",
          )}
          initial={false}
          animate={{ opacity: 1 }}
        >
          {/* Header */}
          <PlatformHeader
            onMenuClick={() => useLayoutStore.getState().setMobileSidebarOpen(true)}
            isMobile={false}
          />

          {/* Page content with breadcrumbs */}
          <main className="p-4 md:p-6 lg:p-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={location.pathname}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                className="page-enter"
              >
                {/* Breadcrumbs for non-dashboard pages */}
                {location.pathname !== "/platform" && <PlatformBreadcrumbs />}
                <Outlet />
              </motion.div>
            </AnimatePresence>
          </main>
        </motion.div>
      </div>
    </div>
  );
}

export default PlatformLayout;