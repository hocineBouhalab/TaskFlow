import { apiClient } from "@/lib/api-client";

export type TaskStatus = "TODO" | "IN_PROGRESS" | "IN_REVIEW" | "DONE";
export type TaskPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

export interface TaskUser {
  id: string;
  name: string;
  email: string;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  priority: TaskPriority;
  status: TaskStatus;
  dueDate: string | null;
  projectId: string;
  assigneeId?: string | null;
  creatorId: string;
  createdAt: string;
  updatedAt: string;
  assignee?: TaskUser | null;
  creator?: TaskUser;
}

export interface CreateTaskPayload {
  title: string;
  description: string;
  priority: TaskPriority;
  status: TaskStatus;
  dueDate?: string | null;
  projectId: string;
  assigneeId?: string | null;
}

export interface UpdateTaskPayload {
  title?: string;
  description?: string;
  priority?: TaskPriority;
  status?: TaskStatus;
  dueDate?: string | null;
  assigneeId?: string | null;
}

export interface TaskFilterParams {
  status?: TaskStatus;
  priority?: TaskPriority;
}

export interface MyTask extends Task {
  project: {
    id: string;
    name: string;
    workspaceId: string;
    workspace: {
      id: string;
      name: string;
    };
  };
}

export interface MyTasksFilterParams extends TaskFilterParams {
  scope?: "all" | "assigned" | "created";
}

export const taskService = {
  getMyTasks: async (filters?: MyTasksFilterParams): Promise<MyTask[]> => {
    const params = new URLSearchParams();
    if (filters?.status) params.append("status", filters.status);
    if (filters?.priority) params.append("priority", filters.priority);
    if (filters?.scope) params.append("scope", filters.scope);

    const queryString = params.toString() ? `?${params.toString()}` : "";
    const response = await apiClient.get<{
      status: string;
      data: { tasks: MyTask[] };
    }>(`/tasks/me${queryString}`);

    return response.data.data.tasks;
  },

  getProjectTasks: async (
    projectId: string,
    filters?: TaskFilterParams,
  ): Promise<Task[]> => {
    const params = new URLSearchParams();
    if (filters?.status) params.append("status", filters.status);
    if (filters?.priority) params.append("priority", filters.priority);

    const queryString = params.toString() ? `?${params.toString()}` : "";
    const response = await apiClient.get<{
      status: string;
      data: { tasks: Task[] };
    }>(`/tasks/project/${projectId}${queryString}`);

    return response.data.data.tasks;
  },

  createTask: async (payload: CreateTaskPayload): Promise<Task> => {
    const response = await apiClient.post<{
      status: string;
      data: { task: Task };
    }>("/tasks/create", payload);

    return response.data.data.task;
  },

  updateTask: async (
    taskId: string,
    payload: UpdateTaskPayload,
  ): Promise<Task> => {
    const response = await apiClient.patch<{
      status: string;
      data: { task: Task };
    }>(`/tasks/${taskId}`, payload);

    return response.data.data.task;
  },

  deleteTask: async (taskId: string): Promise<void> => {
    await apiClient.delete(`/tasks/${taskId}`);
  },
};
