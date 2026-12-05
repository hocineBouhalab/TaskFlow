"use client";

import { WorkspaceAnalytics } from "@/services/dashboard.service";
import { useTranslations } from "next-intl";
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  TrendingUp,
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
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 animate-pulse">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="rounded-xl bg-[#111114] border border-zinc-800/80 p-4 space-y-3"
          >
            <div className="h-4 w-24 bg-zinc-800 rounded" />
            <div className="h-7 w-14 bg-zinc-800 rounded" />
          </div>
        ))}
      </div>
    );
  }

  const overview = analytics?.overview || {
    totalTasks: 0,
    completedTasks: 0,
    inProgressTasks: 0,
    inReviewTasks: 0,
    todoTasks: 0,
    completionRate: 0,
  };

  const priority = analytics?.priorityBreakdown || {
    URGENT: 0,
    HIGH: 0,
    MEDIUM: 0,
    LOW: 0,
  };

  const overdue = analytics?.overdueTasksCount || 0;

  const priorityTotal =
    priority.URGENT + priority.HIGH + priority.MEDIUM + priority.LOW;
  const priorityPercentage = (count: number) =>
    priorityTotal > 0 ? (count / priorityTotal) * 100 : 0;
  const urgentPercent = priorityPercentage(priority.URGENT);
  const highPercent = priorityPercentage(priority.HIGH);
  const medPercent = priorityPercentage(priority.MEDIUM);
  const lowPercent = priorityPercentage(priority.LOW);

  return (
    <div className="space-y-3">
      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-xl bg-[#111114] border border-zinc-800/90 p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-zinc-400 font-medium">
            <span>{t("completionRate")}</span>
            <TrendingUp className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-white tabular-nums">
              {overview.completionRate}%
            </span>
          </div>
          <div className="w-full h-1.5 bg-zinc-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-500 rounded-full transition-all duration-300"
              style={{ width: `${overview.completionRate}%` }}
            />
          </div>
        </div>

        <div className="rounded-xl bg-[#111114] border border-zinc-800/90 p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-zinc-400 font-medium">
            <span>{t("completed")}</span>
            <CheckCircle2 className="w-4 h-4 text-blue-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-white tabular-nums">
              {overview.completedTasks}
            </span>
            <span className="text-xs text-zinc-500 tabular-nums">
              / {overview.totalTasks}
            </span>
          </div>
          <p className="text-[11px] text-zinc-500 truncate">
            {overview.todoTasks} {t("todo")}
          </p>
        </div>

        <div className="rounded-xl bg-[#111114] border border-zinc-800/90 p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-zinc-400 font-medium">
            <span>{t("inProgress")}</span>
            <Clock className="w-4 h-4 text-amber-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-white tabular-nums">
              {overview.inProgressTasks}
            </span>
          </div>
          <p className="text-[11px] text-zinc-500 truncate">
            {overview.inReviewTasks} {t("inReview")}
          </p>
        </div>

        <div
          className={`rounded-xl border p-4 space-y-2 ${
            overdue > 0
              ? "bg-rose-500/[0.06] border-rose-500/30"
              : "bg-[#111114] border-zinc-800/90"
          }`}
        >
          <div className="flex items-center justify-between text-xs font-medium">
            <span className={overdue > 0 ? "text-rose-300" : "text-zinc-400"}>
              {t("overdue")}
            </span>
            <AlertTriangle
              className={`w-4 h-4 ${
                overdue > 0 ? "text-rose-400" : "text-zinc-500"
              }`}
            />
          </div>
          <div className="flex items-baseline gap-2">
            <span
              className={`text-2xl font-bold tabular-nums ${
                overdue > 0 ? "text-rose-400" : "text-white"
              }`}
            >
              {overdue}
            </span>
          </div>
          <p
            className={`text-[11px] truncate ${
              overdue > 0 ? "text-rose-400/80 font-medium" : "text-zinc-500"
            }`}
          >
            {overdue > 0 ? "تتطلب اهتماماً فورياً" : "لا توجد مهام متأخرة"}
          </p>
        </div>
      </div>

      {/* Priority Distribution Bar */}
      {overview.totalTasks > 0 && priorityTotal > 0 && (
        <div className="rounded-xl bg-[#111114] border border-zinc-800/90 p-4 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-zinc-400 font-medium">
              {t("priorityTitle")}
            </span>
            <div className="flex flex-wrap items-center justify-end gap-3 text-[11px]">
              <span className="flex items-center gap-1 text-red-400">
                <span className="w-2 h-2 rounded-full bg-red-500" />
                {t("urgent")} ({priority.URGENT})
              </span>
              <span className="flex items-center gap-1 text-rose-400">
                <span className="w-2 h-2 rounded-full bg-rose-500" />
                {t("high")} ({priority.HIGH})
              </span>
              <span className="flex items-center gap-1 text-amber-400">
                <span className="w-2 h-2 rounded-full bg-amber-500" />
                {t("medium")} ({priority.MEDIUM})
              </span>
              <span className="flex items-center gap-1 text-blue-400">
                <span className="w-2 h-2 rounded-full bg-blue-500" />
                {t("low")} ({priority.LOW})
              </span>
            </div>
          </div>
          <div className="h-1.5 w-full rounded-full bg-zinc-800 flex overflow-hidden gap-0.5">
            {urgentPercent > 0 && (
              <div
                style={{ width: `${urgentPercent}%` }}
                className="h-full bg-red-500 transition-all duration-300"
                title={`${t("urgent")}: ${Math.round(urgentPercent)}%`}
              />
            )}
            {highPercent > 0 && (
              <div
                style={{ width: `${highPercent}%` }}
                className="h-full bg-rose-500 transition-all duration-300"
                title={`${t("high")}: ${Math.round(highPercent)}%`}
              />
            )}
            {medPercent > 0 && (
              <div
                style={{ width: `${medPercent}%` }}
                className="h-full bg-amber-500 transition-all duration-300"
                title={`${t("medium")}: ${Math.round(medPercent)}%`}
              />
            )}
            {lowPercent > 0 && (
              <div
                style={{ width: `${lowPercent}%` }}
                className="h-full bg-blue-500 transition-all duration-300"
                title={`${t("low")}: ${Math.round(lowPercent)}%`}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
