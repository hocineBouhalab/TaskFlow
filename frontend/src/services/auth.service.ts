import { apiClient } from "@/lib/api-client";
import { SignupInput, LoginInput } from "@/lib/schemas/auth.schema";
import { User } from "@/stores/auth.store";

export interface AuthResponse {
  user: User;
  message?: string;
}

export const authService = {
  register: async (data: SignupInput) => {
    const response = await apiClient.post<AuthResponse>("/auth/register", data);
    return response.data;
  },

  login: async (data: LoginInput) => {
    const response = await apiClient.post<AuthResponse>("/auth/login", data);
    return response.data;
  },

  getCurrentUser: async () => {
    const response = await apiClient.get<User>("/auth/me");
    return response.data;
  },

  logout: async () => {
    await apiClient.post("/auth/logout");
  },
};
