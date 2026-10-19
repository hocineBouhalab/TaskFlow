"use client";

import { Task, TaskStatus } from "@/services/task.service";
import TaskCard from "./TaskCard";
import { useTranslations } from "next-intl";
import { Plus, CheckCircle2, Circle, Clock3 } from "lucide-react";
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
      className={`flex flex-col rounded-2xl bg-[#090c14]/70 border ${
        isDragOver ? config.borderActive : "border-white/[0.07]"
      } p-4 min-h-[580px] transition-all duration-200 flex-1 min-w-[290px]`}
    >
      {/* Column Header */}
      <div className="flex items-center justify-between gap-3 mb-4 pb-3 border-b border-white/[0.06]">
        <div className="flex items-center gap-2.5">
          {config.icon}
          <h3 className="text-sm font-bold text-white tracking-wide">
            {config.title}
          </h3>
          <span
            className={`px-2 py-0.5 rounded-full text-xs font-semibold ${config.badgeBg} ${config.badgeText}`}
          >
            {tasks.length}
          </span>
        </div>

        {canAddTask && (
          <button
            onClick={() => onAddTaskClick(status)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer"
            title={t("newTask")}
          >
            <Plus className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Task Cards Container */}
      <div className="flex-1 flex flex-col gap-3 overflow-y-auto pr-0.5">
        {tasks.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center border-2 border-dashed border-white/[0.04] rounded-xl my-2">
            <p className="text-xs text-slate-500 font-medium">
              {t("emptyColumn")}
            </p>
            {canAddTask && (
              <button
                onClick={() => onAddTaskClick(status)}
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-400 hover:text-indigo-300 transition-colors cursor-pointer"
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
