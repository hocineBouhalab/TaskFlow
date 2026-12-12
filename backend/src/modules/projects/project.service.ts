import { WorkspaceRole } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { redis } from "../../lib/redis";
import appError from "../../utils/appError";

interface CreateProjectInput {
  name: string;
  description?: string;
  workspaceId: string;
}

async function requireUser(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new appError("user not found", 404);
}

export async function createProjectForUser(
  userId: string,
  input: CreateProjectInput,
) {
  await requireUser(userId);

  const membership = await prisma.workspaceMember.findUnique({
    where: {
      userId_workspaceId: { userId, workspaceId: input.workspaceId },
    },
  });
  if (membership?.role !== WorkspaceRole.WORKSPACE_ADMIN) {
    throw new appError("You are not authorized to create a project", 403);
  }

  return prisma.project.create({
    data: {
      name: input.name,
      description: input.description || "",
      workspaceId: input.workspaceId,
    },
  });
}

export async function getWorkspaceProjectsForUser(
  userId: string,
  workspaceId: string,
) {
  await requireUser(userId);

  const membership = await prisma.workspaceMember.findUnique({
    where: { userId_workspaceId: { userId, workspaceId } },
  });
  if (!membership) {
    throw new appError("You are not a member of this workspace", 403);
  }

  return prisma.project.findMany({
    where: { workspaceId },
    include: { _count: { select: { tasks: true } } },
    orderBy: { createdAt: "desc" },
  });
}

export async function getProjectForUser(userId: string, projectId: string) {
  await requireUser(userId);

  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: {
      _count: { select: { tasks: true } },
      workspace: { select: { id: true, name: true } },
    },
  });
  if (!project) throw new appError("Project not found", 404);

  const membership = await prisma.workspaceMember.findUnique({
    where: {
      userId_workspaceId: { userId, workspaceId: project.workspaceId },
    },
  });
  if (!membership) {
    throw new appError("You are not a member of this workspace", 403);
  }
  return project;
}

export async function deleteProjectForUser(userId: string, projectId: string) {
  await requireUser(userId);

  const project = await prisma.project.findUnique({
    where: { id: projectId },
  });
  if (!project) throw new appError("Project not found", 404);

  const membership = await prisma.workspaceMember.findUnique({
    where: {
      userId_workspaceId: {
        userId,
        workspaceId: project.workspaceId,
      },
    },
  });
  if (membership?.role !== WorkspaceRole.WORKSPACE_ADMIN) {
    throw new appError("You are not authorized to delete this project", 403);
  }

  await prisma.$transaction([
    prisma.comment.deleteMany({ where: { task: { projectId } } }),
    prisma.task.deleteMany({ where: { projectId } }),
    prisma.project.delete({ where: { id: projectId } }),
  ]);
  await redis.del(`analytics:${project.workspaceId}`);
  return project;
}

export async function getProjectsForUser(userId: string) {
  const memberships = await prisma.workspaceMember.findMany({
    where: { userId },
    select: { workspaceId: true, role: true },
  });
  if (memberships.length === 0) return [];

  const roleByWorkspace = new Map(
    memberships.map((membership) => [
      membership.workspaceId,
      membership.role,
    ]),
  );
  const projects = await prisma.project.findMany({
    where: { workspaceId: { in: memberships.map((m) => m.workspaceId) } },
    include: {
      workspace: { select: { id: true, name: true } },
      _count: { select: { tasks: true } },
    },
    orderBy: { updatedAt: "desc" },
  });

  return projects.map((project) => ({
    ...project,
    userRole: roleByWorkspace.get(project.workspaceId) || WorkspaceRole.MEMBER,
  }));
}
