"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslations, useLocale } from "next-intl";
import { Link } from "@/i18n/routing";
import { dashboardService, Workspace } from "@/services/dashboard.service";
import { taskService, MyTask } from "@/services/task.service";
import { getApiErrorMessage } from "@/lib/api-client";
import useAuthStore from "@/stores/auth.store";
import WorkspaceCard from "@/components/dashboard/WorkspaceCard";
import WorkspaceSkeleton from "@/components/dashboard/WorkspaceSkeleton";
import CreateWorkspaceModal from "@/components/dashboard/CreateWorkspaceModal";
import {
  Plus,
  FolderPlus,
  AlertCircle,
  RefreshCw,
  Layers,
  CircleDot,
  Clock3,
  CheckCircle2,
  ArrowUpRight,
} from "lucide-react";

export default function DashboardPage() {
  const t = useTranslations("Dashboard");
  const tp = useTranslations("DashboardPages.overview");
  const tCol = useTranslations("ProjectPage.columns");
  const tPri = useTranslations("ProjectPage.priorities");
  const locale = useLocale();
  const { user } = useAuthStore();

  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [myTasks, setMyTasks] = useState<MyTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  const loadDashboardData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [wsData, tasksData] = await Promise.all([
        dashboardService.getMyWorkspaces(),
        taskService.getMyTasks().catch(() => []),
      ]);
      setWorkspaces(wsData || []);
      setMyTasks(tasksData || []);
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, "Failed to load dashboard data"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    Promise.all([
      dashboardService.getMyWorkspaces(),
      taskService.getMyTasks().catch(() => []),
    ])
      .then(([wsData, tasksData]) => {
        if (isMounted) {
          setWorkspaces(wsData || []);
          setMyTasks(tasksData || []);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (isMounted) {
          setError(getApiErrorMessage(err, "Failed to load dashboard data"));
        }
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const stats = useMemo(() => {
    const inProgress = myTasks.filter(
      (task) => task.status === "IN_PROGRESS",
    ).length;
    const done = myTasks.filter((task) => task.status === "DONE").length;
    return {
      workspaces: workspaces.length,
      open: myTasks.filter((task) => task.status !== "DONE").length,
      inProgress,
      done,
    };
  }, [workspaces.length, myTasks]);

  const activeTasksPreview = useMemo(
    () => myTasks.filter((task) => task.status !== "DONE").slice(0, 5),
    [myTasks],
  );

  const statusBadge = (status: MyTask["status"]) => {
    if (status === "DONE") {
      return {
        label: tCol("done"),
        cls: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
      };
    }
    if (status === "IN_PROGRESS") {
      return {
        label: tCol("inProgress"),
        cls: "bg-amber-500/10 text-amber-400 border-amber-500/20",
      };
    }
    if (status === "IN_REVIEW") {
      return {
        label: tCol("inReview"),
        cls: "bg-violet-500/10 text-violet-400 border-violet-500/20",
      };
    }
    return {
      label: tCol("todo"),
      cls: "bg-zinc-800 text-zinc-300 border-zinc-700",
    };
  };

  const priorityBadge = (priority: MyTask["priority"]) => {
    if (priority === "URGENT") {
      return { label: tPri("urgent"), cls: "text-red-400" };
    }
    if (priority === "HIGH") {
      return { label: tPri("high"), cls: "text-rose-400" };
    }
    if (priority === "LOW") {
      return { label: tPri("low"), cls: "text-zinc-400" };
    }
    return { label: tPri("medium"), cls: "text-amber-400" };
  };

  return (
    <div className="min-h-screen w-full bg-[#09090B] text-zinc-100">
      <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8 ps-14 lg:ps-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-zinc-800/80">
          <div className="space-y-1">
            {user && (
              <p className="text-xs text-zinc-500 font-medium">
                {t("welcome")},{" "}
                <span className="text-zinc-300">
                  {user.name || user.username || user.email}
                </span>
              </p>
            )}
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
              {t("title")}
            </h1>
            <p className="text-xs sm:text-sm text-zinc-400">{t("subtitle")}</p>
          </div>

          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 font-semibold text-xs text-white transition-colors cursor-pointer self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>{t("createNew")}</span>
          </button>
        </div>

        {/* Summary KPI Strip */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="rounded-xl bg-[#111114] border border-zinc-800/90 p-4">
            <div className="flex items-center justify-between text-xs text-zinc-400 mb-2">
              <span>{tp("workspacesCount")}</span>
              <Layers className="w-4 h-4 text-zinc-500" />
            </div>
            <p className="text-2xl font-bold text-white tabular-nums">
              {stats.workspaces}
            </p>
          </div>

          <div className="rounded-xl bg-[#111114] border border-zinc-800/90 p-4">
            <div className="flex items-center justify-between text-xs text-zinc-400 mb-2">
              <span>{tp("openTasks")}</span>
              <CircleDot className="w-4 h-4 text-blue-400" />
            </div>
            <p className="text-2xl font-bold text-white tabular-nums">
              {stats.open}
            </p>
          </div>

          <div className="rounded-xl bg-[#111114] border border-zinc-800/90 p-4">
            <div className="flex items-center justify-between text-xs text-zinc-400 mb-2">
              <span>{tp("inProgress")}</span>
              <Clock3 className="w-4 h-4 text-amber-400" />
            </div>
            <p className="text-2xl font-bold text-white tabular-nums">
              {stats.inProgress}
            </p>
          </div>

          <div className="rounded-xl bg-[#111114] border border-zinc-800/90 p-4">
            <div className="flex items-center justify-between text-xs text-zinc-400 mb-2">
              <span>{tp("completedTasks")}</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            </div>
            <p className="text-2xl font-bold text-white tabular-nums">
              {stats.done}
            </p>
          </div>
        </section>

        {/* Error Alert */}
        {error && (
          <div className="flex items-center justify-between gap-3 rounded-xl bg-rose-500/10 p-4 text-xs sm:text-sm text-rose-300 border border-rose-500/20">
            <div className="flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
              <span>{error}</span>
            </div>
            <button
              onClick={loadDashboardData}
              className="inline-flex items-center gap-1 font-semibold text-rose-400 hover:text-rose-300 underline cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{t("retry")}</span>
            </button>
          </div>
        )}

        {/* Active Tasks Snapshot */}
        {!loading && !error && (
          <section className="rounded-xl bg-[#111114] border border-zinc-800/90 overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800/80">
              <h2 className="text-sm font-semibold text-white">
                {tp("recentTasks")}
              </h2>
              <Link
                href="/dashboard/tasks"
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-400 hover:text-blue-300 transition-colors"
              >
                <span>{tp("viewAllTasks")}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {activeTasksPreview.length === 0 ? (
              <p className="px-4 py-6 text-xs text-zinc-500 text-center">
                {tp("noActiveTasks")}
              </p>
            ) : (
              <div className="divide-y divide-zinc-800/70">
                {activeTasksPreview.map((task) => {
                  const sb = statusBadge(task.status);
                  const pb = priorityBadge(task.priority);
                  return (
                    <Link
                      key={task.id}
                      href={`/dashboard/${task.project.workspaceId}/projects/${task.projectId}`}
                      className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-zinc-900/70 transition-colors"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-xs sm:text-sm font-medium text-zinc-100 truncate">
                          {task.title}
                        </p>
                        <p className="text-[11px] text-zinc-500 truncate mt-0.5">
                          {task.project.workspace.name} / {task.project.name}
                        </p>
                      </div>

                      <div className="flex items-center gap-2.5 flex-shrink-0">
                        <span className={`text-[11px] font-medium ${pb.cls}`}>
                          {pb.label}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[11px] font-medium border ${sb.cls}`}
                        >
                          {sb.label}
                        </span>
                        {task.dueDate && (
                          <span className="hidden sm:inline text-[11px] text-zinc-500 tabular-nums">
                            {new Date(task.dueDate).toLocaleDateString(
                              locale === "ar" ? "ar-EG" : "en-US",
                              { month: "short", day: "numeric" },
                            )}
                          </span>
                        )}
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* Workspaces Section */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-zinc-200">
              {tp("workspacesSection")}
            </h2>
            <span className="text-xs text-zinc-500 tabular-nums">
              {workspaces.length}
            </span>
          </div>

          {loading && <WorkspaceSkeleton />}

          {!loading && !error && workspaces.length === 0 && (
            <div className="rounded-xl bg-[#111114] border border-zinc-800/90 p-10 text-center space-y-4 max-w-md mx-auto my-8">
              <div className="h-11 w-11 rounded-xl bg-blue-600/10 border border-blue-500/20 flex items-center justify-center text-blue-400 mx-auto">
                <FolderPlus className="w-5 h-5" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-base font-semibold text-white">
                  {t("emptyState.title")}
                </h3>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  {t("emptyState.desc")}
                </p>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 font-semibold text-xs text-white transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{t("emptyState.action")}</span>
              </button>
            </div>
          )}

          {!loading && !error && workspaces.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {workspaces.map((workspace) => (
                <WorkspaceCard key={workspace.id} workspace={workspace} />
              ))}

              <button
                onClick={() => setIsCreateModalOpen(true)}
                className="rounded-xl border border-dashed border-zinc-800 hover:border-zinc-600 bg-[#0C0C0F] hover:bg-[#111114] p-6 flex flex-col items-center justify-center text-center gap-2.5 transition-colors cursor-pointer group min-h-[176px]"
              >
                <div className="h-9 w-9 rounded-lg bg-zinc-900 border border-zinc-800 group-hover:border-zinc-700 flex items-center justify-center text-zinc-400 group-hover:text-white transition-colors">
                  <Plus className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-zinc-200 group-hover:text-white transition-colors">
                    {t("newWorkspaceCard")}
                  </h4>
                  <p className="text-xs text-zinc-500 mt-1 max-w-[210px]">
                    {t("newWorkspaceCardDesc")}
                  </p>
                </div>
              </button>
            </div>
          )}
        </section>
      </div>

      <CreateWorkspaceModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSuccess={loadDashboardData}
      />
    </div>
  );
}
