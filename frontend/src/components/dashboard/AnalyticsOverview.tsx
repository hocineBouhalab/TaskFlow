"use client";

import { WorkspaceAnalytics } from "@/services/dashboard.service";
import { useTranslations } from "next-intl";
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  TrendingUp,
  ListTodo,
} from "lucide-react";

interface AnalyticsOverviewProps {
  analytics: WorkspaceAnalytics | null;
  loading: boolean;
}

export default function AnalyticsOverview({
  analytics,
  loading,
}: AnalyticsOverviewProps) {
  const t = useTranslations("WorkspacePage.kpis");

  if (loading) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 animate-pulse">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="rounded-2xl bg-[#0e111a]/60 border border-white/[0.06] p-5 space-y-3"
          >
            <div className="h-4 w-24 bg-white/10 rounded" />
            <div className="h-8 w-16 bg-white/15 rounded" />
          </div>
        ))}
      </div>
    );
  }

  const overview = analytics?.overview || {
    totalTasks: 0,
    completedTasks: 0,
    inProgressTasks: 0,
    todoTasks: 0,
    completionRate: 0,
  };

  const priority = analytics?.priorityBreakdown || {
    HIGH: 0,
    MEDIUM: 0,
    LOW: 0,
  };

  const overdue = analytics?.overdueTasksCount || 0;

  // Calculate priority percentages
  const priorityTotal = priority.HIGH + priority.MEDIUM + priority.LOW;
  const highPercent =
    priorityTotal > 0 ? Math.round((priority.HIGH / priorityTotal) * 100) : 0;
  const medPercent =
    priorityTotal > 0 ? Math.round((priority.MEDIUM / priorityTotal) * 100) : 0;
  const lowPercent =
    priorityTotal > 0 ? 100 - highPercent - medPercent : 0;

  return (
    <div className="space-y-4">
      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* 1. Completion Rate */}
        <div className="rounded-2xl bg-[#0e111a]/80 border border-white/[0.08] p-5 backdrop-blur-xl shadow-lg shadow-black/20 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400 font-medium">
            <span>{t("completionRate")}</span>
            <TrendingUp className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              {overview.completionRate}%
            </span>
          </div>
          {/* Progress bar */}
          <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-500 rounded-full transition-all duration-500"
              style={{ width: `${overview.completionRate}%` }}
            />
          </div>
        </div>

        {/* 2. Completed Tasks */}
        <div className="rounded-2xl bg-[#0e111a]/80 border border-white/[0.08] p-5 backdrop-blur-xl shadow-lg shadow-black/20 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400 font-medium">
            <span>{t("completed")}</span>
            <CheckCircle2 className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              {overview.completedTasks}
            </span>
            <span className="text-xs text-slate-500">
              / {overview.totalTasks}
            </span>
          </div>
          <p className="text-[11px] text-slate-500 truncate">
            {overview.todoTasks} {t("todo")}
          </p>
        </div>

        {/* 3. In Progress Tasks */}
        <div className="rounded-2xl bg-[#0e111a]/80 border border-white/[0.08] p-5 backdrop-blur-xl shadow-lg shadow-black/20 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400 font-medium">
            <span>{t("inProgress")}</span>
            <Clock className="w-4 h-4 text-amber-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              {overview.inProgressTasks}
            </span>
          </div>
          <p className="text-[11px] text-slate-500 truncate">
            {t("inProgress")}
          </p>
        </div>

        {/* 4. Overdue Tasks */}
        <div
          className={`rounded-2xl border p-5 backdrop-blur-xl shadow-lg shadow-black/20 space-y-2 ${
            overdue > 0
              ? "bg-rose-500/[0.06] border-rose-500/30"
              : "bg-[#0e111a]/80 border-white/[0.08]"
          }`}
        >
          <div className="flex items-center justify-between text-xs font-medium">
            <span className={overdue > 0 ? "text-rose-300" : "text-slate-400"}>
              {t("overdue")}
            </span>
            <AlertTriangle
              className={`w-4 h-4 ${
                overdue > 0 ? "text-rose-400 animate-pulse" : "text-slate-500"
              }`}
            />
          </div>
          <div className="flex items-baseline gap-2">
            <span
              className={`text-2xl sm:text-3xl font-extrabold tracking-tight ${
                overdue > 0 ? "text-rose-400" : "text-white"
              }`}
            >
              {overdue}
            </span>
          </div>
          <p
            className={`text-[11px] truncate ${
              overdue > 0 ? "text-rose-400/80 font-medium" : "text-slate-500"
            }`}
          >
            {overdue > 0 ? "تتطلب اهتماماً فورياً" : "لا توجد مهام متأخرة"}
          </p>
        </div>
      </div>

      {/* Priority Distribution Bar (if any tasks exist) */}
      {overview.totalTasks > 0 && priorityTotal > 0 && (
        <div className="rounded-2xl bg-[#0e111a]/60 border border-white/[0.06] p-4 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400 font-medium">
              {t("priorityTitle")}
            </span>
            <div className="flex items-center gap-3 text-[11px]">
              <span className="flex items-center gap-1 text-rose-400">
                <span className="w-2 h-2 rounded-full bg-rose-500" />
                {t("high")} ({priority.HIGH})
              </span>
              <span className="flex items-center gap-1 text-amber-400">
                <span className="w-2 h-2 rounded-full bg-amber-500" />
                {t("medium")} ({priority.MEDIUM})
              </span>
              <span className="flex items-center gap-1 text-indigo-400">
                <span className="w-2 h-2 rounded-full bg-indigo-500" />
                {t("low")} ({priority.LOW})
              </span>
            </div>
          </div>
          {/* Segmented Bar */}
          <div className="h-2 w-full rounded-full bg-slate-800 flex overflow-hidden gap-0.5">
            {highPercent > 0 && (
              <div
                style={{ width: `${highPercent}%` }}
                className="h-full bg-rose-500 transition-all duration-300"
                title={`${t("high")}: ${highPercent}%`}
              />
            )}
            {medPercent > 0 && (
              <div
                style={{ width: `${medPercent}%` }}
                className="h-full bg-amber-500 transition-all duration-300"
                title={`${t("medium")}: ${medPercent}%`}
              />
            )}
            {lowPercent > 0 && (
              <div
                style={{ width: `${lowPercent}%` }}
                className="h-full bg-indigo-500 transition-all duration-300"
                title={`${t("low")}: ${lowPercent}%`}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
