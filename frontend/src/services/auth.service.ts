import { apiClient } from "@/lib/api-client";
import { SignupInput, LoginInput } from "@/lib/schemas/auth.schema";
import { User } from "@/stores/auth.store";

export interface AuthResponse {
  user: User;
  message?: string;
}

export const authService = {
  register: async (data: SignupInput): Promise<AuthResponse> => {
    const response = await apiClient.post("/auth/register", data);
    console.log("authService", response.data.data);
    console.log("error", response.data.error);
    return response.data.data;
  },

  login: async (data: LoginInput): Promise<AuthResponse> => {
    const response = await apiClient.post("/auth/login", data);
    console.log("authService", response.data.data);
    console.log("error", response.data.error);
    return response.data.data;
  },

  getCurrentUser: async (): Promise<User> => {
    const response = await apiClient.get("/auth/me");
    return response.data.data.user || response.data.data;
  },

  logout: async (): Promise<void> => {
    await apiClient.post("/auth/logout");
  },
};
