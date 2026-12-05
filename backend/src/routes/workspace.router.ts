import { Router } from "express";
import {
  addMemberToWorkspace,
  createWorkspace,
  getMyWorkspace,
  getWorkspaceMembers,
  updateWorkspaceMemberRole,
  removeWorkspaceMember,
} from "../controllers/workspace.controller";
import { getWorkspaceAnalytics } from "../controllers/analytics.controller";
import protect from "../middlewares/auth";
import asyncHandler from "../utils/assyncWrapper";
import {
  createWorkspaceSchema,
  addMemberSchema,
  updateMemberRoleSchema,
} from "../schemas/workspace";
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
  validate(addMemberSchema),
  protect,
  asyncHandler(addMemberToWorkspace),
);
router.get(
  "/:workspaceId/members",
  protect,
  asyncHandler(getWorkspaceMembers),
);
router.patch(
  "/:workspaceId/members/:memberId",
  validate(updateMemberRoleSchema),
  protect,
  asyncHandler(updateWorkspaceMemberRole),
);
router.delete(
  "/:workspaceId/members/:memberId",
  protect,
  asyncHandler(removeWorkspaceMember),
);
router.get(
  "/:workspaceId/analytics",
  protect,
  asyncHandler(getWorkspaceAnalytics),
);

export default router;
