import { Request, Response, NextFunction } from "express";
import appError from "../utils/appError";
import logger from "../lib/logger";
import { getWorkspaceAnalyticsForUser } from "../modules/analytics/analytics.service";

export const getWorkspaceAnalytics = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const userId = req.user?.id;
  const workspaceId = req.params.workspaceId as string;
  if (!userId) return next(new appError("Unauthorized", 401));

  try {
    const result = await getWorkspaceAnalyticsForUser(userId, workspaceId);
    if (result.shouldLog) {
      logger.info(
        { workspaceId, userId, analytics: result.analytics },
        "Analytics retrieved successfully",
      );
    }

    const response: {
      status: string;
      data: typeof result.analytics;
      message?: string;
    } = {
      status: "success",
      data: result.analytics,
    };
    if (result.includeMessage) {
      response.message = "Analytics retrieved successfully";
    }
    return res.status(200).json(response);
  } catch (error: unknown) {
    if (error instanceof appError) return next(error);
    logger.error(error, "Error getting analytics");
    return next(new appError("something went wrong", 500));
  }
};
