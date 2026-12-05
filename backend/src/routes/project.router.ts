import { Router } from "express";
import asyncHandler from "../utils/assyncWrapper";
import {
  createProject,
  getWorkspaceProjects,
  getProjectById,
  deleteProject,
  getMyProjects,
} from "../controllers/project.controller";
import protect from "../middlewares/auth";
import { createProjectSchema } from "../schemas/project.schema";
import { validate } from "../middlewares/validate";

const router = Router();

router.get("/me", protect, asyncHandler(getMyProjects));
router.get("/get/:projectId", protect, asyncHandler(getProjectById));
router.post(
  "/create",
  validate(createProjectSchema),
  protect,
  asyncHandler(createProject),
);
router.get("/all/:workspaceId", protect, asyncHandler(getWorkspaceProjects));
router.delete("/delete/:projectId", protect, asyncHandler(deleteProject));

export default router;
