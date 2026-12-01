"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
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
import LocaleSwitcher from "@/components/LocaleSwitcher";
import AnalyticsOverview from "@/components/dashboard/AnalyticsOverview";
import ProjectCard from "@/components/dashboard/ProjectCard";
import CreateProjectModal from "@/components/dashboard/CreateProjectModal";
import InviteMemberModal from "@/components/dashboard/InviteMemberModal";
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
  const currentYear = useSyncExternalStore(
    () => () => {},
    () => new Date().getFullYear(),
    () => 2026,
  );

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
    <div className="min-h-screen w-full flex flex-col justify-between bg-[#08090e] text-slate-100 selection:bg-indigo-500/20">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 w-full border-b border-white/[0.06] bg-[#08090e]/80 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          {/* Breadcrumb Navigation */}
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="flex items-center gap-2 text-xs font-medium text-slate-400 hover:text-white transition-colors"
            >
              <div className="h-7 w-7 rounded-lg bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center">
                <Layers className="h-3.5 w-3.5 text-indigo-400" />
              </div>
              <span>{t("backToWorkspaces")}</span>
            </Link>

            <span className="text-slate-600">/</span>

            <span className="text-xs font-bold text-slate-200 truncate max-w-[180px] sm:max-w-xs">
              {workspace?.name || (loadingWorkspace ? "..." : "")}
            </span>
          </div>

          {/* Right Action Menu */}
          <div className="flex items-center gap-3">
            <LocaleSwitcher />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Workspace Title & Controls Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/[0.06]">
          <div className="space-y-1.5">
            <div className="flex items-center gap-3">
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                {workspace?.name}
              </h1>

              {/* Role Badge */}
              {workspace && (
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                    isAdmin
                      ? "bg-indigo-500/15 text-indigo-300 border-indigo-500/30"
                      : isManager
                        ? "bg-amber-500/15 text-amber-300 border-amber-500/30"
                        : "bg-slate-700/40 text-slate-300 border-slate-600/40"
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

            <p className="text-xs sm:text-sm text-slate-400 max-w-2xl leading-relaxed">
              {workspace?.description || tDash("noDescription")}
            </p>
          </div>

          {/* Action Buttons (Admins & Managers) */}
          <div className="flex items-center gap-2.5 self-start sm:self-auto flex-wrap">
            {isAdmin && (
              <button
                onClick={() => setIsInviteMemberOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.09] border border-white/10 hover:border-white/20 font-semibold text-xs text-slate-200 transition-all cursor-pointer"
              >
                <UserPlus className="w-4 h-4 text-slate-400" />
                <span>{t("inviteMember")}</span>
              </button>
            )}

            {(isAdmin || isManager) && (
              <button
                onClick={() => setIsCreateProjectOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 active:scale-[0.99] font-semibold text-xs text-white shadow-md shadow-indigo-600/20 hover:shadow-indigo-600/30 transition-all cursor-pointer"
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
              className="inline-flex items-center gap-1 font-semibold text-rose-400 hover:text-rose-300 underline"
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
        <section className="space-y-4 pt-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <h2 className="text-lg font-bold text-white tracking-tight">
                {t("projects")}
              </h2>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-white/[0.06] text-slate-400 border border-white/[0.08]">
                {projects.length}
              </span>
            </div>
          </div>

          {/* Projects Loading State */}
          {loadingProjects && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-pulse">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="rounded-2xl bg-[#0e111a]/60 border border-white/[0.06] p-6 space-y-4"
                >
                  <div className="h-5 w-36 bg-white/10 rounded-md" />
                  <div className="h-4 w-full bg-white/5 rounded" />
                  <div className="h-8 w-24 bg-white/10 rounded-lg pt-4" />
                </div>
              ))}
            </div>
          )}

          {/* Empty Projects State */}
          {!loadingProjects && projects.length === 0 && (
            <div className="rounded-2xl bg-[#0e111a]/60 border border-white/[0.08] p-10 text-center space-y-4 max-w-md mx-auto my-8 backdrop-blur-xl">
              <div className="h-12 w-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 mx-auto">
                <FolderPlus className="w-6 h-6" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-lg font-bold text-white">
                  {t("emptyProjects")}
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  {t("emptyProjectsDesc")}
                </p>
              </div>
              {(isAdmin || isManager) && (
                <button
                  onClick={() => setIsCreateProjectOpen(true)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 font-semibold text-xs text-white transition-all cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>{t("createFirstProject")}</span>
                </button>
              )}
            </div>
          )}

          {/* Projects Cards Grid */}
          {!loadingProjects && projects.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {projects.map((project) => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  workspaceId={workspaceId}
                  canDelete={isAdmin}
                  onDelete={handleDeleteProject}
                />
              ))}

              {/* Dashed Add Project Card (Admins / Managers) */}
              {(isAdmin || isManager) && (
                <button
                  onClick={() => setIsCreateProjectOpen(true)}
                  className="rounded-2xl border-2 border-dashed border-white/[0.1] hover:border-indigo-500/40 bg-white/[0.01] hover:bg-white/[0.03] p-6 flex flex-col items-center justify-center text-center gap-3 transition-all duration-200 cursor-pointer group min-h-[190px]"
                >
                  <div className="h-10 w-10 rounded-xl bg-white/[0.04] group-hover:bg-indigo-500/15 border border-white/[0.08] group-hover:border-indigo-500/30 flex items-center justify-center text-slate-400 group-hover:text-indigo-400 transition-colors">
                    <Plus className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-slate-200 group-hover:text-white transition-colors">
                      {t("newProject")}
                    </h4>
                    <p className="text-xs text-slate-500 mt-1 max-w-[200px]">
                      {t("createProjectModal.subtitle")}
                    </p>
                  </div>
                </button>
              )}
            </div>
          )}
        </section>
      </main>

      {/* Footer */}
      <footer className="w-full py-6 text-center text-[11px] text-slate-500 border-t border-white/[0.04]">
        © {currentYear} TaskFlow. All rights reserved.
      </footer>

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

      <InviteMemberModal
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
