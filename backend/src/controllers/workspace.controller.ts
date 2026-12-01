import { prisma } from "../lib/prisma";
import { Request, Response, NextFunction } from "express";
import appError from "../utils/appError";
import logger from "../lib/logger";
import { WorkspaceRole } from "@prisma/client";

const createWorkspace = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { name, description } = req.body;

    const userId = req.user.id;
    if (!userId) {
      return next(
        new appError("you must be logged in to create a workspace", 401),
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

    const existingWorkspace = await prisma.workspace.findFirst({
      where: {
        name,
      },
    });
    if (existingWorkspace) {
      return next(new appError("Workspace name already exists", 400));
    }

    const workspace = await prisma.$transaction(async (tx) => {
      const newWorkspace = await tx.workspace.create({
        data: {
          name,
          description: description || "",
        },
      });

      await tx.workspaceMember.create({
        data: {
          userId,
          workspaceId: newWorkspace.id,
          role: WorkspaceRole.WORKSPACE_ADMIN,
        },
      });

      return newWorkspace;
    });

    logger.info(
      { workspaceId: workspace?.id, userId: req.user.id },
      "Workspace created successfully",
    );

    res.status(201).json({
      status: "success",
      data: workspace,
    });
  } catch (error: Error | any) {
    logger.error(error, "Error creating workspace");
    next(new appError("something went wrong", 500));
  }
};

const getMyWorkspace = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const userId = req.user.id;
    if (!userId) {
      return next(
        new appError("you must be logged in to get your workspace", 401),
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

    const membership = await prisma.workspaceMember.findMany({
      where: {
        userId,
      },

      include: {
        workspace: {
          include: {
            _count: {
              select: {
                members: true,
                projects: true,
              },
            },
          },
        },
      },
    });

    const workspaces = membership.map((membership) => ({
      ...membership.workspace,
      role: membership.role,
    }));

    logger.info(
      { userId: req.user.id, count: workspaces.length },
      "User workspaces fetched successfully",
    );
    res.status(200).json({
      status: "success",
      data: workspaces,
    });
  } catch (error: Error | any) {
    logger.error(error, "Error getting user workspaces");
    next(new appError("something went wrong", 500));
  }
};

const addMemberToWorkspace = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { email, role } = req.body;
    const { workspaceId } = req.params as Record<string, string>;
    const currentUser = req.user.id;

    if (!currentUser) {
      return next(
        new appError("you must be logged in to create a workspace", 401),
      );
    }

    const existingUser = await prisma.user.findUnique({
      where: {
        id: currentUser,
      },
    });
    if (!existingUser) {
      return next(new appError("user not found", 404));
    }

    const currentMember = await prisma.workspaceMember.findUnique({
      where: {
        userId_workspaceId: {
          userId: currentUser,
          workspaceId,
        },
      },
    });

    if (
      !currentMember ||
      currentMember?.role !== WorkspaceRole.WORKSPACE_ADMIN
    ) {
      return next(
        new appError("you must be workspace admin to add a member", 401),
      );
    }

    const user = await prisma.user.findUnique({
      where: {
        email,
      },
    });

    if (!user) {
      return next(new appError("user not found", 404));
    }

    const existingMember = await prisma.workspaceMember.findUnique({
      where: {
        userId_workspaceId: {
          userId: user.id,
          workspaceId,
        },
      },
    });
    if (existingMember) {
      return next(
        new appError("user is already a member of this workspace", 400),
      );
    }

    const member = await prisma.workspaceMember.create({
      data: {
        userId: user.id,
        workspaceId,
        role: role || WorkspaceRole.MEMBER,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
          },
        },
      },
    });

    res.status(201).json({
      status: "success",
      data: member,
    });
  } catch (error: Error | any) {
    logger.error(error, "Error adding member to workspace");
    next(new appError("something went wrong", 500));
  }
};

const getWorkspaceMembers = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { workspaceId } = req.params as Record<string, string>;
    const userId = req.user.id;

    if (!userId) {
      return next(
        new appError("you must be logged in to get your workspace", 401),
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

    const isMember = await prisma.workspaceMember.findUnique({
      where: {
        userId_workspaceId: {
          userId,
          workspaceId,
        },
      },
    });

    if (
      !isMember ||
      (isMember.role !== WorkspaceRole.WORKSPACE_ADMIN &&
        isMember.role !== WorkspaceRole.PROJECT_MANAGER)
    ) {
      return next(new appError("You are not a member of this workspace", 403));
    }

    const members = await prisma.workspaceMember.findMany({
      where: { workspaceId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
          },
        },
      },
    });

    res.status(200).json({
      status: "success",
      data: members,
    });
  } catch (error: Error | any) {
    logger.error(error, "Error getting workspace members");
    next(new appError("something went wrong", 500));
  }
};

export {
  createWorkspace,
  getMyWorkspace,
  addMemberToWorkspace,
  getWorkspaceMembers,
};
