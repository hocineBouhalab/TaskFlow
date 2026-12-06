import { Request, Response, NextFunction } from "express";
import { WorkspaceRole } from "@prisma/client";
import appError from "../utils/appError";
import logger from "../lib/logger";
import {
  addMemberToWorkspace as addMember,
  createWorkspaceForUser,
  getMembersForUser,
  getWorkspacesForUser,
  removeWorkspaceMember as removeMember,
  updateWorkspaceMemberRole as updateMemberRole,
} from "../modules/workspaces/workspace.service";

function passWorkspaceError(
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

const createWorkspace = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const userId = req.user?.id;
  if (!userId) {
    return next(
      new appError("you must be logged in to create a workspace", 401),
    );
  }

  try {
    const workspace = await createWorkspaceForUser(
      userId,
      req.body.name,
      req.body.description,
    );
    logger.info({ workspaceId: workspace.id, userId }, "Workspace created successfully");
    return res.status(201).json({ status: "success", data: workspace });
  } catch (error: unknown) {
    return passWorkspaceError(error, "Error creating workspace", next);
  }
};

const getMyWorkspace = async (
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
    const workspaces = await getWorkspacesForUser(userId);
    logger.info(
      { userId, count: workspaces.length },
      "User workspaces fetched successfully",
    );
    return res.status(200).json({ status: "success", data: workspaces });
  } catch (error: unknown) {
    return passWorkspaceError(error, "Error getting user workspaces", next);
  }
};

const addMemberToWorkspace = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const userId = req.user?.id;
  if (!userId) {
    return next(
      new appError("you must be logged in to create a workspace", 401),
    );
  }

  try {
    const member = await addMember(
      userId,
      req.params.workspaceId as string,
      req.body.email,
      req.body.role as WorkspaceRole | undefined,
    );
    return res.status(201).json({ status: "success", data: member });
  } catch (error: unknown) {
    return passWorkspaceError(error, "Error adding member to workspace", next);
  }
};

const getWorkspaceMembers = async (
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
    const members = await getMembersForUser(
      userId,
      req.params.workspaceId as string,
    );
    return res.status(200).json({ status: "success", data: members });
  } catch (error: unknown) {
    return passWorkspaceError(error, "Error getting workspace members", next);
  }
};

const updateWorkspaceMemberRole = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const userId = req.user?.id;
  if (!userId) return next(new appError("Unauthorized", 401));

  try {
    const member = await updateMemberRole(
      userId,
      req.params.workspaceId as string,
      req.params.memberId as string,
      req.body.role as WorkspaceRole,
    );
    return res.status(200).json({ status: "success", data: member });
  } catch (error: unknown) {
    return passWorkspaceError(error, "Error updating member role", next);
  }
};

const removeWorkspaceMember = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const userId = req.user?.id;
  if (!userId) return next(new appError("Unauthorized", 401));

  try {
    await removeMember(
      userId,
      req.params.workspaceId as string,
      req.params.memberId as string,
    );
    return res.status(200).json({ status: "success", data: null });
  } catch (error: unknown) {
    return passWorkspaceError(error, "Error removing workspace member", next);
  }
};

export {
  createWorkspace,
  getMyWorkspace,
  addMemberToWorkspace,
  getWorkspaceMembers,
  updateWorkspaceMemberRole,
  removeWorkspaceMember,
};
