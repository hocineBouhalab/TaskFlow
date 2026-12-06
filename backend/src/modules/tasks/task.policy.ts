import { WorkspaceRole } from "@prisma/client";

interface TaskUpdatePermission {
  role: WorkspaceRole;
  isCreator: boolean;
  isAssignee: boolean;
  hasNonStatusUpdates: boolean;
}

export function canUpdateTask({
  role,
  isCreator,
  isAssignee,
  hasNonStatusUpdates,
}: TaskUpdatePermission): boolean {
  const canManageTasks =
    role === WorkspaceRole.WORKSPACE_ADMIN ||
    role === WorkspaceRole.PROJECT_MANAGER;

  return (
    canManageTasks ||
    ((isCreator || isAssignee) && !hasNonStatusUpdates)
  );
}

export function canDeleteTask(
  role: WorkspaceRole,
  isCreator: boolean,
): boolean {
  return (
    isCreator ||
    role === WorkspaceRole.WORKSPACE_ADMIN ||
    role === WorkspaceRole.PROJECT_MANAGER
  );
}
