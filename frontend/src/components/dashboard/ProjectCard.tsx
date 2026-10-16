"use client";

import { Project } from "@/services/project.service";
import { Link } from "@/i18n/routing";
import { useLocale, useTranslations } from "next-intl";
import {
  FolderKanban,
  CheckSquare,
  ArrowRight,
  ArrowLeft,
  Trash2,
  Calendar,
} from "lucide-react";
import { useState } from "react";

interface ProjectCardProps {
  project: Project;
  workspaceId: string;
  canDelete: boolean;
  onDelete?: (projectId: string) => void;
}

export default function ProjectCard({
  project,
  workspaceId,
  canDelete,
  onDelete,
}: ProjectCardProps) {
  const t = useTranslations("WorkspacePage");
  const locale = useLocale();
  const isRtl = locale === "ar";
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  const [isDeleting, setIsDeleting] = useState(false);

  const formattedDate = new Date(project.createdAt).toLocaleDateString(
    locale === "ar" ? "ar-EG" : "en-US",
    { month: "short", day: "numeric", year: "numeric" }
  );

  const handleDelete = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (window.confirm(t("deleteConfirm"))) {
      setIsDeleting(true);
      try {
        onDelete?.(project.id);
      } finally {
        setIsDeleting(false);
      }
    }
  };

  return (
    <div className="group relative rounded-2xl bg-[#0e111a]/80 border border-white/[0.08] hover:border-indigo-500/30 p-6 shadow-xl shadow-black/30 backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:shadow-indigo-500/5 flex flex-col justify-between">
      <div>
        {/* Card Header: Icon, Name, Delete button */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-9 w-9 rounded-xl bg-indigo-500/10 border border-indigo-500/25 flex items-center justify-center text-indigo-400 flex-shrink-0 group-hover:scale-105 transition-transform">
              <FolderKanban className="w-4.5 h-4.5" />
            </div>
            <h3 className="text-base font-bold text-white group-hover:text-indigo-300 transition-colors duration-200 truncate">
              {project.name}
            </h3>
          </div>

          {canDelete && (
            <button
              onClick={handleDelete}
              disabled={isDeleting}
              className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors opacity-0 group-hover:opacity-100 disabled:opacity-50 cursor-pointer"
              title={t("deleteProject")}
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Project Description */}
        <p className="text-xs sm:text-sm text-slate-400 line-clamp-2 leading-relaxed mb-6 min-h-[38px]">
          {project.description || "لا يوجد وصف محدد لهذا المشروع."}
        </p>
      </div>

      {/* Card Footer */}
      <div className="pt-4 border-t border-white/[0.06] flex items-center justify-between">
        <div className="flex items-center gap-3 text-xs text-slate-400">
          <div
            className="flex items-center gap-1.5 font-medium"
            title={t("tasksCount")}
          >
            <CheckSquare className="w-3.5 h-3.5 text-indigo-400" />
            <span>
              {project._count?.tasks ?? 0} {t("tasksCount")}
            </span>
          </div>
          <span className="text-slate-600">•</span>
          <div className="flex items-center gap-1 text-[11px] text-slate-500">
            <Calendar className="w-3 h-3" />
            <span>{formattedDate}</span>
          </div>
        </div>

        <Link
          href={`/dashboard/${workspaceId}/projects/${project.id}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-400 hover:text-indigo-300 transition-colors duration-200"
        >
          <span>{t("openBoard")}</span>
          <ArrowIcon className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
        </Link>
      </div>
    </div>
  );
}
