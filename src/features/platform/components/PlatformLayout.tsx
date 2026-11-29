import { Outlet } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { useLayoutStore } from "@/stores/layout.store";
import { Button } from "@/components/ui/button";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { PlatformSidebarNav } from "./platform-sidebar";

export function PlatformLayout() {
  const { t } = useTranslation("platform");
  const { sidebarCollapsed, setSidebarCollapsed } = useLayoutStore();

  return (
    <div className="min-h-screen bg-background">
      {/* Desktop sidebar */}
      <aside
        className={cn(
          "fixed bottom-0 top-20 z-30 hidden flex-col border-e border-default-200/70 bg-background/80 backdrop-blur-xl transition-[width] duration-300 md:flex",
          sidebarCollapsed ? "w-20" : "w-72",
        )}
      >
        <div className="flex h-full flex-col">
          <div className="flex h-16 shrink-0 items-center border-e border-default-200/70 px-4">
            <p className="text-[10px] font-black uppercase tracking-[0.25em] text-default-400">
              {t("subtitle")}
            </p>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <PlatformSidebarNav collapsed={sidebarCollapsed} />
          </div>
          <div className="border-t border-default-200/70 p-3">
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-start"
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              aria-label={sidebarCollapsed ? "Expand navigation" : "Collapse navigation"}
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
              {!sidebarCollapsed && <span className="text-xs font-semibold">Platform Admin</span>}
            </Button>
          </div>
        </div>
      </aside>

      {/* Content */}
      <div className={cn("min-h-screen", sidebarCollapsed ? "md:pl-20" : "md:pl-72")}>
        <Outlet />
      </div>
    </div>
  );
}

export default PlatformLayout;
