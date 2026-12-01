import { verifyAccessToken } from "../utils/auth";
import { Request, Response, NextFunction } from "express";
import appError from "../utils/appError";
import { prisma } from "../lib/prisma";
import logger from "../lib/logger";
import { redis } from "../lib/redis";

const protect = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;
    const bearerToken =
      authHeader && authHeader.startsWith("Bearer ")
        ? authHeader.slice(7)
        : undefined;
    const token = req.cookies?.accessToken || bearerToken;
    if (!token) {
      return next(new appError("Unauthorized", 401));
    }

    const blacklistedToken = await redis.exists(`blacklisted:${token}`);
    if (blacklistedToken) {
      return next(
        new appError("Your session has expired. Please log in again.", 401),
      );
    }

    let decoded;
    try {
      decoded = verifyAccessToken(token);
    } catch (error: Error | any) {
      return next(
        new appError("you are not authorized to access this resource", 401),
      );
    }
    const userId = (decoded as any).userId;
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });
    if (!user) {
      return next(new appError("user not found", 401));
    }
    req.user = user;
    logger.info(
      {
        userId: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
      "User protected route",
    );
    next();
  } catch (error: Error | any) {
    logger.error(error, "Error protecting route");
    next(new appError("something went wrong", 500));
  }
};

export default protect;
