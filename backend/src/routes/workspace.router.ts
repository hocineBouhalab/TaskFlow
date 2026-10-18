import { Router } from "express";
import {
  addMemberToWorkspace,
  createWorkspace,
  getMyWorkspace,
  getWorkspaceMembers,
} from "../controllers/workspace.controller";
import { getWorkspaceAnalytics } from "../controllers/analytics.controller";
import protect from "../middlewares/auth";
import asyncHandler from "../utils/assyncWrapper";
import { createWorkspaceSchema } from "../schemas/workspace";
import { validate } from "../middlewares/validate";

const router = Router();

router.post(
  "/create",
  validate(createWorkspaceSchema),
  protect,
  asyncHandler(createWorkspace),
);
router.get("/me", protect, asyncHandler(getMyWorkspace));
router.post(
  "/:workspaceId/members",
  protect,
  asyncHandler(addMemberToWorkspace),
);
router.get(
  "/:workspaceId/members",
  protect,
  asyncHandler(getWorkspaceMembers),
);
router.get(
  "/:workspaceId/analytics",
  protect,
  asyncHandler(getWorkspaceAnalytics),
);

export default router;
