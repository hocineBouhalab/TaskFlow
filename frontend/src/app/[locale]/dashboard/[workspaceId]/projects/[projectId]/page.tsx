"use client";

import { use, useEffect, useState, useMemo } from "react";
import { Link } from "@/i18n/routing";
import { useLocale, useTranslations } from "next-intl";
import { projectService, ProjectDetails } from "@/services/project.service";
import {
  taskService,
  Task,
  TaskStatus,
} from "@/services/task.service";
import { getApiErrorMessage } from "@/lib/api-client";
import {
  dashboardService,
  WorkspaceMemberItem,
} from "@/services/dashboard.service";
import { getSocket } from "@/lib/socket";
import KanbanColumn from "@/components/dashboard/KanbanColumn";
import CreateTaskModal from "@/components/dashboard/CreateTaskModal";
import EditTaskModal from "@/components/dashboard/EditTaskModal";
import TaskDetailsModal from "@/components/dashboard/TaskDetailsModal";
import {
  ChevronLeft,
  ChevronRight,
  FolderKanban,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  Circle,
  Loader2,
  AlertCircle,
} from "lucide-react";
import useAuthStore from "@/stores/auth.store";

interface PageProps {
  params: Promise<{
    locale: string;
    workspaceId: string;
    projectId: string;
  }>;
}

export default function ProjectKanbanPage({ params }: PageProps) {
  const { workspaceId, projectId } = use(params);
  const t = useTranslations("ProjectPage");
  const locale = useLocale();
  const isRtl = locale === "ar";
  const ChevronIcon = isRtl ? ChevronLeft : ChevronRight;

  const [project, setProject] = useState<ProjectDetails | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [members, setMembers] = useState<WorkspaceMemberItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const { user } = useAuthStore();

  // Find current user's role in this workspace
  const currentWorkspaceMember = useMemo(
    () => members.find((m) => m.userId === user?.id),
    [members, user?.id],
  );
  const workspaceRole = currentWorkspaceMember?.role;

  // Any member of the workspace with role Admin or Manager can add tasks
  const isAuthorizedToAddTask = Boolean(
    currentWorkspaceMember &&
      (workspaceRole === "WORKSPACE_ADMIN" ||
        workspaceRole === "PROJECT_MANAGER"),
  );

  // Filter & Search states
  const [searchQuery, setSearchQuery] = useState("");
  const [priorityFilter, setPriorityFilter] = useState<string>("ALL");

  // Modal states
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [createInitialStatus, setCreateInitialStatus] =
    useState<TaskStatus>("TODO");
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [activeDetailsTask, setActiveDetailsTask] = useState<Task | null>(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);

  // 1. Initial Data Fetching
  useEffect(() => {
    let isMounted = true;

    const loadData = async () => {
      try {
        setLoading(true);
        setError(null);

        const [projData, tasksData, membersData] = await Promise.all([
          projectService.getProjectById(projectId),
          taskService.getProjectTasks(projectId),
          dashboardService.getWorkspaceMembers(workspaceId).catch(() => []),
        ]);

        if (isMounted) {
          setProject(projData);
          setTasks(tasksData);
          setMembers(membersData);
        }
      } catch (err: unknown) {
        if (isMounted) {
          setError(
            getApiErrorMessage(err, "حدث خطأ أثناء تحميل بيانات المشروع."),
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadData();

    return () => {
      isMounted = false;
    };
  }, [workspaceId, projectId]);

  // 2. Real-time WebSocket Listeners
  useEffect(() => {
    const socket = getSocket();

    socket.emit("join_workspace", workspaceId);

    const handleTaskCreated = ({ task }: { task: Task }) => {
      if (task.projectId === projectId) {
        setTasks((prev) => {
          if (prev.some((t) => t.id === task.id)) return prev;
          return [task, ...prev];
        });
      }
    };

    const handleTaskUpdated = ({ task }: { task: Task }) => {
      if (task.projectId === projectId) {
        setTasks((prev) =>
          prev.map((t) => (t.id === task.id ? { ...t, ...task } : t)),
        );
      }
    };

    const handleTaskDeleted = ({ taskId }: { taskId: string }) => {
      setTasks((prev) => prev.filter((t) => t.id !== taskId));
    };

    socket.on("task_created", handleTaskCreated);
    socket.on("task_updated", handleTaskUpdated);
    socket.on("task_deleted", handleTaskDeleted);

    return () => {
      socket.emit("leave_workspace", workspaceId);
      socket.off("task_created", handleTaskCreated);
      socket.off("task_updated", handleTaskUpdated);
      socket.off("task_deleted", handleTaskDeleted);
    };
  }, [workspaceId, projectId]);

  // Task Status Update (Drag & Drop or Quick Move)
  const handleStatusChange = async (taskId: string, newStatus: TaskStatus) => {
    const previousTasks = [...tasks];
    setActionError(null);
    // Optimistic UI update
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t)),
    );

    try {
      await taskService.updateTask(taskId, { status: newStatus });
    } catch (err: unknown) {
      // Rollback on failure
      setTasks(previousTasks);
      setActionError(getApiErrorMessage(err, "تعذر تحديث حالة المهمة."));
    }
  };

  // Task Delete
  const handleDeleteTask = async (taskId: string) => {
    const previousTasks = [...tasks];
    setActionError(null);
    setTasks((prev) => prev.filter((t) => t.id !== taskId));

    try {
      await taskService.deleteTask(taskId);
    } catch (err: unknown) {
      setTasks(previousTasks);
      setActionError(getApiErrorMessage(err, "تعذر حذف المهمة."));
    }
  };

  // Open Create Modal for specific status
  const handleOpenCreateModal = (status: TaskStatus = "TODO") => {
    if (!isAuthorizedToAddTask) {
      setActionError("ليس لديك صلاحية لإضافة مهام.");
      return;
    }

    setActionError(null);
    setCreateInitialStatus(status);
    setIsCreateModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEditModal = (task: Task) => {
    if (!isAuthorizedToAddTask) {
      setActionError("ليس لديك صلاحية لتعديل المهام.");
      return;
    }

    setActionError(null);
    setEditingTask(task);
    setIsEditModalOpen(true);
  };

  // Open Details & Comments Modal
  const handleOpenDetailsModal = (task: Task) => {
    setActiveDetailsTask(task);
    setIsDetailsModalOpen(true);
  };

  // Keep details modal task synced with tasks list
  const currentDetailsTask = useMemo(() => {
    if (!activeDetailsTask) return null;
    return tasks.find((t) => t.id === activeDetailsTask.id) || activeDetailsTask;
  }, [tasks, activeDetailsTask]);

  // Filtering
  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      const matchesSearch =
        searchQuery.trim() === "" ||
        task.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        task.description?.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesPriority =
        priorityFilter === "ALL" || task.priority === priorityFilter;

      return matchesSearch && matchesPriority;
    });
  }, [tasks, searchQuery, priorityFilter]);

  // Categorize by status
  const todoTasks = useMemo(
    () => filteredTasks.filter((t) => t.status === "TODO"),
    [filteredTasks],
  );
  const inProgressTasks = useMemo(
    () => filteredTasks.filter((t) => t.status === "IN_PROGRESS"),
    [filteredTasks],
  );
  const inReviewTasks = useMemo(
    () => filteredTasks.filter((t) => t.status === "IN_REVIEW"),
    [filteredTasks],
  );
  const doneTasks = useMemo(
    () => filteredTasks.filter((t) => t.status === "DONE"),
    [filteredTasks],
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-[#08090e] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
          <p className="text-sm text-slate-400 font-medium">
            جاري تحميل لوحة المهام...
          </p>
        </div>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="min-h-screen bg-[#08090e] flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl bg-[#0e111a] border border-white/10 p-6 text-center">
          <AlertCircle className="w-10 h-10 text-rose-400 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-white mb-1">
            تعذر فتح المشروع
          </h2>
          <p className="text-xs text-slate-400 mb-6">{error}</p>
          <Link
            href={`/dashboard/${workspaceId}`}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-500/10 border border-indigo-500/30 text-indigo-400 text-xs font-semibold hover:bg-indigo-500/20 transition-colors"
          >
            <span>{t("backToWorkspace")}</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-100 flex flex-col">
      {/* Top Header & Breadcrumbs */}
      <header className="border-b border-zinc-800/80 bg-[#09090B]/95 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 ps-14 lg:ps-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            {/* Breadcrumb & Project Name */}
            <div>
              <nav className="flex items-center gap-2 text-xs text-zinc-400 mb-1.5 flex-wrap">
                <Link
                  href="/dashboard"
                  className="hover:text-white transition-colors"
                >
                  مساحات العمل
                </Link>
                <ChevronIcon className="w-3.5 h-3.5 text-zinc-600 flex-shrink-0" />
                <Link
                  href={`/dashboard/${workspaceId}`}
                  className="hover:text-white transition-colors truncate max-w-[150px]"
                >
                  {project.workspace?.name || "مساحة العمل"}
                </Link>
                <ChevronIcon className="w-3.5 h-3.5 text-zinc-600 flex-shrink-0" />
                <span className="text-blue-400 font-semibold truncate max-w-[200px]">
                  {project.name}
                </span>
              </nav>

              <div className="flex items-center gap-3">
                <div className="h-8 w-8 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center text-blue-400 flex-shrink-0">
                  <FolderKanban className="w-4 h-4" />
                </div>
                <div>
                  <h1 className="text-lg sm:text-xl font-bold text-white tracking-tight flex items-center gap-2">
                    <span>{project.name}</span>
                    <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-zinc-900 border border-zinc-800 text-zinc-300 tabular-nums">
                      {tasks.length} {t("totalTasks")}
                    </span>
                  </h1>
                </div>
              </div>
            </div>

            {/* Quick Metrics & New Task CTA */}
            <div className="flex items-center gap-3 flex-wrap">
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#111114] border border-zinc-800 text-xs text-zinc-400 tabular-nums">
                <span className="flex items-center gap-1">
                  <Circle className="w-3 h-3 text-sky-400" />
                  <span>{todoTasks.length}</span>
                </span>
                <span className="text-zinc-700">•</span>
                <span className="flex items-center gap-1">
                  <ClipboardCheck className="w-3 h-3 text-violet-400" />
                  <span>{inReviewTasks.length}</span>
                </span>
                <span className="text-zinc-700">•</span>
                <span className="flex items-center gap-1">
                  <Clock3 className="w-3 h-3 text-amber-400" />
                  <span>{inProgressTasks.length}</span>
                </span>
                <span className="text-zinc-700">•</span>
                <span className="flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                  <span>{doneTasks.length}</span>
                </span>
              </div>

              <button
                onClick={() => handleOpenCreateModal("TODO")}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white transition-colors cursor-pointer ${!isAuthorizedToAddTask ? "opacity-50 cursor-not-allowed" : ""}`}
                disabled={!isAuthorizedToAddTask}
                title={!isAuthorizedToAddTask ? "ليس لديك صلاحية" : ""}
              >
                <Plus className="w-4 h-4" />
                <span>{t("newTask")}</span>
              </button>
            </div>
          </div>

          {/* Search & Filter Toolbar */}
          <div className="mt-4 pt-3 border-t border-zinc-800/70 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            {/* Search input */}
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-zinc-500 absolute start-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t("searchPlaceholder")}
                className="w-full ps-9 pe-3 py-1.5 rounded-lg bg-[#111114] border border-zinc-800 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-blue-500 transition-colors"
              />
            </div>

            {/* Priority Filter */}
            <div className="flex items-center gap-2">
              <Filter className="w-3.5 h-3.5 text-zinc-400" />
              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                className="px-3 py-1.5 rounded-lg bg-[#111114] border border-zinc-800 text-xs text-white focus:outline-none focus:border-blue-500 transition-colors cursor-pointer"
              >
                <option value="ALL">{t("allPriorities")}</option>
                <option value="URGENT">{t("priorities.urgent")}</option>
                <option value="HIGH">{t("priorities.high")}</option>
                <option value="MEDIUM">{t("priorities.medium")}</option>
                <option value="LOW">{t("priorities.low")}</option>
              </select>
            </div>
          </div>
        </div>
      </header>

      {/* Main Kanban Board Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-4">
        {actionError && (
          <div className="flex items-center justify-between gap-3 rounded-xl bg-rose-500/10 border border-rose-500/25 px-4 py-2.5 text-xs text-rose-300">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-400" />
              <span>{actionError}</span>
            </div>
            <button
              type="button"
              onClick={() => setActionError(null)}
              className="text-rose-300/80 hover:text-white transition-colors cursor-pointer"
            >
              ×
            </button>
          </div>
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 items-start">
          {/* Column: To Do */}
          <KanbanColumn
            status="TODO"
            tasks={todoTasks}
            canAddTask={isAuthorizedToAddTask}
            userWorkspaceRole={workspaceRole}
            onStatusChange={handleStatusChange}
            onEdit={handleOpenEditModal}
            onDelete={handleDeleteTask}
            onAddTaskClick={handleOpenCreateModal}
            onViewDetails={handleOpenDetailsModal}
          />

          {/* Column: In Progress */}
          <KanbanColumn
            status="IN_PROGRESS"
            tasks={inProgressTasks}
            canAddTask={isAuthorizedToAddTask}
            userWorkspaceRole={workspaceRole}
            onStatusChange={handleStatusChange}
            onEdit={handleOpenEditModal}
            onDelete={handleDeleteTask}
            onAddTaskClick={handleOpenCreateModal}
            onViewDetails={handleOpenDetailsModal}
          />

          {/* Column: In Review */}
          <KanbanColumn
            status="IN_REVIEW"
            tasks={inReviewTasks}
            canAddTask={isAuthorizedToAddTask}
            userWorkspaceRole={workspaceRole}
            onStatusChange={handleStatusChange}
            onEdit={handleOpenEditModal}
            onDelete={handleDeleteTask}
            onAddTaskClick={handleOpenCreateModal}
            onViewDetails={handleOpenDetailsModal}
          />

          {/* Column: Done */}
          <KanbanColumn
            status="DONE"
            tasks={doneTasks}
            canAddTask={isAuthorizedToAddTask}
            userWorkspaceRole={workspaceRole}
            onStatusChange={handleStatusChange}
            onEdit={handleOpenEditModal}
            onDelete={handleDeleteTask}
            onAddTaskClick={handleOpenCreateModal}
            onViewDetails={handleOpenDetailsModal}
          />
        </div>
      </main>

      {/* Create Task Modal */}
      <CreateTaskModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        projectId={projectId}
        initialStatus={createInitialStatus}
        members={members}
        onTaskCreated={(newTask) => {
          setTasks((prev) => {
            if (prev.some((t) => t.id === newTask.id)) return prev;
            return [newTask, ...prev];
          });
        }}
      />

      {/* Edit Task Modal */}
      <EditTaskModal
        task={editingTask}
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setEditingTask(null);
        }}
        members={members}
        onTaskUpdated={(updatedTask) => {
          setTasks((prev) =>
            prev.map((t) => (t.id === updatedTask.id ? updatedTask : t)),
          );
        }}
      />

      {/* Task Details & Comments Modal */}
      <TaskDetailsModal
        task={currentDetailsTask}
        isOpen={isDetailsModalOpen}
        onClose={() => {
          setIsDetailsModalOpen(false);
          setActiveDetailsTask(null);
        }}
        userWorkspaceRole={workspaceRole}
      />
    </div>
  );
}
