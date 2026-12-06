import { Request, Response, NextFunction } from "express";
import { getIO } from "../lib/socket";
import { redis } from "../lib/redis";
import logger from "../lib/logger";
import appError from "../utils/appError";
import {
  createTaskForUser,
  deleteTaskForUser,
  getProjectTasksForUser,
  getTasksForUser,
  updateTaskForUser,
} from "../modules/tasks/task.service";

function queryString(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

function routeParam(value: string | string[] | undefined, name: string): string {
  if (typeof value === "string") return value;
  if (Array.isArray(value) && value.length === 1) return value[0];
  throw new appError(`Invalid ${name}`, 400);
}

function passTaskError(
  error: unknown,
  message: string,
  next: NextFunction,
): void {
  if (error instanceof appError) {
    next(error);
    return;
  }
  logger.error(error, message);
  next(new appError("something went wrong", 500));
}

export const createTask = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const userId = req.user?.id;
  if (!userId) {
    return next(
      new appError("you must be logged in to get your workspace", 401),
    );
  }

  try {
    const result = await createTaskForUser(userId, req.body);
    getIO()
      .to(`workspace:${result.workspaceId}`)
      .emit("task_created", { task: result.task });
    void redis.del(`analytics:${result.workspaceId}`);
    logger.info(
      { taskId: result.task.id, projectId: result.projectId, userId },
      "Task created successfully",
    );

    return res.status(201).json({
      status: "success",
      data: { task: result.task },
    });
  } catch (error: unknown) {
    return passTaskError(error, "Error creating task", next);
  }
};

export const getProjectTasks = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const userId = req.user?.id;
  if (!userId) {
    return next(
      new appError("you must be logged in to get your workspace", 401),
    );
  }

  try {
    const result = await getProjectTasksForUser(
      userId,
      routeParam(req.params.projectId, "project id"),
      {
        status: queryString(req.query.status),
        priority: queryString(req.query.priority),
      },
    );
    logger.info(
      { projectId: result.projectId, userId, count: result.tasks.length },
      "Project tasks fetched successfully",
    );

    return res.status(200).json({
      status: "success",
      data: { tasks: result.tasks },
    });
  } catch (error: unknown) {
    return passTaskError(error, "Error getting project tasks", next);
  }
};

export const updateTask = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const userId = req.user?.id;
  if (!userId) {
    return next(
      new appError("you must be logged in to get your workspace", 401),
    );
  }

  try {
    const result = await updateTaskForUser(
      userId,
      routeParam(req.params.taskId, "task id"),
      req.body,
    );
    getIO()
      .to(`workspace:${result.workspaceId}`)
      .emit("task_updated", { task: result.task });
    void redis.del(`analytics:${result.workspaceId}`);
    logger.info(
      { taskId: result.task.id, projectId: result.projectId, userId },
      "Task updated successfully",
    );

    return res.status(200).json({
      status: "success",
      data: { task: result.task },
    });
  } catch (error: unknown) {
    return passTaskError(error, "Error updating task", next);
  }
};

export const deleteTask = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const userId = req.user?.id;
  if (!userId) {
    return next(new appError("you must be logged in to delete task", 401));
  }

  try {
    const result = await deleteTaskForUser(
      userId,
      routeParam(req.params.taskId, "task id"),
    );
    getIO()
      .to(`workspace:${result.workspaceId}`)
      .emit("task_deleted", { taskId: result.task.id });
    void redis.del(`analytics:${result.workspaceId}`);
    logger.info(
      { taskId: result.task.id, projectId: result.projectId, userId },
      "Task deleted successfully",
    );

    return res.status(200).json({
      status: "success",
      data: { task: result.task },
    });
  } catch (error: unknown) {
    return passTaskError(error, "Error deleting task", next);
  }
};

export const getMyTasks = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const userId = req.user?.id;
  if (!userId) return next(new appError("Unauthorized", 401));

  try {
    const tasks = await getTasksForUser(userId, {
      status: queryString(req.query.status),
      priority: queryString(req.query.priority),
      scope: queryString(req.query.scope),
    });
    return res.status(200).json({
      status: "success",
      data: { tasks },
    });
  } catch (error: unknown) {
    return passTaskError(error, "Error getting user tasks", next);
  }
};
