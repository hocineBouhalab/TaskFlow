"use client";

import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/routing";
import { useParams } from "next/navigation";
import {
  dashboardService,
  Workspace,
  WorkspaceAnalytics,
} from "@/services/dashboard.service";
import { projectService, Project } from "@/services/project.service";
import { getApiErrorMessage } from "@/lib/api-client";
import AnalyticsOverview from "@/components/dashboard/AnalyticsOverview";
import ProjectCard from "@/components/dashboard/ProjectCard";
import CreateProjectModal from "@/components/dashboard/CreateProjectModal";
import AddExistingMemberModal from "@/components/dashboard/AddExistingMemberModal";
import {
  Layers,
  Plus,
  UserPlus,
  FolderPlus,
  AlertCircle,
  RefreshCw,
  ShieldCheck,
  User,
} from "lucide-react";

export default function WorkspaceDetailPage() {
  const t = useTranslations("WorkspacePage");
  const tDash = useTranslations("Dashboard");

  const routeParams = useParams();
  const workspaceId = (routeParams?.workspaceId as string) || "";

  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [analytics, setAnalytics] = useState<WorkspaceAnalytics | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);

  const [loadingWorkspace, setLoadingWorkspace] = useState(true);
  const [loadingAnalytics, setLoadingAnalytics] = useState(true);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isCreateProjectOpen, setIsCreateProjectOpen] = useState(false);
  const [isInviteMemberOpen, setIsInviteMemberOpen] = useState(false);

  // 1. Fetch current workspace info
  const loadWorkspace = useCallback(async () => {
    try {
      setLoadingWorkspace(true);
      const workspaces = await dashboardService.getMyWorkspaces();
      const current = workspaces.find((w) => w.id === workspaceId);
      if (current) {
        setWorkspace(current);
      } else {
        setError(
          "لم يتم العثور على مساحة العمل المطلوبة أو ليس لديك صلاحية الوصول إليها.",
        );
      }
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, "فشل تحميل مساحة العمل"));
    } finally {
      setLoadingWorkspace(false);
    }
  }, [workspaceId]);

  // 2. Fetch workspace analytics
  const loadAnalytics = useCallback(async () => {
    try {
      setLoadingAnalytics(true);
      const data = await dashboardService.getWorkspaceAnalytics(workspaceId);
      setAnalytics(data);
    } catch {
      // Analytics might be empty for new workspaces
      setAnalytics(null);
    } finally {
      setLoadingAnalytics(false);
    }
  }, [workspaceId]);

  // 3. Fetch workspace projects
  const loadProjects = useCallback(async () => {
    try {
      setLoadingProjects(true);
      const data = await projectService.getWorkspaceProjects(workspaceId);
      setProjects(data || []);
    } catch {
      setProjects([]);
    } finally {
      setLoadingProjects(false);
    }
  }, [workspaceId]);

  const loadAll = useCallback(() => {
    setError(null);
    loadWorkspace();
    loadAnalytics();
    loadProjects();
  }, [loadWorkspace, loadAnalytics, loadProjects]);

  useEffect(() => {
    if (!workspaceId) return;
    let isMounted = true;

    dashboardService
      .getMyWorkspaces()
      .then((workspaces) => {
        if (!isMounted) return;
        const current = workspaces.find((w) => w.id === workspaceId);
        if (current) {
          setWorkspace(current);
          setError(null);
        } else {
          setError(
            "لم يتم العثور على مساحة العمل المطلوبة أو ليس لديك صلاحية الوصول إليها.",
          );
        }
      })
      .catch((err: unknown) => {
        if (isMounted) {
          setError(getApiErrorMessage(err, "فشل تحميل مساحة العمل"));
        }
      })
      .finally(() => {
        if (isMounted) setLoadingWorkspace(false);
      });

    dashboardService
      .getWorkspaceAnalytics(workspaceId)
      .then((data) => {
        if (isMounted) setAnalytics(data);
      })
      .catch(() => {
        if (isMounted) setAnalytics(null);
      })
      .finally(() => {
        if (isMounted) setLoadingAnalytics(false);
      });

    projectService
      .getWorkspaceProjects(workspaceId)
      .then((data) => {
        if (isMounted) setProjects(data || []);
      })
      .catch(() => {
        if (isMounted) setProjects([]);
      })
      .finally(() => {
        if (isMounted) setLoadingProjects(false);
      });

    return () => {
      isMounted = false;
    };
  }, [workspaceId]);

  const handleDeleteProject = async (projectId: string) => {
    try {
      await projectService.deleteProject(projectId);
      loadProjects();
      loadAnalytics();
    } catch (err: unknown) {
      alert(getApiErrorMessage(err, "فشل حذف المشروع"));
    }
  };

  const isAdmin = workspace?.role === "WORKSPACE_ADMIN";
  const isManager = workspace?.role === "PROJECT_MANAGER";

  return (
    <div className="min-h-screen w-full bg-[#09090B] text-zinc-100">
      {/* Top Navbar */}
      <header className="sticky top-0 z-20 w-full border-b border-zinc-800/80 bg-[#09090B]/95">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between ps-14 lg:ps-8">
          <div className="flex items-center gap-2.5 text-xs">
            <Link
              href="/dashboard"
              className="flex items-center gap-2 font-medium text-zinc-400 hover:text-white transition-colors"
            >
              <Layers className="h-3.5 w-3.5 text-blue-400" />
              <span>{t("backToWorkspaces")}</span>
            </Link>

            <span className="text-zinc-600">/</span>

            <span className="font-semibold text-zinc-200 truncate max-w-[180px] sm:max-w-xs">
              {workspace?.name || (loadingWorkspace ? "..." : "")}
            </span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8">
        {/* Workspace Title & Controls Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-zinc-800/80">
          <div className="space-y-1.5">
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                {workspace?.name}
              </h1>

              {workspace && (
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium border ${
                    isAdmin
                      ? "bg-blue-500/10 text-blue-400 border-blue-500/25"
                      : isManager
                        ? "bg-amber-500/10 text-amber-400 border-amber-500/25"
                        : "bg-zinc-800 text-zinc-300 border-zinc-700"
                  }`}
                >
                  {isAdmin ? (
                    <ShieldCheck className="w-3 h-3" />
                  ) : (
                    <User className="w-3 h-3" />
                  )}
                  <span>
                    {isAdmin
                      ? tDash("roles.admin")
                      : isManager
                        ? tDash("roles.manager")
                        : tDash("roles.member")}
                  </span>
                </span>
              )}
            </div>

            <p className="text-xs sm:text-sm text-zinc-400 max-w-2xl leading-relaxed">
              {workspace?.description || tDash("noDescription")}
            </p>
          </div>

          <div className="flex items-center gap-2.5 self-start sm:self-auto flex-wrap">
            {isAdmin && (
              <button
                onClick={() => setIsInviteMemberOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#111114] hover:bg-zinc-800 border border-zinc-800 font-semibold text-xs text-zinc-200 transition-colors cursor-pointer"
              >
                <UserPlus className="w-4 h-4 text-zinc-400" />
                <span>{t("addExistingMember")}</span>
              </button>
            )}

            {(isAdmin || isManager) && (
              <button
                onClick={() => setIsCreateProjectOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 font-semibold text-xs text-white transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{t("newProject")}</span>
              </button>
            )}
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="flex items-center justify-between gap-3 rounded-xl bg-rose-500/10 p-4 text-xs sm:text-sm text-rose-300 border border-rose-500/20">
            <div className="flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
              <span>{error}</span>
            </div>
            <button
              onClick={loadAll}
              className="inline-flex items-center gap-1 font-semibold text-rose-400 hover:text-rose-300 underline cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>إعادة المحاولة</span>
            </button>
          </div>
        )}

        {/* Section 1: Real-time Analytics Overview */}
        <section className="space-y-3">
          <AnalyticsOverview analytics={analytics} loading={loadingAnalytics} />
        </section>

        {/* Section 2: Projects Grid */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <h2 className="text-sm font-semibold text-zinc-200">
                {t("projects")}
              </h2>
              <span className="text-xs font-medium px-2 py-0.5 rounded-md bg-zinc-900 text-zinc-400 border border-zinc-800 tabular-nums">
                {projects.length}
              </span>
            </div>
          </div>

          {loadingProjects && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="rounded-xl bg-[#111114] border border-zinc-800/80 p-5 space-y-4"
                >
                  <div className="h-5 w-36 bg-zinc-800 rounded-md" />
                  <div className="h-4 w-full bg-zinc-900 rounded" />
                  <div className="h-8 w-24 bg-zinc-800 rounded-lg pt-4" />
                </div>
              ))}
            </div>
          )}

          {!loadingProjects && projects.length === 0 && (
            <div className="rounded-xl bg-[#111114] border border-zinc-800/90 p-10 text-center space-y-4 max-w-md mx-auto my-8">
              <div className="h-11 w-11 rounded-xl bg-blue-600/10 border border-blue-500/20 flex items-center justify-center text-blue-400 mx-auto">
                <FolderPlus className="w-5 h-5" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-base font-semibold text-white">
                  {t("emptyProjects")}
                </h3>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  {t("emptyProjectsDesc")}
                </p>
              </div>
              {(isAdmin || isManager) && (
                <button
                  onClick={() => setIsCreateProjectOpen(true)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 font-semibold text-xs text-white transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>{t("createFirstProject")}</span>
                </button>
              )}
            </div>
          )}

          {!loadingProjects && projects.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {projects.map((project) => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  workspaceId={workspaceId}
                  canDelete={isAdmin}
                  onDelete={handleDeleteProject}
                />
              ))}

              {(isAdmin || isManager) && (
                <button
                  onClick={() => setIsCreateProjectOpen(true)}
                  className="rounded-xl border border-dashed border-zinc-800 hover:border-zinc-600 bg-[#0C0C0F] hover:bg-[#111114] p-6 flex flex-col items-center justify-center text-center gap-2.5 transition-colors cursor-pointer group min-h-[176px]"
                >
                  <div className="h-9 w-9 rounded-lg bg-zinc-900 border border-zinc-800 group-hover:border-zinc-700 flex items-center justify-center text-zinc-400 group-hover:text-white transition-colors">
                    <Plus className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-zinc-200 group-hover:text-white transition-colors">
                      {t("newProject")}
                    </h4>
                    <p className="text-xs text-zinc-500 mt-1 max-w-[200px]">
                      {t("createProjectModal.subtitle")}
                    </p>
                  </div>
                </button>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Modals */}
      <CreateProjectModal
        isOpen={isCreateProjectOpen}
        onClose={() => setIsCreateProjectOpen(false)}
        onSuccess={() => {
          loadProjects();
          loadAnalytics();
        }}
        workspaceId={workspaceId}
      />

      <AddExistingMemberModal
        isOpen={isInviteMemberOpen}
        onClose={() => setIsInviteMemberOpen(false)}
        onSuccess={() => {
          loadWorkspace();
        }}
        workspaceId={workspaceId}
      />
    </div>
  );
}
