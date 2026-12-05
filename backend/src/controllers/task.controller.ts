import { prisma } from "../lib/prisma";
import appError from "../utils/appError";
import { Request, Response, NextFunction } from "express";
import { getIO } from "../lib/socket";
import { redis } from "../lib/redis";
import logger from "../lib/logger";
import { TaskPriority, TaskStatus, WorkspaceRole } from "@prisma/client";

const createTask = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const {
      title,
      description,
      priority,
      status,
      dueDate,
      projectId,
      assigneeId,
    } = req.body;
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

    const existingProject = await prisma.project.findUnique({
      where: {
        id: projectId,
      },
    });

    if (!existingProject) {
      return res.status(404).json({ error: "المشروع غير موجود" });
    }
    const existingCreator = await prisma.workspaceMember.findUnique({
      where: {
        userId_workspaceId: {
          userId,
          workspaceId: existingProject.workspaceId,
        },
      },
    });

    if (!existingCreator) {
      return res.status(404).json({ error: "المستخدم غير موجود في المشروع" });
    }

    if (
      existingCreator.role !== WorkspaceRole.WORKSPACE_ADMIN &&
      existingCreator.role !== WorkspaceRole.PROJECT_MANAGER
    ) {
      return next(
        new appError("you don't have permission to create a task", 403),
      );
    }

    const cacheKey = `analytics:${existingProject.workspaceId}`;

    if (assigneeId) {
      const existingAssignee = await prisma.workspaceMember.findUnique({
        where: {
          userId_workspaceId: {
            userId: assigneeId,
            workspaceId: existingProject.workspaceId,
          },
        },
      });

      if (!existingAssignee) {
        return res
          .status(404)
          .json({ error: "المستخدم المكلف غير موجود في مساحة العمل" });
      }
    }

    const task = await prisma.task.create({
      data: {
        title,
        description,
        priority: priority || TaskPriority.MEDIUM,
        status: status || TaskStatus.TODO,
        dueDate: dueDate ? new Date(dueDate) : null,
        projectId,
        assigneeId: assigneeId || null,
        creatorId: userId!,
      },
      include: {
        assignee: {
          select: { id: true, name: true, email: true },
        },
        creator: {
          select: { id: true, name: true, email: true },
        },
      },
    });
    getIO()
      .to(`workspace:${existingProject.workspaceId}`)
      .emit("task_created", {
        task,
      });

    redis.del(cacheKey);

    logger.info(
      { taskId: task.id, projectId: existingProject.id, userId: req.user.id },
      "Task created successfully",
    );

    res.status(201).json({
      status: "success",
      data: {
        task,
      },
    });
  } catch (error: Error | any) {
    logger.error(error, "Error creating task");
    next(new appError("something went wrong", 500));
  }
};

const getProjectTasks = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { projectId } = req.params as Record<string, string>;
    const { status, priority } = req.query;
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

    const existingProject = await prisma.project.findUnique({
      where: {
        id: projectId,
      },
    });

    if (!existingProject) {
      return res.status(404).json({ error: "المشروع غير موجود" });
    }

    const existingMember = await prisma.workspaceMember.findUnique({
      where: {
        userId_workspaceId: {
          userId,
          workspaceId: existingProject.workspaceId,
        },
      },
    });

    if (!existingMember) {
      return res.status(404).json({ error: "المستخدم غير موجود في المشروع" });
    }

    const whereClause: any = { projectId };
    if (status) whereClause.status = status as string;
    if (priority) whereClause.priority = priority as string;

    const tasks = await prisma.task.findMany({
      where: whereClause,
      include: {
        assignee: {
          select: { id: true, name: true, email: true },
        },
        creator: {
          select: { id: true, name: true, email: true },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    logger.info(
      {
        projectId: existingProject.id,
        userId: req.user.id,
        count: tasks.length,
      },
      "Project tasks fetched successfully",
    );
    res.status(200).json({
      status: "success",
      data: {
        tasks,
      },
    });
  } catch (error: Error | any) {
    logger.error(error, "Error getting project tasks");
    next(new appError("something went wrong", 500));
  }
};

const updateTask = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { taskId } = req.params as Record<string, string>;
    const { title, description, priority, status, dueDate, assigneeId } =
      req.body;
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

    const existingTask = await prisma.task.findUnique({
      where: {
        id: taskId,
      },
      include: {
        project: {
          select: {
            workspaceId: true,
          },
        },
      },
    });

    const cacheKey = `analytics:${existingTask?.project?.workspaceId}`;

    if (!existingTask) {
      return res.status(404).json({ error: "المهمة غير موجودة" });
    }

    const existingMember = await prisma.workspaceMember.findUnique({
      where: {
        userId_workspaceId: {
          userId,
          workspaceId: existingTask.project.workspaceId,
        },
      },
    });

    if (!existingMember) {
      return res.status(404).json({ error: "المستخدم غير موجود في المشروع" });
    }

    const isManagerOrAdmin =
      existingMember.role === WorkspaceRole.WORKSPACE_ADMIN ||
      existingMember.role === WorkspaceRole.PROJECT_MANAGER;
    const isTaskOwnerOrAssignee =
      existingTask.creatorId === userId || existingTask.assigneeId === userId;

    const hasNonStatusUpdates =
      title !== undefined ||
      description !== undefined ||
      priority !== undefined ||
      dueDate !== undefined ||
      assigneeId !== undefined;

    if (!isManagerOrAdmin) {
      if (!isTaskOwnerOrAssignee || hasNonStatusUpdates) {
        return next(
          new appError("you don't have permission to update task", 403),
        );
      }
    }

    const updatedTask = await prisma.task.update({
      where: { id: taskId },
      data: {
        ...(title && { title }),
        ...(description !== undefined && { description }),
        ...(priority && { priority }),
        ...(status && { status }),
        ...(dueDate !== undefined && {
          dueDate: dueDate ? new Date(dueDate) : null,
        }),
        ...(assigneeId !== undefined && { assigneeId }),
      },
      include: {
        assignee: {
          select: { id: true, name: true, email: true },
        },
      },
    });

    getIO()
      .to(`workspace:${existingTask.project.workspaceId}`)
      .emit("task_updated", {
        task: updatedTask,
      });

    redis.del(cacheKey);

    logger.info(
      {
        taskId: updatedTask.id,
        projectId: existingTask.projectId,
        userId: req.user.id,
      },
      "Task updated successfully",
    );
    res.status(200).json({
      status: "success",
      data: {
        task: updatedTask,
      },
    });
  } catch (error: Error | any) {
    logger.error(error, "Error updating task");
    next(new appError("something went wrong", 500));
  }
};

const deleteTask = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { taskId } = req.params as Record<string, string>;
    const userId = req.user?.id;
    if (!userId) {
      return next(new appError("you must be logged in to delete task", 401));
    }

    const user = await prisma.user.findUnique({
      where: {
        id: userId,
      },
    });

    if (!user) {
      return next(new appError("user not found", 404));
    }

    const existingTask = await prisma.task.findUnique({
      where: {
        id: taskId,
      },
      include: {
        project: {
          select: {
            workspaceId: true,
          },
        },
      },
    });

    const cacheKey = `analytics:${existingTask?.project?.workspaceId}`;

    if (!existingTask) {
      return res.status(404).json({ error: "المهمة غير موجودة" });
    }

    const existingMember = await prisma.workspaceMember.findUnique({
      where: {
        userId_workspaceId: {
          userId,
          workspaceId: existingTask.project.workspaceId,
        },
      },
    });

    if (!existingMember) {
      return res.status(404).json({ error: "المستخدم غير موجود في المشروع" });
    }

    const isCreator = existingTask.creatorId === userId;
    const isAuthorizedRole =
      existingMember?.role === WorkspaceRole.WORKSPACE_ADMIN ||
      existingMember?.role === WorkspaceRole.PROJECT_MANAGER;

    if (!isCreator && !isAuthorizedRole) {
      return res.status(403).json({ error: "ليس لديك صلاحية لحذف هذه المهمة" });
    }

    const [, task] = await prisma.$transaction([
      prisma.comment.deleteMany({
        where: {
          taskId,
        },
      }),
      prisma.task.delete({
        where: {
          id: taskId,
        },
      }),
    ]);

    getIO()
      .to(`workspace:${existingTask.project.workspaceId}`)
      .emit("task_deleted", {
        taskId: existingTask.id,
      });

    redis.del(cacheKey);

    logger.info(
      {
        taskId: task.id,
        projectId: existingTask.projectId,
        userId: req.user.id,
      },
      "Task deleted successfully",
    );

    res.status(200).json({
      status: "success",
      data: {
        task,
      },
    });
  } catch (error: Error | any) {
    logger.error(error, "Error deleting task");
    next(new appError("something went wrong", 500));
  }
};

const getMyTasks = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.id;
    const { status, priority, scope } = req.query;

    if (!userId) {
      return next(new appError("Unauthorized", 401));
    }

    const memberships = await prisma.workspaceMember.findMany({
      where: { userId },
      select: { workspaceId: true },
    });

    if (memberships.length === 0) {
      return res.status(200).json({ status: "success", data: { tasks: [] } });
    }

    const workspaceIds = memberships.map((m) => m.workspaceId);
    const scopeFilter =
      scope === "assigned"
        ? { assigneeId: userId }
        : scope === "created"
          ? { creatorId: userId }
          : { OR: [{ assigneeId: userId }, { creatorId: userId }] };

    const whereClause: Record<string, unknown> = {
      project: { workspaceId: { in: workspaceIds } },
      ...scopeFilter,
    };
    if (status) whereClause.status = status as string;
    if (priority) whereClause.priority = priority as string;

    const tasks = await prisma.task.findMany({
      where: whereClause,
      include: {
        project: {
          select: {
            id: true,
            name: true,
            workspaceId: true,
            workspace: { select: { id: true, name: true } },
          },
        },
        assignee: { select: { id: true, name: true, email: true } },
        creator: { select: { id: true, name: true, email: true } },
      },
      orderBy: [{ dueDate: "asc" }, { createdAt: "desc" }],
    });

    res.status(200).json({
      status: "success",
      data: {
        tasks,
      },
    });
  } catch (error: Error | any) {
    logger.error(error, "Error getting user tasks");
    next(new appError("something went wrong", 500));
  }
};

export { createTask, getProjectTasks, updateTask, deleteTask, getMyTasks };
