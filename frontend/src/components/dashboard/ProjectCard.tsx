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
    <div className="group relative rounded-xl bg-[#111114] border border-zinc-800/90 hover:border-zinc-700 p-5 transition-colors flex flex-col justify-between">
      <div>
        {/* Card Header: Icon, Name, Delete button */}
        <div className="flex items-start justify-between gap-3 mb-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-8 w-8 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center text-blue-400 flex-shrink-0">
              <FolderKanban className="w-4 h-4" />
            </div>
            <h3 className="text-base font-semibold text-white group-hover:text-blue-400 transition-colors truncate">
              {project.name}
            </h3>
          </div>

          {canDelete && (
            <button
              onClick={handleDelete}
              disabled={isDeleting}
              className="p-1.5 rounded-md text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors opacity-0 group-hover:opacity-100 disabled:opacity-50 cursor-pointer"
              title={t("deleteProject")}
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Project Description */}
        <p className="text-xs text-zinc-400 line-clamp-2 leading-relaxed mb-5 min-h-[34px]">
          {project.description || "لا يوجد وصف محدد لهذا المشروع."}
        </p>
      </div>

      {/* Card Footer */}
      <div className="pt-3.5 border-t border-zinc-800/80 flex items-center justify-between">
        <div className="flex items-center gap-3 text-xs text-zinc-400">
          <div
            className="flex items-center gap-1.5 font-medium"
            title={t("tasksCount")}
          >
            <CheckSquare className="w-3.5 h-3.5 text-zinc-500" />
            <span className="tabular-nums">
              {project._count?.tasks ?? 0} {t("tasksCount")}
            </span>
          </div>
          <span className="text-zinc-700">•</span>
          <div className="flex items-center gap-1 text-[11px] text-zinc-500">
            <Calendar className="w-3 h-3" />
            <span>{formattedDate}</span>
          </div>
        </div>

        <Link
          href={`/dashboard/${workspaceId}/projects/${project.id}`}
          className="inline-flex items-center gap-1 text-xs font-semibold text-blue-400 hover:text-blue-300 transition-colors"
        >
          <span>{t("openBoard")}</span>
          <ArrowIcon className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
        </Link>
      </div>
    </div>
  );
}
