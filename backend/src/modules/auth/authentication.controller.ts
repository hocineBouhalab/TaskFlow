import { Request, Response, NextFunction } from "express";
import appError from "../../utils/appError";
import logger from "../../lib/logger";
import {
  ACCESS_TOKEN_TTL_SECONDS,
  REFRESH_TOKEN_TTL_SECONDS,
  changeUserPassword,
  loginUser,
  refreshUserSession,
  registerUser,
  revokeSessionTokens,
  updateUserProfile,
} from "./auth.service";

const isSecureCookie =
  process.env.COOKIE_SECURE !== undefined
    ? process.env.COOKIE_SECURE === "true"
    : process.env.NODE_ENV === "production";

const cookieSameSiteValues = ["strict", "lax", "none"] as const;
const cookieSameSiteEnv = process.env.COOKIE_SAME_SITE?.toLowerCase();

if (
  cookieSameSiteEnv &&
  !cookieSameSiteValues.includes(
    cookieSameSiteEnv as (typeof cookieSameSiteValues)[number],
  )
) {
  throw new Error("COOKIE_SAME_SITE must be strict, lax, or none");
}

const resolvedSameSite: "strict" | "lax" | "none" =
  (cookieSameSiteEnv as "strict" | "lax" | "none" | undefined) ||
  (isSecureCookie ? "none" : "lax");

if (resolvedSameSite === "none" && !isSecureCookie) {
  throw new Error("COOKIE_SECURE must be true when COOKIE_SAME_SITE is none");
}

const getCookieOptions = (maxAge?: number) => ({
  httpOnly: true,
  secure: isSecureCookie,
  sameSite: resolvedSameSite,
  ...(process.env.COOKIE_DOMAIN ? { domain: process.env.COOKIE_DOMAIN } : {}),
  ...(maxAge !== undefined ? { maxAge } : {}),
});

const setAuthCookies = (
  res: Response,
  accessToken: string,
  refreshToken: string,
) => {
  res.cookie(
    "accessToken",
    accessToken,
    getCookieOptions(ACCESS_TOKEN_TTL_SECONDS * 1000),
  );
  res.cookie(
    "refreshToken",
    refreshToken,
    getCookieOptions(REFRESH_TOKEN_TTL_SECONDS * 1000),
  );
};

const forwardAuthError = (
  error: unknown,
  message: string,
  next: NextFunction,
) => {
  if (error instanceof appError) return next(error);
  logger.error(error, message);
  return next(new appError("something went wrong", 500));
};

const register = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const session = await registerUser(req.body);
    setAuthCookies(res, session.accessToken, session.refreshToken);
    return res.status(201).json({
      status: "success",
      data: { user: session.user },
    });
  } catch (error: unknown) {
    return forwardAuthError(error, "Error registering user", next);
  }
};

const login = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const session = await loginUser(req.body.email, req.body.password);
    setAuthCookies(res, session.accessToken, session.refreshToken);
    return res.status(200).json({
      status: "success",
      data: { user: session.user },
    });
  } catch (error: unknown) {
    return forwardAuthError(error, "Error logging in user", next);
  }
};

const getMe = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = req.user;
    logger.info(
      { userId: user.id, email: user.email, name: user.name, role: user.role },
      "User fetched successfully",
    );
    return res.status(200).json({
      status: "success",
      data: {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
        },
      },
    });
  } catch (error: unknown) {
    logger.error(error, "Error getting user");
    return next(new appError("something went wrong", 500));
  }
};

const logout = async (req: Request, res: Response, next: NextFunction) => {
  const cookieOptions = getCookieOptions();
  const clearAuthCookies = () => {
    res.clearCookie("accessToken", cookieOptions);
    res.clearCookie("refreshToken", cookieOptions);
  };

  try {
    await revokeSessionTokens(
      req.cookies?.accessToken,
      req.cookies?.refreshToken,
    );
    clearAuthCookies();
    return res.status(200).json({
      status: "success",
      message: "User logged out successfully",
    });
  } catch (error: unknown) {
    clearAuthCookies();
    logger.error(error, "Error logging out user");
    return next(
      new appError("Unable to revoke this session. Please try again.", 503),
    );
  }
};

const refreshToken = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const token = req.cookies?.refreshToken;
  if (!token) return next(new appError("Unauthorized", 401));

  try {
    const session = await refreshUserSession(token);
    setAuthCookies(res, session.accessToken, session.refreshToken);
    return res.status(200).json({
      status: "success",
      data: { user: session.user },
    });
  } catch (error: unknown) {
    return forwardAuthError(error, "Error refreshing token", next);
  }
};

const updateProfile = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const userId = req.user?.id;
  if (!userId) return next(new appError("Unauthorized", 401));

  try {
    const user = await updateUserProfile(userId, req.body.name);
    return res.status(200).json({
      status: "success",
      data: { user },
    });
  } catch (error: unknown) {
    return forwardAuthError(error, "Error updating profile", next);
  }
};

const changePassword = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const userId = req.user?.id;
  if (!userId) return next(new appError("Unauthorized", 401));

  try {
    const session = await changeUserPassword(
      userId,
      req.body.currentPassword,
      req.body.newPassword,
    );
    await revokeSessionTokens(
      req.cookies?.accessToken,
      req.cookies?.refreshToken,
    );
    setAuthCookies(res, session.accessToken, session.refreshToken);
    return res.status(200).json({
      status: "success",
      message: "Password updated successfully",
    });
  } catch (error: unknown) {
    return forwardAuthError(error, "Error changing password", next);
  }
};

export {
  register,
  login,
  getMe,
  logout,
  refreshToken,
  updateProfile,
  changePassword,
};
