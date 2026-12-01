"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { usePlatformTheme } from "../theme/PlatformThemeProvider";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import { Sun, Moon, Bell, User, ChevronDown, Globe, Settings, LogOut, Shield, UserCog, LayoutDashboard } from "lucide-react";

interface PlatformHeaderProps {
  onMenuClick: () => void;
  isMobile: boolean;
}

export function PlatformHeader({ onMenuClick, isMobile }: PlatformHeaderProps) {
  const { t } = useTranslation("platform");
  const { isDark, toggleTheme, sidebarCollapsed, toggleSidebar } = usePlatformTheme();

  // Mock user data - in real app this would come from auth context
  const user = {
    name: "Platform Admin",
    email: "admin@darrow.com",
    avatar: null,
    role: "Platform Admin",
  };

  return (
    <motion.header
      initial={{ y: -100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="sticky top-0 z-30 w-full h-16 border-b border-default-200/70 bg-background/95 backdrop-blur-xl"
    >
      <div className="flex h-full items-center justify-between px-4 md:px-6">
        {/* Left side - Mobile menu + Page title */}
        <div className="flex items-center gap-4 min-w-0">
          {/* Mobile menu button */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={onMenuClick}
            className={cn(
              "flex h-10 w-10 items-center justify-center rounded-xl border border-default-200/70 bg-background transition-all duration-200",
              "hover:bg-default-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60",
              "md:hidden",
            )}
            aria-label="Open navigation menu"
          >
            <span className="relative flex h-6 w-6 items-center justify-center">
              <span className="absolute left-1.5 right-1.5 h-0.5 bg-foreground rounded" />
              <span className="absolute left-1.5 right-1.5 top-[5px] h-0.5 bg-foreground rounded" />
              <span className="absolute left-1.5 right-1.5 bottom-[5px] h-0.5 bg-foreground rounded" />
            </span>
          </motion.button>

          {/* Page context indicator */}
          <div className="hidden md:block">
            <p className="text-sm font-semibold text-foreground">
              Platform Administration
            </p>
            <p className="text-xs text-muted-foreground">
              Cross-tenant control center
            </p>
          </div>
        </div>

        {/* Right side - Actions */}
        <div className="flex items-center gap-2 md:gap-4">
          {/* Theme toggle */}
          <motion.button
            whileHover={{ scale: 1.05, rotate: 180 }}
            whileTap={{ scale: 0.9 }}
            onClick={toggleTheme}
            className={cn(
              "flex h-10 w-10 items-center justify-center rounded-xl border border-default-200/70 bg-background transition-all duration-200",
              "hover:bg-default-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60",
            )}
            aria-label={t("theme.toggle", isDark ? "Switch to light mode" : "Switch to dark mode")}
          >
            <AnimatePresence mode="wait">
              {isDark ? (
                <motion.div
                  key="moon"
                  initial={{ opacity: 0, rotate: -90, scale: 0.5 }}
                  animate={{ opacity: 1, rotate: 0, scale: 1 }}
                  exit={{ opacity: 0, rotate: 90, scale: 0.5 }}
                  transition={{ type: "spring", stiffness: 300, damping: 20 }}
                  className="text-muted-foreground"
                >
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                  </svg>
                </motion.div>
              ) : (
                <motion.div
                  key="sun"
                  initial={{ opacity: 0, rotate: -90, scale: 0.5 }}
                  animate={{ opacity: 1, rotate: 0, scale: 1 }}
                  exit={{ opacity: 0, rotate: 90, scale: 0.5 }}
                  transition={{ type: "spring", stiffness: 300, damping: 20 }}
                  className="text-muted-foreground"
                >
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M12 7a5 5 0 110 10 5 5 0 010-10z" />
                  </svg>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.button>

          {/* Language selector */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className={cn(
                  "flex h-10 items-center gap-2 rounded-xl border border-default-200/70 bg-background px-3 transition-all duration-200",
                  "hover:bg-default-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60",
                )}
              >
                <Globe className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium text-foreground hidden sm:inline">EN</span>
                <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
              </motion.button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-40">
              <DropdownMenuItem onClick={() => { /* setLanguage("en") */ }}>
                <span className="flex items-center gap-2">
                  <span className="text-lg">🇺🇸</span>
                  <span>English</span>
                </span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => { /* setLanguage("ar") */ }}>
                <span className="flex items-center gap-2">
                  <span className="text-lg">🇸🇦</span>
                  <span>العربية</span>
                </span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Notifications */}
          <motion.button
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.92 }}
            className={cn(
              "relative flex h-10 w-10 items-center justify-center rounded-xl border border-default-200/70 bg-background transition-all duration-200",
              "hover:bg-default-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60",
            )}
            aria-label="Notifications"
          >
            <Bell className="h-5 w-5 text-muted-foreground" />
            {/* Notification badge */}
            <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-danger text-[10px] font-bold text-white">
              3
            </span>
          </motion.button>

          {/* User menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="flex h-10 items-center gap-2 rounded-xl border border-default-200/70 bg-background pr-3 pl-2 transition-all duration-200 hover:bg-default-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
              >
                <Avatar className="h-8 w-8">
                  <AvatarImage src={user.avatar ?? undefined} alt={user.name} />
                  <AvatarFallback className="rounded-xl bg-primary text-primary-foreground text-sm font-bold">
                    {user.name.charAt(0)}
                  </AvatarFallback>
                </Avatar>
                <div className="hidden md:block text-left">
                  <p className="text-sm font-semibold text-foreground truncate max-w-[160px]">
                    {user.name}
                  </p>
                  <p className="text-xs text-muted-foreground truncate max-w-[160px]">
                    {user.role}
                  </p>
                </div>
                <ChevronDown className="h-4 w-4 text-muted-foreground hidden md:block" />
              </motion.button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <div className="flex items-center gap-3 p-2 border-b border-default-200/50">
                <Avatar className="h-10 w-10">
                  <AvatarImage src={user.avatar ?? undefined} alt={user.name} />
                  <AvatarFallback className="rounded-xl bg-primary text-primary-foreground text-base font-bold">
                    {user.name.charAt(0)}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="text-sm font-semibold text-foreground">{user.name}</p>
                  <p className="text-xs text-muted-foreground">{user.email}</p>
                  <p className="text-[10px] font-medium text-primary bg-primary/10 px-2 py-0.5 rounded-full">
                    {user.role}
                  </p>
                </div>
              </div>
              <Separator className="my-1" />
              <DropdownMenuItem asChild>
                <motion.button
                  whileTap={{ scale: 0.98 }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-foreground hover:bg-default-100"
                >
                  <LayoutDashboard className="h-4 w-4" />
                  <span>Dashboard</span>
                </motion.button>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <motion.button
                  whileTap={{ scale: 0.98 }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-foreground hover:bg-default-100"
                >
                  <User className="h-4 w-4" />
                  <span>Profile</span>
                </motion.button>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <motion.button
                  whileTap={{ scale: 0.98 }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-foreground hover:bg-default-100"
                >
                  <Settings className="h-4 w-4" />
                  <span>Settings</span>
                </motion.button>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <motion.button
                  whileTap={{ scale: 0.98 }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-foreground hover:bg-default-100"
                >
                  <Shield className="h-4 w-4" />
                  <span>Platform Admin</span>
                </motion.button>
              </DropdownMenuItem>
              <Separator className="my-1" />
              <DropdownMenuItem asChild>
                <motion.button
                  whileTap={{ scale: 0.98 }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-danger hover:bg-danger/10"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Sign Out</span>
                </motion.button>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </motion.header>
  );
}

export default PlatformHeader;