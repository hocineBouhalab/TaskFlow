import { Router } from "express";
import {
  createTask,
  getProjectTasks,
  updateTask,
  deleteTask,
  getMyTasks,
} from "./task.controller";
import asyncHandler from "../../utils/assyncWrapper";
import protect from "../../middlewares/auth";
import { validate } from "../../middlewares/validate";
import { createTaskSchema, updateTaskSchema } from "./task.schema";

const taskRouter = Router();

taskRouter.get("/me", protect, asyncHandler(getMyTasks));
taskRouter.post(
  "/create",
  validate(createTaskSchema),
  protect,
  asyncHandler(createTask),
);
taskRouter.get("/project/:projectId", protect, asyncHandler(getProjectTasks));
taskRouter.patch(
  "/:taskId",
  validate(updateTaskSchema),
  protect,
  asyncHandler(updateTask),
);
taskRouter.delete("/:taskId", protect, asyncHandler(deleteTask));

export default taskRouter;
