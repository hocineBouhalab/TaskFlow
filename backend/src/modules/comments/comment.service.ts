import { prisma } from "../../lib/prisma";
import appError from "../../utils/appError";

async function requireUser(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new appError("user not found", 404);
}

export async function createCommentForUser(
  userId: string,
  taskId: string,
  content: string,
) {
  await requireUser(userId);

  const task = await prisma.task.findUnique({
    where: { id: taskId },
    include: { project: { select: { id: true, workspaceId: true } } },
  });
  if (!task) throw new appError("Task not found", 404);

  const membership = await prisma.workspaceMember.findFirst({
    where: { workspaceId: task.project.workspaceId, userId },
  });
  if (!membership) {
    throw new appError("User is not a member of the workspace", 403);
  }

  const comment = await prisma.comment.create({
    data: { taskId, content, userId },
    include: { user: { select: { id: true, name: true, email: true } } },
  });

  return { comment, workspaceId: task.project.workspaceId };
}

export async function getTaskCommentsForUser(userId: string, taskId: string) {
  await requireUser(userId);

  const task = await prisma.task.findUnique({
    where: { id: taskId },
    include: { project: { select: { workspaceId: true } } },
  });
  if (!task) throw new appError("Task not found", 404);

  const membership = await prisma.workspaceMember.findFirst({
    where: { workspaceId: task.project.workspaceId, userId },
  });
  if (!membership) {
    throw new appError("User is not a member of the workspace", 403);
  }

  const comments = await prisma.comment.findMany({
    where: { taskId },
    include: { user: { select: { id: true, name: true, email: true } } },
  });

  return comments;
}

export async function deleteCommentForUser(userId: string, commentId: string) {
  await requireUser(userId);

  const comment = await prisma.comment.findUnique({
    where: { id: commentId },
    include: {
      task: {
        select: {
          id: true,
          project: { select: { id: true, workspaceId: true } },
        },
      },
    },
  });
  if (!comment) throw new appError("Comment not found", 404);

  const membership = await prisma.workspaceMember.findFirst({
    where: { workspaceId: comment.task.project.workspaceId, userId },
  });
  if (!membership) {
    throw new appError("User is not a member of the workspace", 403);
  }

  const canDelete =
    comment.userId === userId ||
    membership.role === "WORKSPACE_ADMIN" ||
    membership.role === "PROJECT_MANAGER";
  if (!canDelete) {
    throw new appError("User is not authorized to delete this comment", 403);
  }

  await prisma.comment.delete({ where: { id: commentId } });
  return {
    comment,
    workspaceId: comment.task.project.workspaceId,
  };
}
