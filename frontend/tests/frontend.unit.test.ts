import { describe, it, expect, beforeEach } from "vitest";
import { AxiosError, AxiosHeaders } from "axios";
import { apiClient, getApiErrorMessage } from "@/lib/api-client";
import { useAuthStore } from "@/stores/auth.store";
import { loginSchema, signupSchema } from "@/lib/schemas/auth.schema";
import { createWorkspaceSchema } from "@/lib/schemas/workspace";
import { createTaskSchema } from "@/lib/schemas/task.schema";

describe("getApiErrorMessage", () => {
  it("extracts server message from AxiosError response", () => {
    const error = new AxiosError(
      "Request failed",
      "400",
      undefined,
      undefined,
      {
        status: 400,
        statusText: "Bad Request",
        headers: {},
        config: { headers: new AxiosHeaders() },
        data: { message: "Workspace name already exists" },
      },
    );

    expect(getApiErrorMessage(error, "Fallback")).toBe(
      "Workspace name already exists",
    );
  });

  it("extracts message from standard Error and uses fallback for unknown values", () => {
    expect(getApiErrorMessage(new Error("Network error"), "Fallback")).toBe(
      "Network error",
    );
    expect(getApiErrorMessage("unexpected", "Fallback")).toBe("Fallback");
  });
});

describe("useAuthStore", () => {
  beforeEach(() => {
    useAuthStore.setState({
      user: null,
      isAuthenticated: false,
      isLoading: true,
    });
  });

  it("sets authenticated user and resets on logoutState", () => {
    useAuthStore.getState().setUser({
      id: "u1",
      name: "Demo User",
      email: "demo@taskflow.local",
      role: "USER",
    });

    expect(useAuthStore.getState().isAuthenticated).toBe(true);
    expect(useAuthStore.getState().isLoading).toBe(false);
    expect(useAuthStore.getState().user?.email).toBe("demo@taskflow.local");

    useAuthStore.getState().logoutState();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(useAuthStore.getState().user).toBeNull();
  });
});

describe("Frontend Form Validation Schemas", () => {
  it("validates signup and login forms", () => {
    expect(
      signupSchema.safeParse({
        name: "Demo",
        email: "demo@taskflow.local",
        password: "Password123",
      }).success,
    ).toBe(true);

    expect(
      loginSchema.safeParse({
        email: "invalid",
        password: "123",
      }).success,
    ).toBe(false);
  });

  it("validates workspace and task payloads", () => {
    expect(
      createWorkspaceSchema.safeParse({
        name: "Product Team",
        description: "Core product workspace",
      }).success,
    ).toBe(true);

    expect(
      createTaskSchema.safeParse({
        title: "Build Kanban Board",
        description: "Implement drag and status changes",
        priority: "HIGH",
        status: "TODO",
        projectId: "550e8400-e29b-41d4-a716-446655440000",
      }).success,
    ).toBe(true);
  });

  it("accepts review status and urgent priority in task payloads", () => {
    expect(
      createTaskSchema.safeParse({
        title: "Review release candidate",
        description: "Confirm the release is ready",
        priority: "URGENT",
        status: "IN_REVIEW",
        projectId: "550e8400-e29b-41d4-a716-446655440000",
      }).success,
    ).toBe(true);
  });
});

describe("apiClient auth refresh interceptor", () => {
  it("refreshes once on 401 for protected routes and skips refresh on auth or 403 errors", async () => {
    const originalAdapter = apiClient.defaults.adapter;
    const requestedUrls: string[] = [];
    let workspaceCalls = 0;

    apiClient.defaults.adapter = async (config) => {
      const url = config.url || "";
      requestedUrls.push(url);

      if (url === "/auth/login") {
        throw new AxiosError("Wrong credentials", "401", config, undefined, {
          status: 401,
          statusText: "Unauthorized",
          headers: {},
          config,
          data: { message: "Invalid password" },
        });
      }

      if (url === "/projects/create") {
        throw new AxiosError("Forbidden", "403", config, undefined, {
          status: 403,
          statusText: "Forbidden",
          headers: {},
          config,
          data: { message: "You are not authorized to create a project" },
        });
      }

      if (url === "/auth/refresh") {
        return {
          status: 200,
          statusText: "OK",
          headers: {},
          config,
          data: { status: "success" },
        };
      }

      if (url === "/workspaces/me") {
        workspaceCalls += 1;
        if (workspaceCalls === 1) {
          throw new AxiosError("Expired token", "401", config, undefined, {
            status: 401,
            statusText: "Unauthorized",
            headers: {},
            config,
            data: { message: "Unauthorized" },
          });
        }
        return {
          status: 200,
          statusText: "OK",
          headers: {},
          config,
          data: { status: "success", data: [] },
        };
      }

      throw new Error(`Unexpected test URL: ${url}`);
    };

    try {
      await expect(apiClient.post("/auth/login", {})).rejects.toThrow();
      expect(requestedUrls).toEqual(["/auth/login"]);

      requestedUrls.length = 0;
      await expect(apiClient.post("/projects/create", {})).rejects.toThrow();
      expect(requestedUrls).toEqual(["/projects/create"]);

      requestedUrls.length = 0;
      const workspacesResponse = await apiClient.get("/workspaces/me");
      expect(workspacesResponse.status).toBe(200);
      expect(requestedUrls).toEqual([
        "/workspaces/me",
        "/auth/refresh",
        "/workspaces/me",
      ]);
    } finally {
      apiClient.defaults.adapter = originalAdapter;
    }
  });
});
