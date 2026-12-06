import { Request, Response, NextFunction } from "express";
import appError from "../utils/appError";
import { getIO } from "../lib/socket";
import logger from "../lib/logger";
import {
  createCommentForUser,
  deleteCommentForUser,
  getTaskCommentsForUser,
} from "../modules/comments/comment.service";

const forwardError = (
  error: unknown,
  message: string,
  next: NextFunction,
) => {
  if (error instanceof appError) return next(error);
  logger.error(error, message);
  return next(new appError("something went wrong", 500));
};

const createComment = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const userId = req.user?.id;
  const { taskId, content } = req.body;
  if (!taskId || !content || !userId) {
    return next(new appError("Please provide all the required fields", 400));
  }

  try {
    const { comment, workspaceId } = await createCommentForUser(
      userId,
      taskId,
      content,
    );
    getIO().to(`workspace:${workspaceId}`).emit("comment_created", { comment });
    logger.info(
      { commentId: comment.id, taskId, workspaceId, userId },
      "Comment created successfully",
    );
    return res.status(201).json({ status: "success", data: { comment } });
  } catch (error: unknown) {
    return forwardError(error, "Error creating comment", next);
  }
};

const getTaskComments = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const userId = req.user?.id;
  if (!userId) {
    return next(new appError("you must be logged in to get your workspace", 404));
  }

  try {
    const { taskId } = req.params as Record<string, string>;
    const comments = await getTaskCommentsForUser(userId, taskId);
    logger.info(
      { taskId, userId, count: comments.length },
      "Task comments fetched successfully",
    );
    return res.status(200).json({ status: "success", data: { comments } });
  } catch (error: unknown) {
    return forwardError(error, "Error getting task comments", next);
  }
};

const deleteComment = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const userId = req.user?.id;
  if (!userId) return next(new appError("Unauthorized", 401));

  try {
    const { commentId } = req.params as Record<string, string>;
    const { comment, workspaceId } = await deleteCommentForUser(
      userId,
      commentId,
    );
    getIO().to(`workspace:${workspaceId}`).emit("comment_deleted", {
      commentId: comment.id,
    });
    logger.info(
      { commentId: comment.id, taskId: comment.taskId, workspaceId, userId },
      "Comment deleted successfully",
    );
    return res.status(200).json({ status: "success", data: null });
  } catch (error: unknown) {
    return forwardError(error, "Error deleting comment", next);
  }
};

export { createComment, getTaskComments, deleteComment };
