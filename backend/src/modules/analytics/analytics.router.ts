import { Router } from "express";
import { getWorkspaceAnalytics } from "./analytics.controller";
import protect from "../../middlewares/auth";
import asyncHandler from "../../utils/assyncWrapper";

const router = Router();

router.get(
  "/:workspaceId/analytics",
  protect,
  asyncHandler(getWorkspaceAnalytics),
);

export default router;
