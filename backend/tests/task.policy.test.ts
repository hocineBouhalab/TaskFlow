import { describe, expect, it } from "vitest";
import { WorkspaceRole } from "@prisma/client";
import { canDeleteTask, canUpdateTask } from "../src/modules/tasks/task.policy";

describe("task authorization policy", () => {
  it("allows managers to update task fields", () => {
    expect(
      canUpdateTask({
        role: WorkspaceRole.PROJECT_MANAGER,
        isCreator: false,
        isAssignee: false,
        hasNonStatusUpdates: true,
      }),
    ).toBe(true);
  });

  it("allows an assignee to change status but not other task fields", () => {
    const assignment = {
      role: WorkspaceRole.MEMBER,
      isCreator: false,
      isAssignee: true,
    };

    expect(
      canUpdateTask({ ...assignment, hasNonStatusUpdates: false }),
    ).toBe(true);
    expect(
      canUpdateTask({ ...assignment, hasNonStatusUpdates: true }),
    ).toBe(false);
  });

  it("does not allow unrelated members to update tasks", () => {
    expect(
      canUpdateTask({
        role: WorkspaceRole.MEMBER,
        isCreator: false,
        isAssignee: false,
        hasNonStatusUpdates: false,
      }),
    ).toBe(false);
  });

  it("allows creators and managers to delete tasks but not assignees", () => {
    expect(canDeleteTask(WorkspaceRole.MEMBER, true)).toBe(true);
    expect(canDeleteTask(WorkspaceRole.MEMBER, false)).toBe(false);
    expect(canDeleteTask(WorkspaceRole.PROJECT_MANAGER, false)).toBe(true);
    expect(canDeleteTask(WorkspaceRole.WORKSPACE_ADMIN, false)).toBe(true);
  });
});
