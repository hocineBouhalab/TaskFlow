"use client";

import { Workspace } from "@/services/dashboard.service";
import { Link } from "@/i18n/routing";
import { useLocale, useTranslations } from "next-intl";
import {
  FolderKanban,
  Users,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  User,
} from "lucide-react";

interface WorkspaceCardProps {
  workspace: Workspace;
}

export default function WorkspaceCard({ workspace }: WorkspaceCardProps) {
  const t = useTranslations("Dashboard");
  const locale = useLocale();
  const isRtl = locale === "ar";
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  const isAdmin = workspace.role === "WORKSPACE_ADMIN";
  const isProjectManager = workspace.role === "PROJECT_MANAGER";

  const getRoleBadge = () => {
    if (isAdmin) {
      return {
        label: t("roles.admin"),
        bg: "bg-indigo-500/15 text-indigo-300 border-indigo-500/30",
        icon: ShieldCheck,
      };
    }
    if (isProjectManager) {
      return {
        label: t("roles.manager"),
        bg: "bg-amber-500/15 text-amber-300 border-amber-500/30",
        icon: User,
      };
    }
    return {
      label: t("roles.member"),
      bg: "bg-slate-700/40 text-slate-300 border-slate-600/40",
      icon: User,
    };
  };

  const roleMeta = getRoleBadge();
  const RoleIcon = roleMeta.icon;

  return (
    <div className="group relative rounded-2xl bg-[#0e111a]/80 border border-white/[0.08] hover:border-indigo-500/30 p-6 shadow-xl shadow-black/30 backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:shadow-indigo-500/5 flex flex-col justify-between">
      <div>
        {/* Card Header: Name & Role */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <h3 className="text-lg font-bold text-white group-hover:text-indigo-300 transition-colors duration-200 line-clamp-1">
            {workspace.name}
          </h3>
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${roleMeta.bg} flex-shrink-0`}
          >
            <RoleIcon className="w-3 h-3" />
            {roleMeta.label}
          </span>
        </div>

        {/* Description */}
        <p className="text-xs sm:text-sm text-slate-400 line-clamp-2 leading-relaxed mb-6 min-h-[38px]">
          {workspace.description || t("noDescription")}
        </p>
      </div>

      {/* Card Footer: Counts & Action */}
      <div className="pt-4 border-t border-white/[0.06] flex items-center justify-between">
        <div className="flex items-center gap-4 text-xs text-slate-400 font-medium">
          <div className="flex items-center gap-1.5" title={t("projectsCount")}>
            <FolderKanban className="w-3.5 h-3.5 text-slate-500" />
            <span>{workspace._count?.projects ?? 0}</span>
          </div>
          <div className="flex items-center gap-1.5" title={t("membersCount")}>
            <Users className="w-3.5 h-3.5 text-slate-500" />
            <span>{workspace._count?.members ?? 0}</span>
          </div>
        </div>

        <Link
          href={`/dashboard/${workspace.id}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-400 hover:text-indigo-300 transition-colors duration-200"
        >
          <span>{t("openWorkspace")}</span>
          <ArrowIcon className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
        </Link>
      </div>
    </div>
  );
}
