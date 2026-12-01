import "dotenv/config";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import globalErrorHandler from "./utils/globalError";
import authenticationRouter from "./routes/authentication.router";
import workspaceRouter from "./routes/workspace.router";
import projectRouter from "./routes/project.router";
import taskRouter from "./routes/task.router";
import commentRouter from "./routes/comments.router";
import { setupSocket } from "./lib/socket";
import { createServer } from "http";
import { globalLimiter, authLimiter } from "./middlewares/rateLimiter";
import healthRouter from "./middlewares/health";
import requestLogger from "./middlewares/requestLogger";

if (process.env.NODE_ENV !== "test") {
  // Start background queue worker outside automated test runs
  void import("./workers/test.worker");
}

const app = express();
const httpServer = createServer(app);
setupSocket(httpServer);

app.use(helmet());
app.use(
  cors({
    origin: process.env.CLIENT_URL,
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
app.use("/api/v1/projects", projectRouter);
app.use("/api/v1/tasks", taskRouter);

app.use(globalErrorHandler);
const PORT = process.env.PORT || 5000;
if (process.env.NODE_ENV !== "test") {
  httpServer.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
}

export { app, httpServer };
