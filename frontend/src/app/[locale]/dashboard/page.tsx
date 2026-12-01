"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { dashboardService, Workspace } from "@/services/dashboard.service";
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
} from "lucide-react";

export default function DashboardPage() {
  const t = useTranslations("Dashboard");
  const { user } = useAuthStore();

  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const currentYear = useSyncExternalStore(
    () => () => {},
    () => new Date().getFullYear().toString(),
    () => "2026",
  );

  const fetchWorkspaces = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await dashboardService.getMyWorkspaces();
      setWorkspaces(data || []);
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, "Failed to load workspaces"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    dashboardService
      .getMyWorkspaces()
      .then((data) => {
        if (isMounted) {
          setWorkspaces(data || []);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (isMounted) {
          setError(getApiErrorMessage(err, "Failed to load workspaces"));
        }
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div className="min-h-screen w-full flex flex-col justify-between bg-[#08090e] text-slate-100 selection:bg-indigo-500/20">
      {/* Main Container */}
      <div className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8 ps-14 lg:ps-6">
        {/* Welcome & Page Title */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/[0.06]">
          <div className="space-y-1">
            {user && (
              <p className="text-xs text-slate-500 font-medium">
                {t("welcome")},{" "}
                <span className="text-slate-300">
                  {user.name || user.username || user.email}
                </span>
              </p>
            )}
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              {t("title")}
            </h1>
            <p className="text-xs sm:text-sm text-slate-400">{t("subtitle")}</p>
          </div>

          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 active:scale-[0.99] font-semibold text-xs text-white shadow-md shadow-indigo-600/20 hover:shadow-indigo-600/30 transition-all duration-200 cursor-pointer self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>{t("createNew")}</span>
          </button>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="flex items-center justify-between gap-3 rounded-xl bg-rose-500/10 p-4 text-xs sm:text-sm text-rose-300 border border-rose-500/20">
            <div className="flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
              <span>{error}</span>
            </div>
            <button
              onClick={fetchWorkspaces}
              className="inline-flex items-center gap-1 font-semibold text-rose-400 hover:text-rose-300 underline"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{t("retry")}</span>
            </button>
          </div>
        )}

        {/* Loading State */}
        {loading && <WorkspaceSkeleton />}

        {/* Empty State */}
        {!loading && !error && workspaces.length === 0 && (
          <div className="rounded-2xl bg-[#0e111a]/60 border border-white/[0.08] p-10 text-center space-y-4 max-w-md mx-auto my-12 backdrop-blur-xl">
            <div className="h-12 w-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 mx-auto">
              <FolderPlus className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-lg font-bold text-white">
                {t("emptyState.title")}
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                {t("emptyState.desc")}
              </p>
            </div>
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 font-semibold text-xs text-white transition-all duration-200 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{t("emptyState.action")}</span>
            </button>
          </div>
        )}

        {/* Workspaces Grid */}
        {!loading && !error && workspaces.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {workspaces.map((workspace) => (
              <WorkspaceCard key={workspace.id} workspace={workspace} />
            ))}

            {/* Dashed Add Card */}
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="rounded-2xl border-2 border-dashed border-white/[0.1] hover:border-indigo-500/40 bg-white/[0.01] hover:bg-white/[0.03] p-6 flex flex-col items-center justify-center text-center gap-3 transition-all duration-200 cursor-pointer group min-h-[190px]"
            >
              <div className="h-10 w-10 rounded-xl bg-white/[0.04] group-hover:bg-indigo-500/15 border border-white/[0.08] group-hover:border-indigo-500/30 flex items-center justify-center text-slate-400 group-hover:text-indigo-400 transition-colors">
                <Plus className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-slate-200 group-hover:text-white transition-colors">
                  {t("newWorkspaceCard")}
                </h4>
                <p className="text-xs text-slate-500 mt-1 max-w-[200px]">
                  {t("newWorkspaceCardDesc")}
                </p>
              </div>
            </button>
          </div>
        )}
      </div>

      {/* Footer */}
      <footer className="w-full py-6 text-center text-[11px] text-slate-500 border-t border-white/[0.04]">
        © {currentYear} TaskFlow. All rights reserved.
      </footer>

      {/* Modal for Creating Workspace */}
      <CreateWorkspaceModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSuccess={fetchWorkspaces}
      />
    </div>
  );
}
