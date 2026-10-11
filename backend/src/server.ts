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
import "./workers/test.worker";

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
app.use(globalLimiter);
app.use(express.json());
app.use(cookieParser());
app.use("/api/v1/comments", commentRouter);
app.use("/api/v1/auth", authLimiter, authenticationRouter);
app.use("/api/v1/workspaces", workspaceRouter);
app.use("/api/v1/projects", projectRouter);
app.use("/api/v1/tasks", taskRouter);

app.use(globalErrorHandler);
const PORT = process.env.PORT;
httpServer.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
