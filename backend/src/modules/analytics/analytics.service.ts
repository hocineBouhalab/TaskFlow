import { prisma } from "../../lib/prisma";
import { redis } from "../../lib/redis";
import appError from "../../utils/appError";

export async function getWorkspaceAnalyticsForUser(
  userId: string,
  workspaceId: string,
) {
  const membership = await prisma.workspaceMember.findUnique({
    where: { userId_workspaceId: { userId, workspaceId } },
  });
  if (!membership) {
    throw new appError("غير مصرح لك بالوصول لإحصائيات مساحة العمل هذه", 403);
  }

  const cacheKey = `analytics:${workspaceId}`;
  const cachedAnalytics = await redis.get(cacheKey);
  if (cachedAnalytics) {
    return {
      analytics: JSON.parse(cachedAnalytics),
      includeMessage: false,
      shouldLog: false,
    };
  }

  const projects = await prisma.project.findMany({
    where: { workspaceId },
    select: { id: true },
  });
  const projectIds = projects.map((project) => project.id);

  if (projectIds.length === 0) {
    return {
      analytics: {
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
      includeMessage: false,
      shouldLog: false,
    };
  }

  const [taskStatusCounts, taskPriorityCounts, overdueTasksCount] =
    await Promise.all([
      prisma.task.groupBy({
        by: ["status"],
        where: { projectId: { in: projectIds } },
        _count: { status: true },
      }),
      prisma.task.groupBy({
        by: ["priority"],
        where: { projectId: { in: projectIds } },
        _count: { priority: true },
      }),
      prisma.task.count({
        where: {
          projectId: { in: projectIds },
          status: { not: "DONE" },
          dueDate: { lt: new Date() },
        },
      }),
    ]);

  const statusCounts = taskStatusCounts.reduce(
    (counts, task) => {
      counts[task.status] = task._count.status;
      return counts;
    },
    {} as Record<string, number>,
  );
  const priorityCounts = taskPriorityCounts.reduce(
    (counts, task) => {
      counts[task.priority] = task._count.priority;
      return counts;
    },
    {} as Record<string, number>,
  );

  const totalTasks = Object.values(statusCounts).reduce(
    (total, count) => total + count,
    0,
  );
  const completedTasks = statusCounts.DONE || 0;

  const analytics = {
    overview: {
      totalTasks,
      completedTasks,
      inProgressTasks: statusCounts.IN_PROGRESS || 0,
      inReviewTasks: statusCounts.IN_REVIEW || 0,
      todoTasks: statusCounts.TODO || 0,
      completionRate:
        totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0,
    },
    priorityBreakdown: {
      URGENT: priorityCounts.URGENT || 0,
      HIGH: priorityCounts.HIGH || 0,
      MEDIUM: priorityCounts.MEDIUM || 0,
      LOW: priorityCounts.LOW || 0,
    },
    overdueTasksCount,
  };

  await redis.setex(cacheKey, 60, JSON.stringify(analytics));
  return { analytics, includeMessage: true, shouldLog: true };
}
