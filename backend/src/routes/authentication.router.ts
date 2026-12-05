import { Router } from "express";
import {
  login,
  logout,
  refreshToken,
  register,
  getMe,
  updateProfile,
  changePassword,
} from "../controllers/authentication.controller";
import protect from "../middlewares/auth";
import asyncHandler from "../utils/assyncWrapper";
import { validate } from "../middlewares/validate";
import {
  signupSchema,
  loginSchema,
  updateProfileSchema,
  changePasswordSchema,
} from "../schemas/auth.schema";

const router = Router();

router.post("/register", validate(signupSchema), asyncHandler(register));
router.post("/login", validate(loginSchema), asyncHandler(login));
router.get("/me", protect, asyncHandler(getMe));
router.patch(
  "/me",
  protect,
  validate(updateProfileSchema),
  asyncHandler(updateProfile),
);
router.patch(
  "/password",
  protect,
  validate(changePasswordSchema),
  asyncHandler(changePassword),
);
router.post("/logout", asyncHandler(logout));
router.post("/refresh", asyncHandler(refreshToken));

export default router;
