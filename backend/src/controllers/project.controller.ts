import { prisma } from "../lib/prisma";
import { Request, Response, NextFunction } from "express";
import appError from "../utils/appError";
import logger from "../lib/logger";
import { redis } from "../lib/redis";
import { WorkspaceRole } from "@prisma/client";

const createProject = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { name, description, workspaceId } = req.body;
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

    const member = await prisma.workspaceMember.findUnique({
      where: {
        userId_workspaceId: {
          userId,
          workspaceId,
        },
      },
    });

    if (!member || member.role !== WorkspaceRole.WORKSPACE_ADMIN) {
      return next(
        new appError("You are not authorized to create a project", 401),
      );
    }

    const project = await prisma.project.create({
      data: {
        name,
        description: description || "",
        workspaceId,
      },
    });

    logger.info(
      {
        projectId: project.id,
        workspaceId: project.workspaceId,
        userId: req.user.id,
      },
      "Project created successfully",
    );
    res.status(201).json({
      status: "success",
      data: project,
    });
  } catch (error: Error | any) {
    logger.error(error, "Error creating project");
    next(new appError("something went wrong", 500));
  }
};

const getWorkspaceProjects = async (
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

    const member = await prisma.workspaceMember.findUnique({
      where: {
        userId_workspaceId: {
          userId,
          workspaceId,
        },
      },
    });

    if (!member) {
      return next(new appError("You are not a member of this workspace", 401));
    }

    const projects = await prisma.project.findMany({
      where: {
        workspaceId,
      },
      include: {
        _count: {
          select: {
            tasks: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    logger.info(
      {
        workspaceId,
        userId: req.user.id,
        count: projects.length,
      },
      "Workspace projects fetched successfully",
    );

    res.status(200).json({
      status: "success",
      data: projects,
    });
  } catch (error: Error | any) {
    logger.error(error, "Error getting workspace projects");
    next(new appError("something went wrong", 500));
  }
};

const getProjectById = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { projectId } = req.params as Record<string, string>;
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

    const project = await prisma.project.findUnique({
      where: {
        id: projectId,
      },
      include: {
        _count: {
          select: {
            tasks: true,
          },
        },
        workspace: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    if (!project) {
      return next(new appError("Project not found", 404));
    }

    const member = await prisma.workspaceMember.findUnique({
      where: {
        userId_workspaceId: {
          userId,
          workspaceId: project.workspaceId,
        },
      },
    });

    if (!member) {
      return next(new appError("You are not a member of this workspace", 401));
    }

    logger.info(
      {
        projectId: (req.params as Record<string, string>).projectId,
        userId: req.user.id,
        project: project.name,
      },
      "Project fetched successfully",
    );
    res.status(200).json({
      status: "success",
      data: project,
    });
  } catch (error: Error | any) {
    logger.error(error, "Error getting project by ID");
    next(new appError("something went wrong", 500));
  }
};

const deleteProject = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { projectId } = req.params as Record<string, string>;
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

    const project = await prisma.project.findUnique({
      where: {
        id: projectId,
      },
    });

    if (!project) {
      return next(new appError("Project not found", 404));
    }

    const member = await prisma.workspaceMember.findUnique({
      where: {
        userId_workspaceId: {
          userId,
          workspaceId: project.workspaceId,
        },
      },
    });

    if (!member || member.role !== WorkspaceRole.WORKSPACE_ADMIN) {
      return next(
        new appError("You are not authorized to delete this project", 401),
      );
    }

    await prisma.$transaction([
      prisma.comment.deleteMany({
        where: {
          task: {
            projectId,
          },
        },
      }),
      prisma.task.deleteMany({
        where: {
          projectId,
        },
      }),
      prisma.project.delete({
        where: {
          id: projectId,
        },
      }),
    ]);

    await redis.del(`analytics:${project.workspaceId}`).catch(() => {});

    logger.info(
      {
        projectId: (req.params as Record<string, string>).projectId,
        userId: req.user.id,
        project: project.name,
      },
      "Project deleted successfully",
    );
    res.status(204).json({
      status: "success",
      data: null,
    });
  } catch (error: Error | any) {
    logger.error(error, "Error deleting project");
    next(new appError("something went wrong", 500));
  }
};

const getMyProjects = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return next(new appError("Unauthorized", 401));
    }

    const memberships = await prisma.workspaceMember.findMany({
      where: { userId },
      select: { workspaceId: true, role: true },
    });

    if (memberships.length === 0) {
      return res.status(200).json({ status: "success", data: [] });
    }

    const roleByWorkspace = new Map(
      memberships.map((m) => [m.workspaceId, m.role]),
    );

    const projects = await prisma.project.findMany({
      where: {
        workspaceId: { in: memberships.map((m) => m.workspaceId) },
      },
      include: {
        workspace: { select: { id: true, name: true } },
        _count: { select: { tasks: true } },
      },
      orderBy: { updatedAt: "desc" },
    });

    const enriched = projects.map((p) => ({
      ...p,
      userRole: roleByWorkspace.get(p.workspaceId) || WorkspaceRole.MEMBER,
    }));

    res.status(200).json({
      status: "success",
      data: enriched,
    });
  } catch (error: Error | any) {
    logger.error(error, "Error fetching user projects");
    next(new appError("something went wrong", 500));
  }
};

export {
  createProject,
  getWorkspaceProjects,
  getProjectById,
  deleteProject,
  getMyProjects,
};
