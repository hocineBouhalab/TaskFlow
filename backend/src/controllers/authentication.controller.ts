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
import { addTestJob } from "../queues/test.queue";

const register = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, name, password } = req.body;

    const user = await prisma.user.findUnique({ where: { email } });
    if (user) {
      return next(new appError("User already exists", 400));
    }

    await addTestJob("test1", { name, email });

    const hashedPassword = await hashPassword(password);
    const newUser = await prisma.user.create({
      data: { email, name, password: hashedPassword },
    });
    const { accessToken, refreshToken } = generateTokens(
      newUser.id,
      newUser.role,
      newUser.email,
    );
    res.cookie("accessToken", accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 15 * 60 * 1000,
    });
    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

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

    await addTestJob("test2", { name: user.name, email: user.email });

    const isPasswordValid = await comparePasswords(password, user.password);
    if (!isPasswordValid) {
      return next(new appError("Invalid password", 401));
    }
    const { accessToken, refreshToken } = generateTokens(
      user.id,
      user.role,
      user.email,
    );
    res.cookie("accessToken", accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 15 * 60 * 1000,
    });
    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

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
  const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict" as const,
  };

  try {
    const accessToken = req.cookies.accessToken;
    const refreshToken = req.cookies.refreshToken;

    if (accessToken) {
      await redis
        .set(`blacklisted:${accessToken}`, "true", "EX", 60 * 15)
        .catch(() => {});
    }

    if (refreshToken) {
      await redis
        .set(`blacklisted:${refreshToken}`, "true", "EX", 60 * 60 * 24 * 7)
        .catch(() => {});
    }

    res.clearCookie("accessToken", cookieOptions);
    res.clearCookie("refreshToken", cookieOptions);

    res.status(200).json({
      status: "success",
      message: "User logged out successfully",
    });
  } catch (error: Error | any) {
    res.clearCookie("accessToken", cookieOptions);
    res.clearCookie("refreshToken", cookieOptions);

    logger.error(error, "Error logging out user");
    res.status(200).json({
      status: "success",
      message: "User logged out successfully",
    });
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

    const blacklistedToken = await redis.exists(`blacklisted:${refreshToken}`);
    if (blacklistedToken) {
      return next(new appError("Your session has expired", 401));
    }

    const decoded = verifyRefreshToken(refreshToken);
    const user = await prisma.user.findUnique({
      where: { id: (decoded as any).userId },
    });
    if (!user) {
      return next(new appError("User not found", 404));
    }
    const { accessToken, refreshToken: newRefreshToken } = generateTokens(
      user.id,
      user.role,
      user.email,
    );
    res.cookie("accessToken", accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 15 * 60 * 1000,
    });
    res.cookie("refreshToken", newRefreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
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

export { register, login, getMe, logout, refreshToken };
