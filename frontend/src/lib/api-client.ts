import axios from "axios";

export const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

export function getApiErrorMessage(err: unknown, fallback: string): string {
  if (axios.isAxiosError<{ message?: string }>(err)) {
    return err.response?.data?.message || err.message || fallback;
  }
  if (err instanceof Error) {
    return err.message || fallback;
  }
  return fallback;
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const url = originalRequest?.url || "";

    // NEVER attempt token refresh on login, register, or refresh endpoints!
    // A 401 on /auth/login means wrong password/email, not an expired session.
    const isAuthEndpoint =
      url.includes("/auth/login") ||
      url.includes("/auth/register") ||
      url.includes("/auth/refresh") ||
      url.includes("/auth/logout");

    if (
      error.response?.status === 401 &&
      !originalRequest._retry &&
      !isAuthEndpoint
    ) {
      originalRequest._retry = true;
      try {
        await apiClient.post("/auth/refresh");
        return apiClient(originalRequest);
      } catch (refreshError: unknown) {
        if (typeof window !== "undefined") {
          const currentPath = window.location.pathname;
          const currentLocale = currentPath.startsWith("/en") ? "en" : "ar";
          // Only redirect if not already on an auth page
          if (!currentPath.includes("/login") && !currentPath.includes("/register")) {
            window.location.href = `/${currentLocale}/login`;
          }
        }
        return Promise.reject(refreshError);
      }
    }
    return Promise.reject(error);
  },
);
