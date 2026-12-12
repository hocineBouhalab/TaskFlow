import { Prisma, TaskPriority, TaskStatus, WorkspaceRole } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import appError from "../../utils/appError";
import { canDeleteTask, canUpdateTask } from "./task.policy";

export interface CreateTaskInput {
  title: string;
  description: string;
  priority?: TaskPriority;
  status?: TaskStatus;
  dueDate?: string | null;
  projectId: string;
  assigneeId?: string | null;
}

export interface UpdateTaskInput {
  title?: string;
  description?: string;
  priority?: TaskPriority;
  status?: TaskStatus;
  dueDate?: string | null;
  assigneeId?: string | null;
}

interface TaskFilters {
  status?: string;
  priority?: string;
  scope?: string;
}

function parseStatus(status?: string): TaskStatus | undefined {
  if (!status) return undefined;
  if (Object.values(TaskStatus).includes(status as TaskStatus)) {
    return status as TaskStatus;
  }
  throw new appError("Invalid task status", 400);
}

function parsePriority(priority?: string): TaskPriority | undefined {
  if (!priority) return undefined;
  if (Object.values(TaskPriority).includes(priority as TaskPriority)) {
    return priority as TaskPriority;
  }
  throw new appError("Invalid task priority", 400);
}

/** Rejects assigning a task to a user who does not belong to its workspace. */
async function ensureWorkspaceAssignee(
  assigneeId: string | null | undefined,
  workspaceId: string,
): Promise<void> {
  if (!assigneeId) return;

  const assigneeMembership = await prisma.workspaceMember.findUnique({
    where: {
      userId_workspaceId: { userId: assigneeId, workspaceId },
    },
  });
  if (!assigneeMembership) {
    throw new appError("المستخدم المكلف غير موجود في مساحة العمل", 404);
  }
}

export async function createTaskForUser(userId: string, input: CreateTaskInput) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new appError("user not found", 404);

  const project = await prisma.project.findUnique({
    where: { id: input.projectId },
    select: { id: true, workspaceId: true },
  });
  if (!project) throw new appError("المشروع غير موجود", 404);

  const membership = await prisma.workspaceMember.findUnique({
    where: {
      userId_workspaceId: { userId, workspaceId: project.workspaceId },
    },
  });
  if (!membership) throw new appError("المستخدم غير موجود في المشروع", 404);

  if (
    membership.role !== WorkspaceRole.WORKSPACE_ADMIN &&
    membership.role !== WorkspaceRole.PROJECT_MANAGER
  ) {
    throw new appError("you don't have permission to create a task", 403);
  }

  await ensureWorkspaceAssignee(input.assigneeId, project.workspaceId);

  const task = await prisma.task.create({
    data: {
      title: input.title,
      description: input.description,
      priority: input.priority ?? TaskPriority.MEDIUM,
      status: input.status ?? TaskStatus.TODO,
      dueDate: input.dueDate ? new Date(input.dueDate) : null,
      projectId: project.id,
      assigneeId: input.assigneeId ?? null,
      creatorId: userId,
    },
    include: {
      assignee: { select: { id: true, name: true, email: true } },
      creator: { select: { id: true, name: true, email: true } },
    },
  });

  return { task, projectId: project.id, workspaceId: project.workspaceId };
}

export async function getProjectTasksForUser(
  userId: string,
  projectId: string,
  filters: TaskFilters,
) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new appError("user not found", 404);

  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: { id: true, workspaceId: true },
  });
  if (!project) throw new appError("المشروع غير موجود", 404);

  const membership = await prisma.workspaceMember.findUnique({
    where: {
      userId_workspaceId: { userId, workspaceId: project.workspaceId },
    },
  });
  if (!membership) throw new appError("المستخدم غير موجود في المشروع", 404);

  const status = parseStatus(filters.status);
  const priority = parsePriority(filters.priority);
  const tasks = await prisma.task.findMany({
    where: {
      projectId: project.id,
      ...(status && { status }),
      ...(priority && { priority }),
    },
    include: {
      assignee: { select: { id: true, name: true, email: true } },
      creator: { select: { id: true, name: true, email: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return { tasks, projectId: project.id };
}

export async function updateTaskForUser(
  userId: string,
  taskId: string,
  input: UpdateTaskInput,
) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new appError("user not found", 404);

  const existingTask = await prisma.task.findUnique({
    where: { id: taskId },
    include: { project: { select: { workspaceId: true } } },
  });
  if (!existingTask) throw new appError("المهمة غير موجودة", 404);

  const membership = await prisma.workspaceMember.findUnique({
    where: {
      userId_workspaceId: {
        userId,
        workspaceId: existingTask.project.workspaceId,
      },
    },
  });
  if (!membership) throw new appError("المستخدم غير موجود في المشروع", 404);

  const hasNonStatusUpdates =
    input.title !== undefined ||
    input.description !== undefined ||
    input.priority !== undefined ||
    input.dueDate !== undefined ||
    input.assigneeId !== undefined;

  if (
    !canUpdateTask({
      role: membership.role,
      isCreator: existingTask.creatorId === userId,
      isAssignee: existingTask.assigneeId === userId,
      hasNonStatusUpdates,
    })
  ) {
    throw new appError("you don't have permission to update task", 403);
  }

  await ensureWorkspaceAssignee(
    input.assigneeId,
    existingTask.project.workspaceId,
  );

  const data: Prisma.TaskUpdateInput = {
    ...(input.title && { title: input.title }),
    ...(input.description !== undefined && { description: input.description }),
    ...(input.priority && { priority: input.priority }),
    ...(input.status && { status: input.status }),
    ...(input.dueDate !== undefined && {
      dueDate: input.dueDate ? new Date(input.dueDate) : null,
    }),
    ...(input.assigneeId !== undefined && {
      assigneeId: input.assigneeId,
    }),
  };

  const task = await prisma.task.update({
    where: { id: taskId },
    data,
    include: {
      assignee: { select: { id: true, name: true, email: true } },
      creator: { select: { id: true, name: true, email: true } },
    },
  });

  return {
    task,
    projectId: existingTask.projectId,
    workspaceId: existingTask.project.workspaceId,
  };
}

export async function deleteTaskForUser(userId: string, taskId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new appError("user not found", 404);

  const existingTask = await prisma.task.findUnique({
    where: { id: taskId },
    include: { project: { select: { workspaceId: true } } },
  });
  if (!existingTask) throw new appError("المهمة غير موجودة", 404);

  const membership = await prisma.workspaceMember.findUnique({
    where: {
      userId_workspaceId: {
        userId,
        workspaceId: existingTask.project.workspaceId,
      },
    },
  });
  if (!membership) throw new appError("المستخدم غير موجود في المشروع", 404);

  if (!canDeleteTask(membership.role, existingTask.creatorId === userId)) {
    throw new appError("ليس لديك صلاحية لحذف هذه المهمة", 403);
  }

  const [, task] = await prisma.$transaction([
    prisma.comment.deleteMany({ where: { taskId } }),
    prisma.task.delete({ where: { id: taskId } }),
  ]);

  return {
    task,
    projectId: existingTask.projectId,
    workspaceId: existingTask.project.workspaceId,
  };
}

export async function getTasksForUser(userId: string, filters: TaskFilters) {
  const memberships = await prisma.workspaceMember.findMany({
    where: { userId },
    select: { workspaceId: true },
  });
  if (memberships.length === 0) return [];

  const status = parseStatus(filters.status);
  const priority = parsePriority(filters.priority);
  const scopeFilter: Prisma.TaskWhereInput =
    filters.scope === "assigned"
      ? { assigneeId: userId }
      : filters.scope === "created"
        ? { creatorId: userId }
        : { OR: [{ assigneeId: userId }, { creatorId: userId }] };

  return prisma.task.findMany({
    where: {
      project: { workspaceId: { in: memberships.map((m) => m.workspaceId) } },
      ...scopeFilter,
      ...(status && { status }),
      ...(priority && { priority }),
    },
    include: {
      project: {
        select: {
          id: true,
          name: true,
          workspaceId: true,
          workspace: { select: { id: true, name: true } },
        },
      },
      assignee: { select: { id: true, name: true, email: true } },
      creator: { select: { id: true, name: true, email: true } },
    },
    orderBy: [{ dueDate: "asc" }, { createdAt: "desc" }],
  });
}
