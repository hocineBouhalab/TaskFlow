"use client";

import { Task, TaskStatus } from "@/services/task.service";
import TaskCard from "./TaskCard";
import { useTranslations } from "next-intl";
import {
  Plus,
  CheckCircle2,
  Circle,
  Clock3,
  ClipboardCheck,
} from "lucide-react";
import { useState } from "react";
import useAuthStore from "@/stores/auth.store";

interface KanbanColumnProps {
  status: TaskStatus;
  tasks: Task[];
  canAddTask?: boolean;
  userWorkspaceRole?: string;
  onStatusChange: (taskId: string, newStatus: TaskStatus) => void;
  onEdit: (task: Task) => void;
  onDelete: (taskId: string) => void;
  onAddTaskClick: (status: TaskStatus) => void;
  onViewDetails?: (task: Task) => void;
}

export default function KanbanColumn({
  status,
  tasks,
  canAddTask = true,
  userWorkspaceRole,
  onStatusChange,
  onEdit,
  onDelete,
  onAddTaskClick,
  onViewDetails,
}: KanbanColumnProps) {
  const t = useTranslations("ProjectPage");
  const [isDragOver, setIsDragOver] = useState(false);
  const { user } = useAuthStore();

  const columnConfig: Record<
    TaskStatus,
    {
      title: string;
      color: string;
      borderActive: string;
      icon: React.ReactNode;
      badgeBg: string;
      badgeText: string;
    }
  > = {
    TODO: {
      title: t("columns.todo"),
      color: "bg-sky-500",
      borderActive: "border-sky-500/50 bg-sky-500/[0.03]",
      icon: <Circle className="w-4 h-4 text-sky-400" />,
      badgeBg: "bg-sky-500/10",
      badgeText: "text-sky-300",
    },
    IN_PROGRESS: {
      title: t("columns.inProgress"),
      color: "bg-amber-500",
      borderActive: "border-amber-500/50 bg-amber-500/[0.03]",
      icon: <Clock3 className="w-4 h-4 text-amber-400" />,
      badgeBg: "bg-amber-500/10",
      badgeText: "text-amber-300",
    },
    IN_REVIEW: {
      title: t("columns.inReview"),
      color: "bg-violet-500",
      borderActive: "border-violet-500/50 bg-violet-500/[0.03]",
      icon: <ClipboardCheck className="w-4 h-4 text-violet-400" />,
      badgeBg: "bg-violet-500/10",
      badgeText: "text-violet-300",
    },
    DONE: {
      title: t("columns.done"),
      color: "bg-emerald-500",
      borderActive: "border-emerald-500/50 bg-emerald-500/[0.03]",
      icon: <CheckCircle2 className="w-4 h-4 text-emerald-400" />,
      badgeBg: "bg-emerald-500/10",
      badgeText: "text-emerald-300",
    },
  };

  const config = columnConfig[status];

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (!isDragOver) setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const taskId = e.dataTransfer.getData("text/plain");
    if (taskId) {
      onStatusChange(taskId, status);
    }
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`flex flex-col rounded-xl bg-[#0C0C0F] border ${
        isDragOver ? config.borderActive : "border-zinc-800/80"
      } p-3.5 min-h-[560px] transition-colors flex-1 min-w-[280px]`}
    >
      {/* Column Header */}
      <div className="flex items-center justify-between gap-3 mb-3.5 pb-3 border-b border-zinc-800/80">
        <div className="flex items-center gap-2">
          {config.icon}
          <h3 className="text-[13px] font-semibold text-zinc-100">
            {config.title}
          </h3>
          <span
            className={`px-2 py-0.5 rounded-md text-[11px] font-semibold tabular-nums ${config.badgeBg} ${config.badgeText}`}
          >
            {tasks.length}
          </span>
        </div>

        {canAddTask && (
          <button
            onClick={() => onAddTaskClick(status)}
            className="p-1.5 rounded-md text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
            title={t("newTask")}
          >
            <Plus className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Task Cards Container */}
      <div className="flex-1 flex flex-col gap-2.5 overflow-y-auto pr-0.5">
        {tasks.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center border border-dashed border-zinc-800 rounded-lg my-1">
            <p className="text-xs text-zinc-500 font-medium">
              {t("emptyColumn")}
            </p>
            {canAddTask && (
              <button
                onClick={() => onAddTaskClick(status)}
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-400 hover:text-blue-300 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{t("newTask")}</span>
              </button>
            )}
          </div>
        ) : (
          tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              userId={user?.id}
              userWorkspaceRole={userWorkspaceRole}
              onStatusChange={onStatusChange}
              onEdit={onEdit}
              onDelete={onDelete}
              onViewDetails={onViewDetails}
            />
          ))
        )}
      </div>
    </div>
  );
}
