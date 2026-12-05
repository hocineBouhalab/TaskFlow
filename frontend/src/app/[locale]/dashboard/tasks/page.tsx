"use client";

import { useEffect, useMemo, useState } from "react";
import { useTranslations, useLocale } from "next-intl";
import { Link } from "@/i18n/routing";
import {
  taskService,
  MyTask,
  TaskStatus,
} from "@/services/task.service";
import { getApiErrorMessage } from "@/lib/api-client";
import {
  Search,
  ListTodo,
  AlertCircle,
  ExternalLink,
  Calendar,
} from "lucide-react";

export default function MyTasksPage() {
  const t = useTranslations("DashboardPages.tasks");
  const tCol = useTranslations("ProjectPage.columns");
  const tPri = useTranslations("ProjectPage.priorities");
  const locale = useLocale();

  const [tasks, setTasks] = useState<MyTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [scope, setScope] = useState<"all" | "assigned" | "created">("all");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [priorityFilter, setPriorityFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    taskService
      .getMyTasks({ scope })
      .then((data) => {
        if (isMounted) {
          setTasks(data || []);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (isMounted) {
          setError(getApiErrorMessage(err, "Failed to load tasks"));
        }
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [scope]);

  const handleScopeChange = (nextScope: "all" | "assigned" | "created") => {
    if (nextScope !== scope) {
      setLoading(true);
      setScope(nextScope);
    }
  };

  const handleStatusChange = async (taskId: string, newStatus: TaskStatus) => {
    const previous = [...tasks];
    setUpdatingTaskId(taskId);
    setTasks((prev) =>
      prev.map((item) =>
        item.id === taskId ? { ...item, status: newStatus } : item,
      ),
    );
    try {
      await taskService.updateTask(taskId, { status: newStatus });
    } catch (err: unknown) {
      setTasks(previous);
      setError(getApiErrorMessage(err, "Failed to update task status"));
    } finally {
      setUpdatingTaskId(null);
    }
  };

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      const matchesStatus =
        statusFilter === "ALL" || task.status === statusFilter;
      const matchesPriority =
        priorityFilter === "ALL" || task.priority === priorityFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        q === "" ||
        task.title.toLowerCase().includes(q) ||
        task.project.name.toLowerCase().includes(q) ||
        task.project.workspace.name.toLowerCase().includes(q);
      return matchesStatus && matchesPriority && matchesQuery;
    });
  }, [tasks, statusFilter, priorityFilter, searchQuery]);

  const priorityMeta = (priority: MyTask["priority"]) => {
    if (priority === "URGENT") {
      return {
        label: tPri("urgent"),
        cls: "bg-red-500/10 text-red-400 border-red-500/20",
      };
    }
    if (priority === "HIGH") {
      return {
        label: tPri("high"),
        cls: "bg-rose-500/10 text-rose-400 border-rose-500/20",
      };
    }
    if (priority === "LOW") {
      return {
        label: tPri("low"),
        cls: "bg-zinc-800 text-zinc-400 border-zinc-700",
      };
    }
    return {
      label: tPri("medium"),
      cls: "bg-amber-500/10 text-amber-400 border-amber-500/20",
    };
  };

  return (
    <div className="min-h-screen w-full bg-[#09090B] text-zinc-100">
      <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6 ps-14 lg:ps-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-zinc-800/80">
          <div className="space-y-1">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
              {t("title")}
            </h1>
            <p className="text-xs sm:text-sm text-zinc-400">{t("subtitle")}</p>
          </div>

          {/* Scope Tabs */}
          <div className="inline-flex rounded-lg bg-[#111114] border border-zinc-800 p-1 self-start sm:self-auto">
            {(["all", "assigned", "created"] as const).map((item) => (
              <button
                key={item}
                onClick={() => handleScopeChange(item)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  scope === item
                    ? "bg-zinc-800 text-white"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {item === "all"
                  ? t("scopeAll")
                  : item === "assigned"
                    ? t("scopeAssigned")
                    : t("scopeCreated")}
              </button>
            ))}
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-zinc-500 absolute start-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t("searchPlaceholder")}
              className="w-full ps-9 pe-3 py-2 rounded-lg bg-[#111114] border border-zinc-800 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-lg bg-[#111114] border border-zinc-800 text-xs text-zinc-200 focus:outline-none focus:border-blue-500 cursor-pointer"
            >
              <option value="ALL">{t("allStatuses")}</option>
              <option value="TODO">{tCol("todo")}</option>
              <option value="IN_PROGRESS">{tCol("inProgress")}</option>
              <option value="IN_REVIEW">{tCol("inReview")}</option>
              <option value="DONE">{tCol("done")}</option>
            </select>

            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="px-3 py-2 rounded-lg bg-[#111114] border border-zinc-800 text-xs text-zinc-200 focus:outline-none focus:border-blue-500 cursor-pointer"
            >
              <option value="ALL">{t("allPriorities")}</option>
              <option value="URGENT">{tPri("urgent")}</option>
              <option value="HIGH">{tPri("high")}</option>
              <option value="MEDIUM">{tPri("medium")}</option>
              <option value="LOW">{tPri("low")}</option>
            </select>
          </div>
        </div>

        {error && (
          <div className="flex items-center gap-2.5 rounded-xl bg-rose-500/10 p-4 text-xs text-rose-300 border border-rose-500/20">
            <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading && (
          <div className="rounded-xl bg-[#111114] border border-zinc-800/90 p-6 space-y-3 animate-pulse">
            {[1, 2, 3, 4].map((row) => (
              <div key={row} className="h-10 rounded-lg bg-zinc-900" />
            ))}
          </div>
        )}

        {!loading && filteredTasks.length === 0 && (
          <div className="rounded-xl bg-[#111114] border border-zinc-800/90 p-10 text-center space-y-3 max-w-md mx-auto my-8">
            <div className="h-10 w-10 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-400 mx-auto">
              <ListTodo className="w-5 h-5" />
            </div>
            <h3 className="text-base font-semibold text-white">
              {t("emptyTitle")}
            </h3>
            <p className="text-xs text-zinc-400">{t("emptyDesc")}</p>
          </div>
        )}

        {!loading && filteredTasks.length > 0 && (
          <div className="rounded-xl bg-[#111114] border border-zinc-800/90 overflow-x-auto">
            <table className="w-full text-start border-collapse min-w-[680px]">
              <thead>
                <tr className="border-b border-zinc-800/80 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                  <th className="py-3 px-4 text-start">{t("colTask")}</th>
                  <th className="py-3 px-4 text-start">{t("colProject")}</th>
                  <th className="py-3 px-4 text-start">{t("colPriority")}</th>
                  <th className="py-3 px-4 text-start">{t("colStatus")}</th>
                  <th className="py-3 px-4 text-start">{t("colDue")}</th>
                  <th className="py-3 px-4 text-end">{t("colAction")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70 text-xs">
                {filteredTasks.map((task) => {
                  const pMeta = priorityMeta(task.priority);
                  return (
                    <tr
                      key={task.id}
                      className="hover:bg-zinc-900/50 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <p className="font-medium text-zinc-100 line-clamp-1">
                          {task.title}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-zinc-400">
                        <span className="truncate block max-w-[180px]">
                          {task.project.workspace.name} / {task.project.name}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-md text-[11px] font-medium border ${pMeta.cls}`}
                        >
                          {pMeta.label}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={task.status}
                          disabled={updatingTaskId === task.id}
                          onChange={(e) =>
                            handleStatusChange(
                              task.id,
                              e.target.value as TaskStatus,
                            )
                          }
                          className="px-2.5 py-1 rounded-md bg-zinc-900 border border-zinc-700 text-[11px] text-zinc-200 focus:outline-none focus:border-blue-500 cursor-pointer disabled:opacity-50"
                        >
                          <option value="TODO">{tCol("todo")}</option>
                          <option value="IN_PROGRESS">
                            {tCol("inProgress")}
                          </option>
                          <option value="IN_REVIEW">
                            {tCol("inReview")}
                          </option>
                          <option value="DONE">{tCol("done")}</option>
                        </select>
                      </td>
                      <td className="py-3 px-4 text-zinc-400 tabular-nums">
                        {task.dueDate ? (
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="w-3 h-3 text-zinc-500" />
                            {new Date(task.dueDate).toLocaleDateString(
                              locale === "ar" ? "ar-EG" : "en-US",
                              { month: "short", day: "numeric" },
                            )}
                          </span>
                        ) : (
                          <span className="text-zinc-600">
                            {t("noDueDate")}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-end">
                        <Link
                          href={`/dashboard/${task.project.workspaceId}/projects/${task.projectId}`}
                          className="inline-flex items-center gap-1 text-blue-400 hover:text-blue-300 font-medium"
                        >
                          <span>{t("open")}</span>
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
