"use client";

import { useState, useEffect, useRef } from "react";
import { useTranslations, useLocale } from "next-intl";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  FolderKanban,
  ListTodo,
  Users2,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  Layers,
  Loader2,
} from "lucide-react";
import useAuthStore from "@/stores/auth.store";
import { authService } from "@/services/auth.service";
import LocaleSwitcher from "@/components/LocaleSwitcher";

interface SidebarLink {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  matchExact?: boolean;
}

export default function DashboardSidebar() {
  const t = useTranslations("Dashboard");
  const locale = useLocale();
  const pathname = usePathname();
  const isRtl = locale === "ar";
  const { user, logoutState } = useAuthStore();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [mobileOpenPath, setMobileOpenPath] = useState<string | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const sidebarRef = useRef<HTMLDivElement>(null);
  const isMobileOpen = mobileOpenPath === pathname;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        isMobileOpen &&
        sidebarRef.current &&
        !sidebarRef.current.contains(event.target as Node)
      ) {
        setMobileOpenPath(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isMobileOpen]);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await authService.logout();
    } catch {
      // ignore
    } finally {
      logoutState();
      setIsLoggingOut(false);
      window.location.href = `/${locale}/login?logout=true`;
    }
  };

  const sidebarLinks: SidebarLink[] = [
    {
      href: `/${locale}/dashboard`,
      label: t("sidebar.dashboard"),
      icon: LayoutDashboard,
      matchExact: true,
    },
    {
      href: `/${locale}/dashboard/projects`,
      label: t("sidebar.projects"),
      icon: FolderKanban,
    },
    {
      href: `/${locale}/dashboard/tasks`,
      label: t("sidebar.tasks"),
      icon: ListTodo,
    },
    {
      href: `/${locale}/dashboard/team`,
      label: t("sidebar.team"),
      icon: Users2,
    },
    {
      href: `/${locale}/dashboard/settings`,
      label: t("sidebar.settings"),
      icon: Settings,
    },
  ];

  const isLinkActive = (link: SidebarLink) => {
    if (link.matchExact) {
      return pathname === link.href || pathname === `${link.href}/`;
    }
    return pathname === link.href || pathname.startsWith(`${link.href}/`);
  };

  const getUserInitials = () => {
    const name = user?.name || user?.username || user?.email || "U";
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };
  const userName = user?.name || user?.username || user?.email || "User";

  const CollapseIcon = isRtl
    ? isCollapsed
      ? ChevronLeft
      : ChevronRight
    : isCollapsed
      ? ChevronRight
      : ChevronLeft;

  return (
    <>
      {/* Mobile hamburger button */}
      <button
        onClick={() => setMobileOpenPath(pathname)}
        className="fixed top-3.5 start-3.5 z-50 lg:hidden flex items-center justify-center w-9 h-9 rounded-lg bg-[#111114] border border-zinc-800 text-zinc-300 hover:text-white hover:border-zinc-700 transition-colors cursor-pointer"
        aria-label={t("sidebar.open")}
      >
        <Menu className="w-4 h-4" />
      </button>

      {/* Mobile overlay */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 lg:hidden"
          onClick={() => setMobileOpenPath(null)}
        />
      )}

      {/* Sidebar */}
      <aside
        ref={sidebarRef}
        className={`
          fixed lg:sticky top-0 z-50 lg:z-30
          h-screen flex flex-col
          bg-[#0C0C0F] border-e border-zinc-800/80
          transition-all duration-200 ease-out
          ${isCollapsed ? "lg:w-[72px]" : "lg:w-[248px]"}
          ${isMobileOpen ? "w-[260px] translate-x-0" : "w-[260px] -translate-x-full lg:translate-x-0"}
          ${isRtl && !isMobileOpen ? "lg:translate-x-0 translate-x-full" : ""}
          ${isRtl && isMobileOpen ? "translate-x-0" : ""}
        `}
        style={{
          [isRtl ? "right" : "left"]: 0,
        }}
      >
        {/* Header / Logo */}
        <div
          className={`flex items-center justify-between h-14 border-b border-zinc-800/80 flex-shrink-0 ${
            isCollapsed ? "px-2" : "px-4"
          }`}
        >
          <Link
            href={`/${locale}/dashboard`}
            className="flex items-center gap-2.5 min-w-0 transition-opacity hover:opacity-90"
          >
            <div
              className={`rounded-lg bg-blue-600/15 border border-blue-500/30 flex items-center justify-center flex-shrink-0 ${
                isCollapsed ? "h-7 w-7" : "h-8 w-8"
              }`}
            >
              <Layers className="h-4 w-4 text-blue-500" />
            </div>
            {!isCollapsed && (
              <span className="text-[15px] font-bold tracking-tight text-zinc-100 whitespace-nowrap">
                Task<span className="text-blue-500">Flow</span>
              </span>
            )}
          </Link>

          <div className="flex items-center gap-1">
            <button
              onClick={() => setIsCollapsed(!isCollapsed)}
              className={`hidden lg:flex items-center justify-center rounded-md bg-zinc-900/70 border border-zinc-800 text-zinc-400 hover:text-zinc-100 hover:border-zinc-700 transition-colors cursor-pointer ${
                isCollapsed ? "w-6 h-6" : "w-7 h-7"
              }`}
              aria-label={
                isCollapsed ? t("sidebar.expand") : t("sidebar.collapse")
              }
              title={isCollapsed ? t("sidebar.expand") : t("sidebar.collapse")}
            >
              <CollapseIcon className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setMobileOpenPath(null)}
              className="lg:hidden flex items-center justify-center w-7 h-7 rounded-md text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
              aria-label={t("sidebar.close")}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Navigation links */}
        <nav className="flex-1 py-3 px-2.5 space-y-1 overflow-y-auto">
          {sidebarLinks.map((link) => {
            const Icon = link.icon;
            const active = isLinkActive(link);

            return (
              <Link
                key={link.href}
                href={link.href}
                className={`
                  group relative flex items-center gap-2.5 px-3 py-2 rounded-lg
                  transition-colors duration-150 text-[13px] font-medium
                  ${isCollapsed ? "justify-center" : ""}
                  ${
                    active
                      ? "bg-zinc-800/90 text-white border border-zinc-700/70"
                      : "text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900 border border-transparent"
                  }
                `}
                title={isCollapsed ? link.label : undefined}
              >
                <Icon
                  className={`w-4 h-4 flex-shrink-0 transition-colors ${
                    active
                      ? "text-blue-400"
                      : "text-zinc-500 group-hover:text-zinc-300"
                  }`}
                />
                {!isCollapsed && <span>{link.label}</span>}
              </Link>
            );
          })}
        </nav>

        {/* Bottom section */}
        <div
          className={`flex-shrink-0 border-t border-zinc-800/80 space-y-2 ${
            isCollapsed ? "p-2" : "p-2.5"
          }`}
        >
          {!isCollapsed && (
            <div className="px-0.5">
              <LocaleSwitcher />
            </div>
          )}

          <div
            className={`flex items-center ${
              isCollapsed
                ? "flex-col gap-1"
                : "gap-2.5 rounded-lg p-2 bg-[#111114] border border-zinc-800/80"
            }`}
          >
            <div
              role="img"
              title={userName}
              aria-label={userName}
              className="h-8 w-8 rounded-md bg-zinc-800 border border-zinc-700 flex items-center justify-center flex-shrink-0"
            >
              <span className="text-[11px] font-semibold text-zinc-200">
                {getUserInitials()}
              </span>
            </div>

            {!isCollapsed && (
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-zinc-100 truncate">
                  {userName}
                </p>
                {user?.email && (user?.name || user?.username) && (
                  <p className="text-[10px] text-zinc-500 truncate">
                    {user.email}
                  </p>
                )}
              </div>
            )}

            <button
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="flex items-center justify-center w-7 h-7 rounded-md text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex-shrink-0"
              title={t("sidebar.logout")}
              aria-label={t("sidebar.logout")}
            >
              {isLoggingOut ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-rose-400" />
              ) : (
                <LogOut className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>

      </aside>
    </>
  );
}
