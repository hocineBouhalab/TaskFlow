"use client";

import { useState, useEffect, useRef } from "react";
import { useTranslations, useLocale } from "next-intl";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  FolderKanban,
  ListTodo,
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

  // Close mobile sidebar on outside click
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

  // Extract active workspaceId and projectId from pathname when inside a workspace/project
  const dashboardSegmentPrefix = `/${locale}/dashboard`;
  const subPath = pathname.startsWith(dashboardSegmentPrefix)
    ? pathname.slice(dashboardSegmentPrefix.length)
    : "";
  const subSegments = subPath.split("/").filter(Boolean);
  const activeWorkspaceId = subSegments[0] || null;
  const activeProjectId =
    subSegments[1] === "projects" && subSegments[2] ? subSegments[2] : null;

  const sidebarLinks: SidebarLink[] = [
    {
      href: `/${locale}/dashboard`,
      label: t("sidebar.dashboard"),
      icon: LayoutDashboard,
    },
    ...(activeWorkspaceId
      ? [
          {
            href: `/${locale}/dashboard/${activeWorkspaceId}`,
            label: t("sidebar.projects"),
            icon: FolderKanban,
          },
        ]
      : []),
    ...(activeWorkspaceId && activeProjectId
      ? [
          {
            href: `/${locale}/dashboard/${activeWorkspaceId}/projects/${activeProjectId}`,
            label: t("sidebar.tasks"),
            icon: ListTodo,
          },
        ]
      : []),
  ];

  const isLinkActive = (href: string) => {
    return pathname === href || pathname === `${href}/`;
  };

  // Get user initials for avatar
  const getUserInitials = () => {
    const name = user?.name || user?.username || user?.email || "U";
    const parts = name.split(" ");
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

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
        className="fixed top-4 start-4 z-50 lg:hidden flex items-center justify-center w-10 h-10 rounded-xl bg-[#0E1017]/90 border border-white/10 backdrop-blur-lg text-slate-300 hover:text-white hover:bg-white/10 transition-all duration-200 cursor-pointer shadow-lg"
        aria-label="Open sidebar"
      >
        <Menu className="w-5 h-5" />
      </button>

      {/* Mobile overlay */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden transition-opacity duration-300"
          onClick={() => setMobileOpenPath(null)}
        />
      )}

      {/* Sidebar */}
      <aside
        ref={sidebarRef}
        className={`
          fixed lg:sticky top-0 z-50 lg:z-30
          h-screen flex flex-col
          bg-[#0B0D14]/95 backdrop-blur-2xl
          border-e border-white/[0.06]
          transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]
          ${isCollapsed ? "lg:w-[76px]" : "lg:w-[260px]"}
          ${isMobileOpen ? "w-[280px] translate-x-0" : "w-[280px] -translate-x-full lg:translate-x-0"}
          ${isRtl && !isMobileOpen ? "lg:translate-x-0 translate-x-full" : ""}
          ${isRtl && isMobileOpen ? "translate-x-0" : ""}
        `}
        style={{
          [isRtl ? "right" : "left"]: 0,
        }}
      >
        {/* Header / Logo */}
        <div className="flex items-center justify-between h-16 px-4 border-b border-white/[0.06] flex-shrink-0">
          <Link
            href={`/${locale}/dashboard`}
            className={`flex items-center gap-2.5 transition-opacity hover:opacity-90 ${isCollapsed ? "justify-center w-full" : ""}`}
          >
            <div className="h-9 w-9 rounded-xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center flex-shrink-0">
              <Layers className="h-4.5 w-4.5 text-indigo-400" />
            </div>
            {!isCollapsed && (
              <span className="text-[15px] font-bold tracking-tight text-white whitespace-nowrap">
                Task<span className="text-indigo-400">Flow</span>
              </span>
            )}
          </Link>

          {/* Close button for mobile */}
          <button
            onClick={() => setMobileOpenPath(null)}
            className="lg:hidden flex items-center justify-center w-8 h-8 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Close sidebar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation links */}
        <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
          {sidebarLinks.map((link) => {
            const Icon = link.icon;
            const active = isLinkActive(link.href);

            return (
              <Link
                key={link.href}
                href={link.href}
                className={`
                  group relative flex items-center gap-3 px-3 py-2.5 rounded-xl
                  transition-all duration-200 text-[13px] font-medium
                  ${isCollapsed ? "justify-center" : ""}
                  ${
                    active
                      ? "bg-indigo-600/15 text-indigo-300 border border-indigo-500/20 shadow-sm shadow-indigo-500/5"
                      : "text-slate-400 hover:text-slate-200 hover:bg-white/[0.05] border border-transparent"
                  }
                `}
                title={isCollapsed ? link.label : undefined}
              >
                {/* Active indicator bar */}
                {active && (
                  <span
                    className={`absolute ${isRtl ? "-end-3" : "-start-3"} top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-full bg-indigo-500`}
                  />
                )}
                <Icon
                  className={`w-[18px] h-[18px] flex-shrink-0 transition-colors duration-200 ${
                    active
                      ? "text-indigo-400"
                      : "text-slate-500 group-hover:text-slate-300"
                  }`}
                />
                {!isCollapsed && <span>{link.label}</span>}
              </Link>
            );
          })}
        </nav>

        {/* Bottom section */}
        <div className="flex-shrink-0 border-t border-white/[0.06] p-3 space-y-2">
          {/* Locale Switcher */}
          {!isCollapsed && (
            <div className="px-1 pb-1">
              <LocaleSwitcher />
            </div>
          )}

          {/* User profile + Logout */}
          <div
            className={`flex items-center gap-3 rounded-xl p-2.5 bg-white/[0.02] border border-white/[0.06] ${isCollapsed ? "justify-center" : ""}`}
          >
            {/* Avatar */}
            <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-indigo-500/30 to-violet-500/30 border border-indigo-500/20 flex items-center justify-center flex-shrink-0">
              <span className="text-[11px] font-bold text-indigo-300">
                {getUserInitials()}
              </span>
            </div>

            {!isCollapsed && (
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-slate-200 truncate">
                  {user?.name || user?.username || user?.email || "User"}
                </p>
                {user?.email && (user?.name || user?.username) && (
                  <p className="text-[10px] text-slate-500 truncate">
                    {user.email}
                  </p>
                )}
              </div>
            )}

            {/* Logout button */}
            <button
              onClick={handleLogout}
              disabled={isLoggingOut}
              className={`flex items-center justify-center w-8 h-8 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-all duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex-shrink-0 ${isCollapsed ? "" : ""}`}
              title={t("sidebar.logout")}
            >
              {isLoggingOut ? (
                <Loader2 className="w-4 h-4 animate-spin text-rose-400" />
              ) : (
                <LogOut className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        {/* Collapse toggle button (desktop only) */}
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className={`
            hidden lg:flex absolute top-20 
            ${isRtl ? "-start-3" : "-end-3"}
            w-6 h-6 items-center justify-center
            rounded-full bg-[#13151E] border border-white/10
            text-slate-400 hover:text-white hover:bg-[#1a1d2e] hover:border-white/20
            transition-all duration-200 cursor-pointer
            shadow-md
          `}
          aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          <CollapseIcon className="w-3 h-3" />
        </button>
      </aside>
    </>
  );
}
