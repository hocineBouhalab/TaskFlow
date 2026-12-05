import { Request, Response, NextFunction } from "express";
import { prisma } from "../lib/prisma";
import appError from "../utils/appError";
import { redis } from "../lib/redis";
import logger from "../lib/logger";

export const getWorkspaceAnalytics = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { workspaceId } = req.params as Record<string, string>;
    const userId = req.user?.id;
    const cacheKey = `analytics:${workspaceId}`;

    const isMember = await prisma.workspaceMember.findUnique({
      where: {
        userId_workspaceId: {
          userId: userId!,
          workspaceId,
        },
      },
    });

    if (!isMember) {
      return next(
        new appError("غير مصرح لك بالوصول لإحصائيات مساحة العمل هذه", 403),
      );
    }

    const cachedAnalytics = await redis.get(cacheKey);
    if (cachedAnalytics) {
      return res.status(200).json({
        status: "success",
        data: JSON.parse(cachedAnalytics),
      });
    }

    const projects = await prisma.project.findMany({
      where: { workspaceId },
      select: { id: true },
    });

    const projectIds = projects.map((p) => p.id);

    if (projectIds.length === 0) {
      return res.status(200).json({
        status: "success",
        data: {
          overview: {
            totalTasks: 0,
            completedTasks: 0,
            inProgressTasks: 0,
            inReviewTasks: 0,
            todoTasks: 0,
            completionRate: 0,
          },
          priorityBreakdown: { URGENT: 0, HIGH: 0, MEDIUM: 0, LOW: 0 },
          overdueTasksCount: 0,
        },
      });
    }

    const taskStatusCounts = await prisma.task.groupBy({
      by: ["status"],
      where: { projectId: { in: projectIds } },
      _count: { status: true },
    });

    const taskPriorityCounts = await prisma.task.groupBy({
      by: ["priority"],
      where: { projectId: { in: projectIds } },
      _count: { priority: true },
    });

    const overdueTasksCount = await prisma.task.count({
      where: {
        projectId: { in: projectIds },
        status: { not: "DONE" },
        dueDate: { lt: new Date() },
      },
    });

    const statusMap = taskStatusCounts.reduce(
      (acc, curr) => {
        acc[curr.status] = curr._count.status;
        return acc;
      },
      {} as Record<string, number>,
    );

    const priorityMap = taskPriorityCounts.reduce(
      (acc, curr) => {
        acc[curr.priority] = curr._count.priority;
        return acc;
      },
      {} as Record<string, number>,
    );

    const totalTasks = Object.values(statusMap).reduce((a, b) => a + b, 0);
    const completedTasks = statusMap["DONE"] || 0;
    const completionRate =
      totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    const analytics = {
      overview: {
        totalTasks,
        completedTasks,
        inProgressTasks: statusMap["IN_PROGRESS"] || 0,
        inReviewTasks: statusMap["IN_REVIEW"] || 0,
        todoTasks: statusMap["TODO"] || 0,
        completionRate,
      },
      priorityBreakdown: {
        URGENT: priorityMap["URGENT"] || 0,
        HIGH: priorityMap["HIGH"] || 0,
        MEDIUM: priorityMap["MEDIUM"] || 0,
        LOW: priorityMap["LOW"] || 0,
      },
      overdueTasksCount,
    };

    await redis.setex(cacheKey, 60, JSON.stringify(analytics));

    logger.info(
      {
        workspaceId,
        userId,
        analytics,
      },
      "Analytics retrieved successfully",
    );

    res.status(200).json({
      status: "success",
      data: analytics,
      message: "Analytics retrieved successfully",
    });
  } catch (error: Error | any) {
    logger.error(error, "Error getting analytics");
    next(new appError("something went wrong", 500));
  }
};
