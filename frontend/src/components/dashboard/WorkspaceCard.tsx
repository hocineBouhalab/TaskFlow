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
        bg: "bg-blue-500/10 text-blue-400 border-blue-500/25",
        icon: ShieldCheck,
      };
    }
    if (isProjectManager) {
      return {
        label: t("roles.manager"),
        bg: "bg-amber-500/10 text-amber-400 border-amber-500/25",
        icon: User,
      };
    }
    return {
      label: t("roles.member"),
      bg: "bg-zinc-800/80 text-zinc-300 border-zinc-700",
      icon: User,
    };
  };

  const roleMeta = getRoleBadge();
  const RoleIcon = roleMeta.icon;

  return (
    <div className="group relative rounded-xl bg-[#111114] border border-zinc-800/90 hover:border-zinc-700 p-5 transition-colors flex flex-col justify-between">
      <div>
        {/* Card Header: Name & Role */}
        <div className="flex items-start justify-between gap-3 mb-2.5">
          <h3 className="text-base font-semibold text-white group-hover:text-blue-400 transition-colors line-clamp-1">
            {workspace.name}
          </h3>
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium border ${roleMeta.bg} flex-shrink-0`}
          >
            <RoleIcon className="w-3 h-3" />
            {roleMeta.label}
          </span>
        </div>

        {/* Description */}
        <p className="text-xs text-zinc-400 line-clamp-2 leading-relaxed mb-5 min-h-[34px]">
          {workspace.description || t("noDescription")}
        </p>
      </div>

      {/* Card Footer: Counts & Action */}
      <div className="pt-3.5 border-t border-zinc-800/80 flex items-center justify-between">
        <div className="flex items-center gap-4 text-xs text-zinc-400 font-medium">
          <div className="flex items-center gap-1.5" title={t("projectsCount")}>
            <FolderKanban className="w-3.5 h-3.5 text-zinc-500" />
            <span className="tabular-nums">{workspace._count?.projects ?? 0}</span>
          </div>
          <div className="flex items-center gap-1.5" title={t("membersCount")}>
            <Users className="w-3.5 h-3.5 text-zinc-500" />
            <span className="tabular-nums">{workspace._count?.members ?? 0}</span>
          </div>
        </div>

        <Link
          href={`/dashboard/${workspace.id}`}
          className="inline-flex items-center gap-1 text-xs font-semibold text-blue-400 hover:text-blue-300 transition-colors"
        >
          <span>{t("openWorkspace")}</span>
          <ArrowIcon className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
        </Link>
      </div>
    </div>
  );
}
