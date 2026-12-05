"use client";

import { Task, TaskPriority, TaskStatus } from "@/services/task.service";
import { useLocale, useTranslations } from "next-intl";
import {
  Calendar,
  MoreVertical,
  Pencil,
  Trash2,
  ArrowRight,
  ArrowLeft,
  MessageSquare,
} from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { Lock } from "lucide-react";

interface TaskCardProps {
  task: Task;
  userId?: string;
  userWorkspaceRole?: string;
  onStatusChange: (taskId: string, newStatus: TaskStatus) => void;
  onEdit: (task: Task) => void;
  onDelete: (taskId: string) => void;
  onViewDetails?: (task: Task) => void;
  onDragStart?: (e: React.DragEvent, taskId: string) => void;
}

export default function TaskCard({
  task,
  userId,
  userWorkspaceRole,
  onStatusChange,
  onEdit,
  onDelete,
  onViewDetails,
  onDragStart,
}: TaskCardProps) {
  const t = useTranslations("ProjectPage");
  const locale = useLocale();
  const isRtl = locale === "ar";
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const isManagerOrAdmin =
    userWorkspaceRole === "WORKSPACE_ADMIN" ||
    userWorkspaceRole === "PROJECT_MANAGER";

  const isAssignee = Boolean(task.assigneeId && task.assigneeId === userId);
  const isCreator = Boolean(task.creatorId && task.creatorId === userId);

  const isAuthorizedToMove = isManagerOrAdmin || isAssignee || isCreator;
  const canDelete = isManagerOrAdmin || isCreator;
  const canEdit = isManagerOrAdmin;

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Priority badge styling
  const priorityConfig: Record<
    TaskPriority,
    { label: string; bg: string; text: string; border: string }
  > = {
    URGENT: {
      label: t("priorities.urgent"),
      bg: "bg-red-500/10",
      text: "text-red-400",
      border: "border-red-500/20",
    },
    HIGH: {
      label: t("priorities.high"),
      bg: "bg-rose-500/10",
      text: "text-rose-400",
      border: "border-rose-500/20",
    },
    MEDIUM: {
      label: t("priorities.medium"),
      bg: "bg-amber-500/10",
      text: "text-amber-400",
      border: "border-amber-500/20",
    },
    LOW: {
      label: t("priorities.low"),
      bg: "bg-emerald-500/10",
      text: "text-emerald-400",
      border: "border-emerald-500/20",
    },
  };

  const pConfig = priorityConfig[task.priority] || priorityConfig.MEDIUM;

  // Due Date calculation
  const isOverdue =
    task.dueDate &&
    task.status !== "DONE" &&
    new Date(task.dueDate).getTime() < new Date().setHours(0, 0, 0, 0);

  const formattedDueDate = task.dueDate
    ? new Date(task.dueDate).toLocaleDateString(
        locale === "ar" ? "ar-EG" : "en-US",
        {
          month: "short",
          day: "numeric",
        },
      )
    : null;

  const nextStatusMap: Record<TaskStatus, TaskStatus | null> = {
    TODO: "IN_PROGRESS",
    IN_PROGRESS: "IN_REVIEW",
    IN_REVIEW: "DONE",
    DONE: null,
  };

  const prevStatusMap: Record<TaskStatus, TaskStatus | null> = {
    TODO: null,
    IN_PROGRESS: "TODO",
    IN_REVIEW: "IN_PROGRESS",
    DONE: "IN_REVIEW",
  };

  const nextStatus = nextStatusMap[task.status];
  const prevStatus = prevStatusMap[task.status];
  const statusLabel = (status: TaskStatus) => {
    if (status === "TODO") return t("columns.todo");
    if (status === "IN_PROGRESS") return t("columns.inProgress");
    if (status === "IN_REVIEW") return t("columns.inReview");
    return t("columns.done");
  };

  return (
    <div
      onClick={() => onViewDetails?.(task)}
      {...(isAuthorizedToMove ? { draggable: true } : {})}
      onDragStart={(e) => {
        if (!isAuthorizedToMove) return;
        e.dataTransfer.setData("text/plain", task.id);
        onDragStart?.(e, task.id);
      }}
      className={`group relative rounded-lg bg-[#141418] hover:bg-[#18181D] border border-zinc-800/90 hover:border-zinc-700 p-3.5 transition-colors flex flex-col justify-between cursor-pointer ${
        isAuthorizedToMove ? "" : "opacity-95"
      }`}
    >
      <div>
        {/* Top meta: Priority badge & dropdown menu */}
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <div className="flex items-center gap-1.5">
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold border ${pConfig.bg} ${pConfig.text} ${pConfig.border}`}
            >
              {pConfig.label}
            </span>
            {!isAuthorizedToMove && (
              <span
                className="p-0.5 rounded text-slate-500"
                title="لا تملك صلاحية تحريك أو تعديل هذه المهمة"
              >
                <Lock className="w-3 h-3 text-slate-500" />
              </span>
            )}
          </div>

          <div className="relative" ref={menuRef} onClick={(e) => e.stopPropagation()}>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setMenuOpen(!menuOpen);
              }}
              className="p-1 rounded-md text-slate-500 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
              title="Options"
            >
              <MoreVertical className="w-4 h-4" />
            </button>

            {menuOpen && (
              <div
                className={`absolute z-20 ${
                  isRtl ? "left-0" : "right-0"
                } top-full mt-1 w-44 rounded-xl bg-[#141824] border border-white/10 shadow-xl shadow-black/50 py-1 backdrop-blur-xl animate-in fade-in-50 zoom-in-95`}
              >
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setMenuOpen(false);
                    onViewDetails?.(task);
                  }}
                  className="w-full px-3 py-2 text-xs text-slate-300 hover:text-white hover:bg-white/[0.06] flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-indigo-400" />
                  <span>
                    {locale === "ar" ? "التفاصيل والتعليقات" : "Details & Comments"}
                  </span>
                </button>

                {canEdit && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setMenuOpen(false);
                      onEdit(task);
                    }}
                    className="w-full px-3 py-2 text-xs text-slate-300 hover:text-white hover:bg-white/[0.06] flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5 text-indigo-400" />
                    <span>{t("editTask")}</span>
                  </button>
                )}

                {canDelete && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setMenuOpen(false);
                      if (window.confirm(t("deleteConfirm"))) {
                        onDelete(task.id);
                      }
                    }}
                    className="w-full px-3 py-2 text-xs text-rose-400 hover:bg-rose-500/10 flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{t("deleteTask")}</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Task Title */}
        <h4 className="text-sm font-semibold text-white group-hover:text-indigo-200 transition-colors leading-snug mb-1.5 line-clamp-2">
          {task.title}
        </h4>

        {/* Description snippet */}
        {task.description && (
          <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed mb-3">
            {task.description}
          </p>
        )}
      </div>

      {/* Footer: Due date, Assignee avatar, & Quick Status move */}
      <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between gap-2 mt-2">
        <div className="flex items-center gap-2 min-w-0">
          {/* Due date badge */}
          {formattedDueDate && (
            <div
              className={`flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-md ${
                isOverdue
                  ? "bg-rose-500/10 text-rose-400 border border-rose-500/20"
                  : "bg-white/[0.04] text-slate-400 border border-white/[0.06]"
              }`}
              title={isOverdue ? t("overdue") : t("due")}
            >
              <Calendar className="w-3 h-3" />
              <span>{formattedDueDate}</span>
            </div>
          )}

          {/* Assignee Avatar */}
          {task.assignee ? (
            <div
              className="flex items-center gap-1.5 text-xs text-slate-300"
              title={task.assignee.name}
            >
              <div className="h-5 w-5 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center text-[10px] font-bold text-white uppercase shadow-sm">
                {task.assignee.name.charAt(0)}
              </div>
              <span className="text-[11px] text-slate-400 truncate max-w-[80px]">
                {task.assignee.name.split(" ")[0]}
              </span>
            </div>
          ) : (
            <span className="text-[10px] text-slate-500 italic">
              {t("unassigned")}
            </span>
          )}
        </div>

        {/* Quick status progression buttons */}
        {isAuthorizedToMove && (
          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            {prevStatus && (
              <button
                onClick={() => onStatusChange(task.id, prevStatus)}
                className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer"
                title={`${t("moveTo")} ${statusLabel(prevStatus)}`}
              >
                {isRtl ? (
                  <ArrowRight className="w-3.5 h-3.5" />
                ) : (
                  <ArrowLeft className="w-3.5 h-3.5" />
                )}
              </button>
            )}

            {nextStatus && (
              <button
                onClick={() => onStatusChange(task.id, nextStatus)}
                className="p-1 rounded-md text-slate-400 hover:text-indigo-300 hover:bg-indigo-500/10 transition-colors cursor-pointer"
                title={`${t("moveTo")} ${statusLabel(nextStatus)}`}
              >
                {isRtl ? (
                  <ArrowLeft className="w-3.5 h-3.5" />
                ) : (
                  <ArrowRight className="w-3.5 h-3.5" />
                )}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
