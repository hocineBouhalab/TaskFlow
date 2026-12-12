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
  protect,
  validate(createTaskSchema),
  asyncHandler(createTask),
);
taskRouter.get("/project/:projectId", protect, asyncHandler(getProjectTasks));
taskRouter.patch(
  "/:taskId",
  protect,
  validate(updateTaskSchema),
  asyncHandler(updateTask),
);
taskRouter.delete("/:taskId", protect, asyncHandler(deleteTask));

export default taskRouter;
