import { WorkspaceRole } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import appError from "../../utils/appError";

export async function createWorkspaceForUser(
  userId: string,
  name: string,
  description?: string,
) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new appError("user not found", 404);

  const existingWorkspace = await prisma.workspace.findFirst({
    where: { name },
  });
  if (existingWorkspace) {
    throw new appError("Workspace name already exists", 400);
  }

  return prisma.$transaction(async (tx) => {
    const workspace = await tx.workspace.create({
      data: { name, description: description || "" },
    });

    await tx.workspaceMember.create({
      data: {
        userId,
        workspaceId: workspace.id,
        role: WorkspaceRole.WORKSPACE_ADMIN,
      },
    });

    return workspace;
  });
}

export async function getWorkspacesForUser(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new appError("user not found", 404);

  const memberships = await prisma.workspaceMember.findMany({
    where: { userId },
    include: {
      workspace: {
        include: {
          _count: { select: { members: true, projects: true } },
        },
      },
    },
  });

  return memberships.map((membership) => ({
    ...membership.workspace,
    role: membership.role,
  }));
}

export async function addMemberToWorkspace(
  currentUserId: string,
  workspaceId: string,
  email: string,
  role?: WorkspaceRole,
) {
  const currentUser = await prisma.user.findUnique({
    where: { id: currentUserId },
  });
  if (!currentUser) throw new appError("user not found", 404);

  const requesterMembership = await prisma.workspaceMember.findUnique({
    where: {
      userId_workspaceId: { userId: currentUserId, workspaceId },
    },
  });
  if (requesterMembership?.role !== WorkspaceRole.WORKSPACE_ADMIN) {
    throw new appError("you must be workspace admin to add a member", 401);
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) throw new appError("user not found", 404);

  const existingMembership = await prisma.workspaceMember.findUnique({
    where: { userId_workspaceId: { userId: user.id, workspaceId } },
  });
  if (existingMembership) {
    throw new appError("user is already a member of this workspace", 400);
  }

  return prisma.workspaceMember.create({
    data: {
      userId: user.id,
      workspaceId,
      role: role || WorkspaceRole.MEMBER,
    },
    include: {
      user: {
        select: { id: true, name: true, email: true, role: true },
      },
    },
  });
}

export async function getMembersForUser(
  userId: string,
  workspaceId: string,
) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new appError("user not found", 404);

  const membership = await prisma.workspaceMember.findUnique({
    where: { userId_workspaceId: { userId, workspaceId } },
  });
  if (!membership) {
    throw new appError("You are not a member of this workspace", 403);
  }

  return prisma.workspaceMember.findMany({
    where: { workspaceId },
    include: {
      user: {
        select: { id: true, name: true, email: true, role: true },
      },
    },
    orderBy: { joinedAt: "asc" },
  });
}

async function getWorkspaceAdminRequester(
  userId: string,
  workspaceId: string,
  message: string,
) {
  const membership = await prisma.workspaceMember.findUnique({
    where: { userId_workspaceId: { userId, workspaceId } },
  });
  if (membership?.role !== WorkspaceRole.WORKSPACE_ADMIN) {
    throw new appError(message, 403);
  }
}

async function getTargetMember(workspaceId: string, memberId: string) {
  const member = await prisma.workspaceMember.findUnique({
    where: { id: memberId },
  });
  if (!member || member.workspaceId !== workspaceId) {
    throw new appError("Member not found in this workspace", 404);
  }
  return member;
}

export async function updateWorkspaceMemberRole(
  userId: string,
  workspaceId: string,
  memberId: string,
  role: WorkspaceRole,
) {
  await getWorkspaceAdminRequester(
    userId,
    workspaceId,
    "Only workspace admins can update member roles",
  );
  const targetMember = await getTargetMember(workspaceId, memberId);

  if (
    targetMember.role === WorkspaceRole.WORKSPACE_ADMIN &&
    role !== WorkspaceRole.WORKSPACE_ADMIN
  ) {
    const adminCount = await prisma.workspaceMember.count({
      where: { workspaceId, role: WorkspaceRole.WORKSPACE_ADMIN },
    });
    if (adminCount <= 1) {
      throw new appError("Cannot demote the only workspace admin", 400);
    }
  }

  return prisma.workspaceMember.update({
    where: { id: memberId },
    data: { role },
    include: {
      user: { select: { id: true, name: true, email: true, role: true } },
    },
  });
}

export async function removeWorkspaceMember(
  userId: string,
  workspaceId: string,
  memberId: string,
) {
  await getWorkspaceAdminRequester(
    userId,
    workspaceId,
    "Only workspace admins can remove members",
  );
  const targetMember = await getTargetMember(workspaceId, memberId);

  if (targetMember.role === WorkspaceRole.WORKSPACE_ADMIN) {
    const adminCount = await prisma.workspaceMember.count({
      where: { workspaceId, role: WorkspaceRole.WORKSPACE_ADMIN },
    });
    if (adminCount <= 1) {
      throw new appError("Cannot remove the only workspace admin", 400);
    }
  }

  await prisma.workspaceMember.delete({ where: { id: memberId } });
}
