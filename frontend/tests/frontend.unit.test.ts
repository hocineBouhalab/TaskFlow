import { describe, it, expect, beforeEach } from "vitest";
import { AxiosError, AxiosHeaders } from "axios";
import { getApiErrorMessage } from "@/lib/api-client";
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
