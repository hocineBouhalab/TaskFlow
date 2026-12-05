import { CreateWorkspaceInput } from "@/lib/schemas/workspace";
import { apiClient } from "@/lib/api-client";

export interface Workspace {
  id: string;
  name: string;
  description: string;
  role: "WORKSPACE_ADMIN" | "PROJECT_MANAGER" | "MEMBER";
  createdAt: string;
  updatedAt: string;
  _count?: {
    members: number;
    projects: number;
  };
}

export interface WorkspaceAnalytics {
  overview: {
    totalTasks: number;
    completedTasks: number;
    inProgressTasks: number;
    inReviewTasks: number;
    todoTasks: number;
    completionRate: number;
  };
  priorityBreakdown: {
    URGENT: number;
    HIGH: number;
    MEDIUM: number;
    LOW: number;
  };
  overdueTasksCount: number;
}

export const dashboardService = {
  getMyWorkspaces: async (): Promise<Workspace[]> => {
    const response = await apiClient.get<{ status: string; data: Workspace[] }>(
      "/workspaces/me"
    );
    return response.data.data;
  },

  createWorkspace: async (data: CreateWorkspaceInput): Promise<Workspace> => {
    const response = await apiClient.post<{ status: string; data: Workspace }>(
      "/workspaces/create",
      data
    );
    return response.data.data;
  },

  addMemberToWorkspace: async (
    workspaceId: string,
    data: { email: string; role: string }
  ) => {
    const response = await apiClient.post(
      `/workspaces/${workspaceId}/members`,
      data
    );
    return response.data.data;
  },

  getWorkspaceAnalytics: async (
    workspaceId: string
  ): Promise<WorkspaceAnalytics> => {
    const response = await apiClient.get<{
      status: string;
      data: WorkspaceAnalytics;
    }>(`/workspaces/${workspaceId}/analytics`);
    return response.data.data;
  },

  getWorkspaceMembers: async (
    workspaceId: string
  ): Promise<WorkspaceMemberItem[]> => {
    const response = await apiClient.get<{
      status: string;
      data: WorkspaceMemberItem[];
    }>(`/workspaces/${workspaceId}/members`);
    return response.data.data;
  },

  updateMemberRole: async (
    workspaceId: string,
    memberId: string,
    role: "WORKSPACE_ADMIN" | "PROJECT_MANAGER" | "MEMBER"
  ): Promise<WorkspaceMemberItem> => {
    const response = await apiClient.patch<{
      status: string;
      data: WorkspaceMemberItem;
    }>(`/workspaces/${workspaceId}/members/${memberId}`, { role });
    return response.data.data;
  },

  removeMember: async (
    workspaceId: string,
    memberId: string
  ): Promise<void> => {
    await apiClient.delete(`/workspaces/${workspaceId}/members/${memberId}`);
  },
};

export interface WorkspaceMemberItem {
  id: string;
  userId: string;
  workspaceId: string;
  role: "WORKSPACE_ADMIN" | "PROJECT_MANAGER" | "MEMBER";
  joinedAt?: string;
  user: {
    id: string;
    name: string;
    email: string;
  };
}
