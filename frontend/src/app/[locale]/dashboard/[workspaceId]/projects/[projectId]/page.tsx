"use client";

import { use, useEffect, useState, useMemo } from "react";
import { Link } from "@/i18n/routing";
import { useLocale, useTranslations } from "next-intl";
import { projectService, ProjectDetails } from "@/services/project.service";
import {
  taskService,
  Task,
  TaskStatus,
  TaskPriority,
} from "@/services/task.service";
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
  Clock3,
  Circle,
  Loader2,
  AlertCircle,
  Sparkles,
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
      } catch (err: any) {
        if (isMounted) {
          setError(
            err.response?.data?.message ||
              err.message ||
              "حدث خطأ أثناء تحميل بيانات المشروع.",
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
    // Optimistic UI update
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t)),
    );

    try {
      await taskService.updateTask(taskId, { status: newStatus });
    } catch {
      // Rollback on failure
      setTasks(previousTasks);
    }
  };

  // Task Delete
  const handleDeleteTask = async (taskId: string) => {
    const previousTasks = [...tasks];
    setTasks((prev) => prev.filter((t) => t.id !== taskId));

    try {
      await taskService.deleteTask(taskId);
    } catch {
      setTasks(previousTasks);
    }
  };

  // Open Create Modal for specific status
  const handleOpenCreateModal = (status: TaskStatus = "TODO") => {
    if (!isAuthorizedToAddTask) {
      setError("ليس لديك صلاحية لإضافة مهام");
      return;
    }

    setCreateInitialStatus(status);
    setIsCreateModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEditModal = (task: Task) => {
    if (!isAuthorizedToAddTask) {
      setError("ليس لديك صلاحية لإضافة مهام");
      return;
    }
    console.log(isAuthorizedToAddTask, "authorized");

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
    <div className="min-h-screen bg-[#08090e] text-slate-100 flex flex-col">
      {/* Background radial glow */}
      <div className="fixed inset-0 pointer-events-none bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(99,102,241,0.1),rgba(255,255,255,0))] -z-10" />

      {/* Top Header & Breadcrumbs */}
      <header className="border-b border-white/[0.08] bg-[#0c0e17]/80 backdrop-blur-xl sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            {/* Breadcrumb & Project Name */}
            <div>
              <nav className="flex items-center gap-2 text-xs text-slate-400 mb-1.5 flex-wrap">
                <Link
                  href="/dashboard"
                  className="hover:text-white transition-colors"
                >
                  مساحات العمل
                </Link>
                <ChevronIcon className="w-3.5 h-3.5 text-slate-600 flex-shrink-0" />
                <Link
                  href={`/dashboard/${workspaceId}`}
                  className="hover:text-white transition-colors truncate max-w-[150px]"
                >
                  {project.workspace?.name || "مساحة العمل"}
                </Link>
                <ChevronIcon className="w-3.5 h-3.5 text-slate-600 flex-shrink-0" />
                <span className="text-indigo-400 font-semibold truncate max-w-[200px]">
                  {project.name}
                </span>
              </nav>

              <div className="flex items-center gap-3">
                <div className="h-8 w-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 flex-shrink-0">
                  <FolderKanban className="w-4 h-4" />
                </div>
                <div>
                  <h1 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
                    <span>{project.name}</span>
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-white/[0.05] border border-white/[0.08] text-slate-300">
                      {tasks.length} {t("totalTasks")}
                    </span>
                  </h1>
                </div>
              </div>
            </div>

            {/* Quick Metrics & New Task CTA */}
            <div className="flex items-center gap-3 flex-wrap">
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/[0.03] border border-white/[0.06] text-xs text-slate-400">
                <span className="flex items-center gap-1">
                  <Circle className="w-3 h-3 text-sky-400" />
                  <span>{todoTasks.length}</span>
                </span>
                <span className="text-slate-600">•</span>
                <span className="flex items-center gap-1">
                  <Clock3 className="w-3 h-3 text-amber-400" />
                  <span>{inProgressTasks.length}</span>
                </span>
                <span className="text-slate-600">•</span>
                <span className="flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                  <span>{doneTasks.length}</span>
                </span>
              </div>

              <button
                onClick={() => handleOpenCreateModal("TODO")}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-400 hover:to-purple-500 text-xs font-semibold text-white shadow-lg shadow-indigo-500/20 transition-all duration-200 cursor-pointer active:scale-95 ${!isAuthorizedToAddTask ? "opacity-50 cursor-not-allowed" : ""}`}
                disabled={!isAuthorizedToAddTask}
                title={!isAuthorizedToAddTask ? "ليس لديك صلاحية" : ""}
              >
                <Plus className="w-4 h-4" />
                <span>{t("newTask")}</span>
              </button>
            </div>
          </div>

          {/* Search & Filter Toolbar */}
          <div className="mt-4 pt-3 border-t border-white/[0.04] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            {/* Search input */}
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 rtl:left-auto rtl:right-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t("searchPlaceholder")}
                className="w-full pl-9 pr-3.5 rtl:pr-9 rtl:pl-3.5 py-1.5 rounded-xl bg-white/[0.03] border border-white/10 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
              />
            </div>

            {/* Priority Filter */}
            <div className="flex items-center gap-2">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-[#141824] border border-white/10 text-xs text-white focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all cursor-pointer"
              >
                <option value="ALL">{t("allPriorities")}</option>
                <option value="HIGH">{t("priorities.high")}</option>
                <option value="MEDIUM">{t("priorities.medium")}</option>
                <option value="LOW">{t("priorities.low")}</option>
              </select>
            </div>
          </div>
        </div>
      </header>

      {/* Main Kanban Board Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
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
