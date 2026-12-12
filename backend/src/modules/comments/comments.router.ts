import { Router } from "express";
import {
  createComment,
  getTaskComments,
  deleteComment,
} from "./comment.controller";
import protect from "../../middlewares/auth";
import asyncHandler from "../../utils/assyncWrapper";
import { validate } from "../../middlewares/validate";
import { createCommentSchema } from "./comment.schema";

const router = Router();

router.post(
  "/create",
  protect,
  validate(createCommentSchema),
  asyncHandler(createComment),
);
router.get("/task/:taskId", protect, asyncHandler(getTaskComments));
router.delete("/:commentId", protect, asyncHandler(deleteComment));

export default router;
