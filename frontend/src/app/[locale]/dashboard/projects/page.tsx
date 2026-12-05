"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslations, useLocale } from "next-intl";
import { Link } from "@/i18n/routing";
import { dashboardService, Workspace } from "@/services/dashboard.service";
import { projectService, MyProject } from "@/services/project.service";
import { getApiErrorMessage } from "@/lib/api-client";
import CreateProjectModal from "@/components/dashboard/CreateProjectModal";
import {
  FolderKanban,
  Search,
  Plus,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  Layers,
  CheckSquare,
} from "lucide-react";

export default function AllProjectsPage() {
  const t = useTranslations("DashboardPages.projects");
  const tDash = useTranslations("Dashboard");
  const locale = useLocale();
  const isRtl = locale === "ar";
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  const [projects, setProjects] = useState<MyProject[]>([]);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [workspaceFilter, setWorkspaceFilter] = useState("ALL");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState("");

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [projData, wsData] = await Promise.all([
        projectService.getMyProjects(),
        dashboardService.getMyWorkspaces(),
      ]);
      setProjects(projData || []);
      setWorkspaces(wsData || []);
      const firstAdmin = (wsData || []).find(
        (w) => w.role === "WORKSPACE_ADMIN",
      );
      if (firstAdmin) {
        setSelectedWorkspaceId((prev) => prev || firstAdmin.id);
      }
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, "Failed to load projects"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    Promise.all([
      projectService.getMyProjects(),
      dashboardService.getMyWorkspaces(),
    ])
      .then(([projData, wsData]) => {
        if (!isMounted) return;
        setProjects(projData || []);
        setWorkspaces(wsData || []);
        const firstAdmin = (wsData || []).find(
          (w) => w.role === "WORKSPACE_ADMIN",
        );
        if (firstAdmin) {
          setSelectedWorkspaceId(firstAdmin.id);
        }
      })
      .catch((err: unknown) => {
        if (isMounted) {
          setError(getApiErrorMessage(err, "Failed to load projects"));
        }
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const adminWorkspaces = useMemo(
    () => workspaces.filter((w) => w.role === "WORKSPACE_ADMIN"),
    [workspaces],
  );

  const filteredProjects = useMemo(() => {
    return projects.filter((project) => {
      const matchesWs =
        workspaceFilter === "ALL" || project.workspaceId === workspaceFilter;
      const matchesQuery =
        searchQuery.trim() === "" ||
        project.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (project.description || "")
          .toLowerCase()
          .includes(searchQuery.toLowerCase()) ||
        project.workspace.name
          .toLowerCase()
          .includes(searchQuery.toLowerCase());
      return matchesWs && matchesQuery;
    });
  }, [projects, workspaceFilter, searchQuery]);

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

          {adminWorkspaces.length > 0 && (
            <div className="flex items-center gap-2 self-start sm:self-auto">
              {adminWorkspaces.length > 1 && (
                <select
                  value={selectedWorkspaceId}
                  onChange={(e) => setSelectedWorkspaceId(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-[#111114] border border-zinc-800 text-xs text-zinc-200 focus:outline-none focus:border-blue-500"
                  aria-label={t("selectWorkspace")}
                >
                  {adminWorkspaces.map((ws) => (
                    <option key={ws.id} value={ws.id}>
                      {ws.name}
                    </option>
                  ))}
                </select>
              )}
              <button
                onClick={() => setIsCreateOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 font-semibold text-xs text-white transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{t("newProject")}</span>
              </button>
            </div>
          )}
        </div>

        {/* Filter Toolbar */}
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

          <select
            value={workspaceFilter}
            onChange={(e) => setWorkspaceFilter(e.target.value)}
            className="px-3 py-2 rounded-lg bg-[#111114] border border-zinc-800 text-xs text-zinc-200 focus:outline-none focus:border-blue-500 cursor-pointer"
          >
            <option value="ALL">{t("allWorkspaces")}</option>
            {workspaces.map((ws) => (
              <option key={ws.id} value={ws.id}>
                {ws.name}
              </option>
            ))}
          </select>
        </div>

        {/* Error */}
        {error && (
          <div className="flex items-center gap-2.5 rounded-xl bg-rose-500/10 p-4 text-xs text-rose-300 border border-rose-500/20">
            <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-44 rounded-xl bg-[#111114] border border-zinc-800/80 p-5"
              />
            ))}
          </div>
        )}

        {/* Empty */}
        {!loading && !error && filteredProjects.length === 0 && (
          <div className="rounded-xl bg-[#111114] border border-zinc-800/90 p-10 text-center space-y-3 max-w-md mx-auto my-8">
            <div className="h-10 w-10 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-400 mx-auto">
              <FolderKanban className="w-5 h-5" />
            </div>
            <h3 className="text-base font-semibold text-white">
              {t("emptyTitle")}
            </h3>
            <p className="text-xs text-zinc-400">{t("emptyDesc")}</p>
          </div>
        )}

        {/* Projects Grid */}
        {!loading && !error && filteredProjects.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredProjects.map((project) => (
              <div
                key={project.id}
                className="rounded-xl bg-[#111114] border border-zinc-800/90 hover:border-zinc-700 p-5 flex flex-col justify-between transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-zinc-900 border border-zinc-800 text-[11px] font-medium text-zinc-300 truncate max-w-[180px]">
                      <Layers className="w-3 h-3 text-zinc-500 flex-shrink-0" />
                      <span className="truncate">{project.workspace.name}</span>
                    </span>
                    <span className="text-[11px] text-zinc-500 font-medium">
                      {project.userRole === "WORKSPACE_ADMIN"
                        ? tDash("roles.admin")
                        : project.userRole === "PROJECT_MANAGER"
                          ? tDash("roles.manager")
                          : tDash("roles.member")}
                    </span>
                  </div>

                  <h3 className="text-base font-semibold text-white mb-1.5 line-clamp-1">
                    {project.name}
                  </h3>
                  <p className="text-xs text-zinc-400 line-clamp-2 min-h-[34px] leading-relaxed">
                    {project.description || tDash("noDescription")}
                  </p>
                </div>

                <div className="pt-4 mt-4 border-t border-zinc-800/80 flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs text-zinc-400">
                    <CheckSquare className="w-3.5 h-3.5 text-zinc-500" />
                    <span className="tabular-nums">
                      {project._count?.tasks ?? 0} {t("tasksLabel")}
                    </span>
                  </div>

                  <Link
                    href={`/dashboard/${project.workspaceId}/projects/${project.id}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-400 hover:text-blue-300 transition-colors"
                  >
                    <span>{t("openBoard")}</span>
                    <ArrowIcon className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {selectedWorkspaceId && (
        <CreateProjectModal
          isOpen={isCreateOpen}
          onClose={() => setIsCreateOpen(false)}
          onSuccess={loadData}
          workspaceId={selectedWorkspaceId}
        />
      )}
    </div>
  );
}
