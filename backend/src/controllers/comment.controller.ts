import { prisma } from "../lib/prisma";
import { Request, Response, NextFunction } from "express";
import appError from "../utils/appError";
import { getIO } from "../lib/socket";
import logger from "../lib/logger";

const createComment = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { taskId, content } = req.body;
    const userId = req.user?.id;

    if (!taskId || !content || !userId) {
      return next(new appError("Please provide all the required fields", 400));
    }

    const user = await prisma.user.findUnique({
      where: {
        id: userId,
      },
    });

    if (!user) {
      return next(new appError("user not found", 404));
    }

    const task = await prisma.task.findUnique({
      where: { id: taskId },
      include: { project: { select: { id: true, workspaceId: true } } },
    });
    if (!task) {
      return next(new appError("Task not found", 404));
    }

    const isMember = await prisma.workspaceMember.findFirst({
      where: {
        workspaceId: task.project.workspaceId,
        userId: userId,
      },
    });

    if (!isMember) {
      return next(new appError("User is not a member of the workspace", 403));
    }

    const comment = await prisma.comment.create({
      data: {
        taskId,
        content,
        userId,
      },
      include: {
        user: {
          select: { id: true, name: true, email: true },
        },
      },
    });

    getIO()
      .to(`workspace:${task.project.workspaceId}`)
      .emit("comment_created", {
        comment,
      });

    logger.info(
      {
        commentId: comment.id,
        taskId: comment.taskId,
        workspaceId: task.project.workspaceId,
        userId: req.user.id,
      },
      "Comment created successfully",
    );

    res.status(201).json({
      status: "success",
      data: {
        comment,
      },
    });
  } catch (error: Error | any) {
    logger.error(error, "Error creating comment");
    next(new appError("something went wrong", 500));
  }
};

const getTaskComments = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { taskId } = req.params as Record<string, string>;
    const userId = req.user?.id;

    if (!userId) {
      return next(
        new appError("you must be logged in to get your workspace", 404),
      );
    }

    const user = await prisma.user.findUnique({
      where: {
        id: userId,
      },
    });

    if (!user) {
      return next(new appError("user not found", 404));
    }

    const task = await prisma.task.findUnique({
      where: { id: taskId },
      include: { project: { select: { id: true, workspaceId: true } } },
    });
    if (!task) {
      return next(new appError("Task not found", 404));
    }

    const isMember = await prisma.workspaceMember.findFirst({
      where: {
        workspaceId: task.project.workspaceId,
        userId: userId,
      },
    });

    if (!isMember) {
      return next(new appError("User is not a member of the workspace", 403));
    }

    const comments = await prisma.comment.findMany({
      where: { taskId },
      include: { user: { select: { id: true, name: true, email: true } } },
    });
    logger.info(
      {
        taskId: (req.params as Record<string, string>).taskId,
        userId: req.user.id,
        count: comments.length,
      },
      "Task comments fetched successfully",
    );
    res.status(200).json({
      status: "success",
      data: {
        comments,
      },
    });
  } catch (error: Error | any) {
    logger.error(error, "Error getting task comments");
    next(new appError("something went wrong", 500));
  }
};

const deleteComment = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { commentId } = req.params as Record<string, string>;
    const userId = req.user?.id;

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
    if (!comment) {
      return next(new appError("Comment not found", 404));
    }

    const isMember = await prisma.workspaceMember.findFirst({
      where: {
        workspaceId: comment.task.project.workspaceId,
        userId: userId,
      },
    });

    if (!isMember) {
      return next(new appError("User is not a member of the workspace", 403));
    }

    const canDelete =
      comment.userId === userId ||
      isMember.role === "WORKSPACE_ADMIN" ||
      isMember.role === "PROJECT_MANAGER";

    if (!canDelete) {
      return next(
        new appError("User is not authorized to delete this comment", 403),
      );
    }

    await prisma.comment.delete({
      where: { id: commentId },
    });

    getIO()
      .to(`workspace:${comment.task.project.workspaceId}`)
      .emit("comment_deleted", {
        commentId: comment.id,
      });

    logger.info(
      {
        commentId: comment.id,
        taskId: comment.taskId,
        workspaceId: comment.task.project.workspaceId,
        userId: req.user.id,
      },
      "Comment deleted successfully",
    );
    res.status(200).json({
      status: "success",
      data: null,
    });
  } catch (error: Error | any) {
    logger.error(error, "Error deleting comment");
    next(new appError("something went wrong", 500));
  }
};

export { createComment, getTaskComments, deleteComment };
