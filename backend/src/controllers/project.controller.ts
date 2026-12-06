import { Request, Response, NextFunction } from "express";
import appError from "../utils/appError";
import logger from "../lib/logger";
import {
  createProjectForUser,
  deleteProjectForUser,
  getProjectForUser,
  getProjectsForUser,
  getWorkspaceProjectsForUser,
} from "../modules/projects/project.service";

const forwardError = (
  error: unknown,
  message: string,
  next: NextFunction,
) => {
  if (error instanceof appError) return next(error);
  logger.error(error, message);
  return next(new appError("something went wrong", 500));
};

const createProject = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const userId = req.user?.id;
  if (!userId) return next(new appError("Unauthorized", 401));

  try {
    const project = await createProjectForUser(userId, req.body);
    logger.info(
      { projectId: project.id, workspaceId: project.workspaceId, userId },
      "Project created successfully",
    );
    return res.status(201).json({ status: "success", data: project });
  } catch (error: unknown) {
    return forwardError(error, "Error creating project", next);
  }
};

const getWorkspaceProjects = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const userId = req.user?.id;
  if (!userId) return next(new appError("Unauthorized", 401));

  try {
    const { workspaceId } = req.params as Record<string, string>;
    const projects = await getWorkspaceProjectsForUser(userId, workspaceId);
    logger.info(
      { workspaceId, userId, count: projects.length },
      "Workspace projects fetched successfully",
    );
    return res.status(200).json({ status: "success", data: projects });
  } catch (error: unknown) {
    return forwardError(error, "Error getting workspace projects", next);
  }
};

const getProjectById = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const userId = req.user?.id;
  if (!userId) return next(new appError("Unauthorized", 401));

  try {
    const { projectId } = req.params as Record<string, string>;
    const project = await getProjectForUser(userId, projectId);
    logger.info(
      { projectId, userId, project: project.name },
      "Project fetched successfully",
    );
    return res.status(200).json({ status: "success", data: project });
  } catch (error: unknown) {
    return forwardError(error, "Error getting project by ID", next);
  }
};

const deleteProject = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const userId = req.user?.id;
  if (!userId) return next(new appError("Unauthorized", 401));

  try {
    const { projectId } = req.params as Record<string, string>;
    const project = await deleteProjectForUser(userId, projectId);
    logger.info(
      { projectId, userId, project: project.name },
      "Project deleted successfully",
    );
    return res.status(204).json({ status: "success", data: null });
  } catch (error: unknown) {
    return forwardError(error, "Error deleting project", next);
  }
};

const getMyProjects = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const userId = req.user?.id;
  if (!userId) return next(new appError("Unauthorized", 401));

  try {
    const projects = await getProjectsForUser(userId);
    return res.status(200).json({ status: "success", data: projects });
  } catch (error: unknown) {
    return forwardError(error, "Error fetching user projects", next);
  }
};

export {
  createProject,
  getWorkspaceProjects,
  getProjectById,
  deleteProject,
  getMyProjects,
};
