import { prisma } from "../lib/prisma";
import {
  hashPassword,
  generateTokens,
  comparePasswords,
  verifyRefreshToken,
} from "../utils/auth";
import { Request, Response, NextFunction } from "express";
import appError from "../utils/appError";
import logger from "../lib/logger";
import { redis } from "../lib/redis";

const ACCESS_TOKEN_TTL_SECONDS = 15 * 60;
const REFRESH_TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60;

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

const register = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, name, password } = req.body;

    const user = await prisma.user.findUnique({ where: { email } });
    if (user) {
      return next(new appError("User already exists", 400));
    }

    const hashedPassword = await hashPassword(password);
    const newUser = await prisma.user.create({
      data: { email, name, password: hashedPassword },
    });
    const { accessToken, refreshToken } = generateTokens(
      newUser.id,
      newUser.role,
      newUser.email,
    );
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

    // logger.info(
    //   {
    //     userId: newUser.id,
    //     email: newUser.email,
    //     name: newUser.name,
    //     role: newUser.role,
    //   },
    //   "User registered successfully",
    // );

    res.status(201).json({
      status: "success",
      data: {
        user: {
          id: newUser.id,
          email: newUser.email,
          name: newUser.name,
          role: newUser.role,
        },
      },
    });
  } catch (error: any) {
    logger.error(error, "Error registering user");
    next(new appError(error.message || "something went wrong", 500));
  }
};

const login = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password } = req.body;

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return next(new appError("User not found", 404));
    }

    const isPasswordValid = await comparePasswords(password, user.password);
    if (!isPasswordValid) {
      return next(new appError("Invalid password", 401));
    }
    const { accessToken, refreshToken } = generateTokens(
      user.id,
      user.role,
      user.email,
    );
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

    // logger.info(
    //   {
    //     userId: user.id,
    //     email: user.email,
    //     name: user.name,
    //     role: user.role,
    //   },
    //   "User logged in successfully",
    // );

    res.status(200).json({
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
  } catch (error: Error | any) {
    logger.error(error, "Error logging in user");
    next(new appError("something went wrong", 500));
  }
};

const getMe = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = req.user;

    logger.info(
      {
        userId: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
      "User fetched successfully",
    );

    res.status(200).json({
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
  } catch (error: Error | any) {
    logger.error(error, "Error getting user");
    next(new appError("something went wrong", 500));
  }
};

const logout = async (req: Request, res: Response, next: NextFunction) => {
  const cookieOptions = getCookieOptions();
  const clearAuthCookies = () => {
    res.clearCookie("accessToken", cookieOptions);
    res.clearCookie("refreshToken", cookieOptions);
  };

  try {
    const accessToken = req.cookies.accessToken;
    const refreshToken = req.cookies.refreshToken;

    if (accessToken) {
      await redis.set(
        `blacklisted:${accessToken}`,
        "true",
        "EX",
        ACCESS_TOKEN_TTL_SECONDS,
      );
    }

    if (refreshToken) {
      await redis.set(
        `blacklisted:${refreshToken}`,
        "true",
        "EX",
        REFRESH_TOKEN_TTL_SECONDS,
      );
    }

    clearAuthCookies();

    res.status(200).json({
      status: "success",
      message: "User logged out successfully",
    });
  } catch (error: Error | any) {
    clearAuthCookies();
    logger.error(error, "Error logging out user");
    next(new appError("Unable to revoke this session. Please try again.", 503));
  }
};

const refreshToken = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const refreshToken = req.cookies.refreshToken;
    if (!refreshToken) {
      return next(new appError("Unauthorized", 401));
    }

    let decoded: { userId: string; exp: number };
    try {
      const verified = verifyRefreshToken(refreshToken);
      if (
        typeof verified === "string" ||
        typeof verified.userId !== "string" ||
        typeof verified.exp !== "number"
      ) {
        return next(new appError("Invalid or expired refresh token", 401));
      }
      decoded = { userId: verified.userId, exp: verified.exp };
    } catch {
      return next(new appError("Invalid or expired refresh token", 401));
    }

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
    });
    if (!user) {
      return next(new appError("Invalid or expired refresh token", 401));
    }

    const remainingTtl = Math.max(
      1,
      decoded.exp - Math.floor(Date.now() / 1000),
    );
    const tokenClaimed = await redis.set(
      `blacklisted:${refreshToken}`,
      "true",
      "EX",
      remainingTtl,
      "NX",
    );
    if (!tokenClaimed) {
      return next(new appError("Your session has expired", 401));
    }

    const { accessToken, refreshToken: newRefreshToken } = generateTokens(
      user.id,
      user.role,
      user.email,
    );
    res.cookie(
      "accessToken",
      accessToken,
      getCookieOptions(ACCESS_TOKEN_TTL_SECONDS * 1000),
    );
    res.cookie(
      "refreshToken",
      newRefreshToken,
      getCookieOptions(REFRESH_TOKEN_TTL_SECONDS * 1000),
    );
    res.status(200).json({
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
  } catch (error: Error | any) {
    logger.error(error, "Error refreshing token");
    next(new appError("something went wrong", 500));
  }
};

const updateProfile = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const userId = req.user?.id;
    const { name } = req.body;

    if (!userId) {
      return next(new appError("Unauthorized", 401));
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { name },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
      },
    });

    res.status(200).json({
      status: "success",
      data: {
        user: updatedUser,
      },
    });
  } catch (error: Error | any) {
    logger.error(error, "Error updating profile");
    next(new appError("something went wrong", 500));
  }
};

const changePassword = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const userId = req.user?.id;
    const { currentPassword, newPassword } = req.body;

    if (!userId) {
      return next(new appError("Unauthorized", 401));
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      return next(new appError("User not found", 404));
    }

    const isValid = await comparePasswords(currentPassword, user.password);
    if (!isValid) {
      return next(new appError("Current password is incorrect", 401));
    }

    const hashedPassword = await hashPassword(newPassword);
    await prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword },
    });

    res.status(200).json({
      status: "success",
      message: "Password updated successfully",
    });
  } catch (error: Error | any) {
    logger.error(error, "Error changing password");
    next(new appError("something went wrong", 500));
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
