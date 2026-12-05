"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslations, useLocale } from "next-intl";
import {
  dashboardService,
  Workspace,
  WorkspaceMemberItem,
} from "@/services/dashboard.service";
import { getApiErrorMessage } from "@/lib/api-client";
import useAuthStore from "@/stores/auth.store";
import AddExistingMemberModal from "@/components/dashboard/AddExistingMemberModal";
import {
  Users2,
  UserPlus,
  Trash2,
  AlertCircle,
  ShieldCheck,
  User,
} from "lucide-react";

export default function TeamPage() {
  const t = useTranslations("DashboardPages.team");
  const tDash = useTranslations("Dashboard");
  const locale = useLocale();
  const { user } = useAuthStore();

  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string>("");
  const [members, setMembers] = useState<WorkspaceMemberItem[]>([]);
  const [loadingWorkspaces, setLoadingWorkspaces] = useState(true);
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [busyMemberId, setBusyMemberId] = useState<string | null>(null);

  const loadMembers = useCallback(async (wsId: string) => {
    if (!wsId) return;
    try {
      setLoadingMembers(true);
      setError(null);
      const data = await dashboardService.getWorkspaceMembers(wsId);
      setMembers(data || []);
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, "Failed to load members"));
      setMembers([]);
    } finally {
      setLoadingMembers(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    dashboardService
      .getMyWorkspaces()
      .then((wsList) => {
        if (!isMounted) return;
        const list = wsList || [];
        setWorkspaces(list);
        if (list.length > 0) {
          setSelectedWorkspaceId(list[0].id);
        }
      })
      .catch((err: unknown) => {
        if (isMounted) {
          setError(getApiErrorMessage(err, "Failed to load workspaces"));
        }
      })
      .finally(() => {
        if (isMounted) setLoadingWorkspaces(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedWorkspaceId) return;
    let isMounted = true;

    dashboardService
      .getWorkspaceMembers(selectedWorkspaceId)
      .then((data) => {
        if (isMounted) {
          setMembers(data || []);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (isMounted) {
          setError(getApiErrorMessage(err, "Failed to load members"));
          setMembers([]);
        }
      })
      .finally(() => {
        if (isMounted) setLoadingMembers(false);
      });

    return () => {
      isMounted = false;
    };
  }, [selectedWorkspaceId]);

  const currentWorkspace = useMemo(
    () => workspaces.find((w) => w.id === selectedWorkspaceId) || null,
    [workspaces, selectedWorkspaceId],
  );
  const isAdmin = currentWorkspace?.role === "WORKSPACE_ADMIN";

  const handleWorkspaceSelect = (wsId: string) => {
    if (wsId !== selectedWorkspaceId) {
      setLoadingMembers(true);
      setSelectedWorkspaceId(wsId);
    }
  };

  const handleRoleChange = async (
    memberId: string,
    role: "WORKSPACE_ADMIN" | "PROJECT_MANAGER" | "MEMBER",
  ) => {
    setBusyMemberId(memberId);
    setError(null);
    try {
      const updated = await dashboardService.updateMemberRole(
        selectedWorkspaceId,
        memberId,
        role,
      );
      setMembers((prev) =>
        prev.map((m) => (m.id === memberId ? updated : m)),
      );
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, "Failed to update role"));
    } finally {
      setBusyMemberId(null);
    }
  };

  const handleRemoveMember = async (memberId: string) => {
    if (!window.confirm(t("removeConfirm"))) return;
    setBusyMemberId(memberId);
    setError(null);
    try {
      await dashboardService.removeMember(selectedWorkspaceId, memberId);
      setMembers((prev) => prev.filter((m) => m.id !== memberId));
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, "Failed to remove member"));
    } finally {
      setBusyMemberId(null);
    }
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

          {workspaces.length > 0 && (
            <div className="flex items-center gap-2.5 self-start sm:self-auto flex-wrap">
              <select
                value={selectedWorkspaceId}
                onChange={(e) => handleWorkspaceSelect(e.target.value)}
                className="px-3 py-2 rounded-lg bg-[#111114] border border-zinc-800 text-xs text-zinc-200 focus:outline-none focus:border-blue-500 cursor-pointer"
                aria-label={t("selectWorkspace")}
              >
                {workspaces.map((ws) => (
                  <option key={ws.id} value={ws.id}>
                    {ws.name}
                  </option>
                ))}
              </select>

              {isAdmin && (
                <button
                  onClick={() => setIsInviteOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 font-semibold text-xs text-white transition-colors cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>{t("addExistingMember")}</span>
                </button>
              )}
            </div>
          )}
        </div>

        {error && (
          <div className="flex items-center gap-2.5 rounded-xl bg-rose-500/10 p-4 text-xs text-rose-300 border border-rose-500/20">
            <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {(loadingWorkspaces || loadingMembers) && (
          <div className="rounded-xl bg-[#111114] border border-zinc-800/90 p-6 space-y-3 animate-pulse">
            {[1, 2, 3].map((row) => (
              <div key={row} className="h-10 rounded-lg bg-zinc-900" />
            ))}
          </div>
        )}

        {!loadingWorkspaces && workspaces.length === 0 && (
          <div className="rounded-xl bg-[#111114] border border-zinc-800/90 p-10 text-center space-y-3 max-w-md mx-auto my-8">
            <Users2 className="w-8 h-8 text-zinc-500 mx-auto" />
            <p className="text-xs text-zinc-400">{t("emptyWorkspaces")}</p>
          </div>
        )}

        {!loadingWorkspaces && !loadingMembers && members.length > 0 && (
          <div className="rounded-xl bg-[#111114] border border-zinc-800/90 overflow-x-auto">
            <div className="px-4 py-3 border-b border-zinc-800/80 flex items-center justify-between">
              <span className="text-xs font-semibold text-zinc-200">
                {currentWorkspace?.name}
              </span>
              <span className="text-xs text-zinc-500 tabular-nums">
                {members.length} {t("membersCount")}
              </span>
            </div>

            <table className="w-full text-start border-collapse min-w-[600px]">
              <thead>
                <tr className="border-b border-zinc-800/80 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                  <th className="py-3 px-4 text-start">{t("colMember")}</th>
                  <th className="py-3 px-4 text-start">{t("colRole")}</th>
                  <th className="py-3 px-4 text-start">{t("colJoined")}</th>
                  {isAdmin && (
                    <th className="py-3 px-4 text-end">{t("colActions")}</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70 text-xs">
                {members.map((member) => {
                  const isSelf = member.userId === user?.id;
                  return (
                    <tr
                      key={member.id}
                      className="hover:bg-zinc-900/50 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="h-8 w-8 rounded-md bg-zinc-800 border border-zinc-700 flex items-center justify-center text-xs font-semibold text-zinc-200 uppercase">
                            {member.user.name.charAt(0)}
                          </div>
                          <div>
                            <p className="font-medium text-zinc-100">
                              {member.user.name}{" "}
                              {isSelf && (
                                <span className="text-[10px] text-blue-400 ms-1">
                                  ({t("you")})
                                </span>
                              )}
                            </p>
                            <p className="text-[11px] text-zinc-500">
                              {member.user.email}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        {isAdmin ? (
                          <select
                            value={member.role}
                            disabled={busyMemberId === member.id}
                            onChange={(e) =>
                              handleRoleChange(
                                member.id,
                                e.target.value as
                                  | "WORKSPACE_ADMIN"
                                  | "PROJECT_MANAGER"
                                  | "MEMBER",
                              )
                            }
                            className="px-2.5 py-1 rounded-md bg-zinc-900 border border-zinc-700 text-[11px] text-zinc-200 focus:outline-none focus:border-blue-500 cursor-pointer disabled:opacity-50"
                          >
                            <option value="WORKSPACE_ADMIN">
                              {tDash("roles.admin")}
                            </option>
                            <option value="PROJECT_MANAGER">
                              {tDash("roles.manager")}
                            </option>
                            <option value="MEMBER">
                              {tDash("roles.member")}
                            </option>
                          </select>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-zinc-900 border border-zinc-800 text-[11px] text-zinc-300">
                            {member.role === "WORKSPACE_ADMIN" ? (
                              <ShieldCheck className="w-3 h-3 text-blue-400" />
                            ) : (
                              <User className="w-3 h-3 text-zinc-400" />
                            )}
                            <span>
                              {member.role === "WORKSPACE_ADMIN"
                                ? tDash("roles.admin")
                                : member.role === "PROJECT_MANAGER"
                                  ? tDash("roles.manager")
                                  : tDash("roles.member")}
                            </span>
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-zinc-400 tabular-nums">
                        {member.joinedAt
                          ? new Date(member.joinedAt).toLocaleDateString(
                              locale === "ar" ? "ar-EG" : "en-US",
                              {
                                month: "short",
                                day: "numeric",
                                year: "numeric",
                              },
                            )
                          : "-"}
                      </td>

                      {isAdmin && (
                        <td className="py-3 px-4 text-end">
                          <button
                            onClick={() => handleRemoveMember(member.id)}
                            disabled={busyMemberId === member.id}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer disabled:opacity-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>{t("remove")}</span>
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selectedWorkspaceId && (
        <AddExistingMemberModal
          isOpen={isInviteOpen}
          onClose={() => setIsInviteOpen(false)}
          onSuccess={() => loadMembers(selectedWorkspaceId)}
          workspaceId={selectedWorkspaceId}
        />
      )}
    </div>
  );
}
