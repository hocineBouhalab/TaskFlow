import { apiClient } from "@/lib/api-client";
import { CreateProjectInput } from "@/lib/schemas/project.schema";

export interface Project {
  id: string;
  name: string;
  description: string | null;
  workspaceId: string;
  createdAt: string;
  updatedAt: string;
  _count?: {
    tasks: number;
  };
}

export interface ProjectDetails extends Project {
  workspace?: {
    id: string;
    name: string;
  };
}

export interface MyProject extends Project {
  workspace: {
    id: string;
    name: string;
  };
  userRole: "WORKSPACE_ADMIN" | "PROJECT_MANAGER" | "MEMBER";
}

export const projectService = {
  getMyProjects: async (): Promise<MyProject[]> => {
    const response = await apiClient.get<{
      status: string;
      data: MyProject[];
    }>("/projects/me");
    return response.data.data;
  },

  createProject: async (data: CreateProjectInput): Promise<Project> => {
    const response = await apiClient.post<{ status: string; data: Project }>(
      "/projects/create",
      data
    );
    return response.data.data;
  },

  getWorkspaceProjects: async (workspaceId: string): Promise<Project[]> => {
    const response = await apiClient.get<{ status: string; data: Project[] }>(
      `/projects/all/${workspaceId}`
    );
    return response.data.data;
  },

  getProjectById: async (projectId: string): Promise<ProjectDetails> => {
    const response = await apiClient.get<{
      status: string;
      data: ProjectDetails;
    }>(`/projects/get/${projectId}`);
    return response.data.data;
  },

  deleteProject: async (projectId: string): Promise<void> => {
    await apiClient.delete(`/projects/delete/${projectId}`);
  },
};
