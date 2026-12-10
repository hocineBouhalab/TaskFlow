import "dotenv/config";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import globalErrorHandler from "./utils/globalError";
import authenticationRouter from "./modules/auth/authentication.router";
import workspaceRouter from "./modules/workspaces/workspace.router";
import projectRouter from "./modules/projects/project.router";
import taskRouter from "./modules/tasks/task.router";
import commentRouter from "./modules/comments/comments.router";
import analyticsRouter from "./modules/analytics/analytics.router";
import { setupSocket, getAllowedOrigins, getIO } from "./lib/socket";
import { createServer } from "http";
import { globalLimiter, authLimiter } from "./middlewares/rateLimiter";
import healthRouter from "./middlewares/health";
import requestLogger from "./middlewares/requestLogger";
import { prisma } from "./lib/prisma";
import { redis } from "./lib/redis";
import logger from "./lib/logger";

const app = express();
app.set("trust proxy", 1);
const httpServer = createServer(app);
setupSocket(httpServer);

const allowedOrigins = getAllowedOrigins();

app.use(helmet());
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    },
    credentials: true,
  }),
);
if (process.env.NODE_ENV !== "test") {
  app.use(requestLogger);
}
app.use(globalLimiter);
app.use(express.json());
app.use(cookieParser());
app.use("/", healthRouter);
app.use("/api/v1/comments", commentRouter);
app.use("/api/v1/auth", authLimiter, authenticationRouter);
app.use("/api/v1/workspaces", workspaceRouter);
app.use("/api/v1/workspaces", analyticsRouter);
app.use("/api/v1/projects", projectRouter);
app.use("/api/v1/tasks", taskRouter);

app.use(globalErrorHandler);
const PORT = process.env.PORT || 5002;
if (process.env.NODE_ENV !== "test") {
  httpServer.listen(PORT, () => {
    logger.info({ port: PORT }, "Server is running");
  });

  let isShuttingDown = false;
  const gracefulShutdown = async (signal: string) => {
    if (isShuttingDown) return;
    isShuttingDown = true;
    logger.info({ signal }, "Graceful shutdown started");

    const forceExitTimer = setTimeout(() => {
      logger.error({ signal }, "Graceful shutdown timed out");
      process.exit(1);
    }, 10_000);

    try {
      try {
        await getIO().close();
      } catch (error) {
        logger.error({ err: error, signal }, "Socket.IO shutdown failed");
        process.exitCode = 1;
      }

      const results = await Promise.allSettled([
        redis.quit(),
        prisma.$disconnect(),
      ]);
      const failures = results.filter(
        (result): result is PromiseRejectedResult =>
          result.status === "rejected",
      );
      if (failures.length > 0) {
        logger.error({ signal, failures }, "Graceful shutdown had errors");
        process.exitCode = 1;
      }
    } finally {
      clearTimeout(forceExitTimer);
    }
  };

  process.on("SIGTERM", () => void gracefulShutdown("SIGTERM"));
  process.on("SIGINT", () => void gracefulShutdown("SIGINT"));
}

export { app, httpServer };
