import { User } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { redis } from "../../lib/redis";
import appError from "../../utils/appError";
import {
  comparePasswords,
  generateTokens,
  hashPassword,
  verifyRefreshToken,
} from "../../utils/auth";

export const ACCESS_TOKEN_TTL_SECONDS = 15 * 60;
export const REFRESH_TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60;

type AuthUser = Pick<User, "id" | "email" | "name" | "role">;

function toAuthUser(user: User): AuthUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
  };
}

function createSession(user: AuthUser) {
  return {
    user,
    ...generateTokens(user.id, user.role, user.email),
  };
}

export async function registerUser(input: {
  email: string;
  name: string;
  password: string;
}) {
  const existingUser = await prisma.user.findUnique({
    where: { email: input.email },
  });
  if (existingUser) throw new appError("User already exists", 400);

  const password = await hashPassword(input.password);
  const user = await prisma.user.create({
    data: { email: input.email, name: input.name, password },
  });

  return createSession(toAuthUser(user));
}

export async function loginUser(email: string, password: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) throw new appError("User not found", 404);

  const passwordIsValid = await comparePasswords(password, user.password);
  if (!passwordIsValid) throw new appError("Invalid password", 401);

  return createSession(toAuthUser(user));
}

export async function revokeSessionTokens(
  accessToken?: string,
  refreshToken?: string,
) {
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
}

export async function refreshUserSession(refreshToken: string) {
  let decoded: { userId: string; exp: number };
  try {
    const verified = verifyRefreshToken(refreshToken);
    if (
      typeof verified === "string" ||
      typeof verified.userId !== "string" ||
      typeof verified.exp !== "number"
    ) {
      throw new appError("Invalid or expired refresh token", 401);
    }
    decoded = { userId: verified.userId, exp: verified.exp };
  } catch (error: unknown) {
    if (error instanceof appError) throw error;
    throw new appError("Invalid or expired refresh token", 401);
  }

  const user = await prisma.user.findUnique({ where: { id: decoded.userId } });
  if (!user) throw new appError("Invalid or expired refresh token", 401);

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
  if (!tokenClaimed) throw new appError("Your session has expired", 401);

  return createSession(toAuthUser(user));
}

export async function updateUserProfile(userId: string, name: string) {
  return prisma.user.update({
    where: { id: userId },
    data: { name },
    select: { id: true, email: true, name: true, role: true },
  });
}

export async function changeUserPassword(
  userId: string,
  currentPassword: string,
  newPassword: string,
) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new appError("User not found", 404);

  const passwordIsValid = await comparePasswords(
    currentPassword,
    user.password,
  );
  if (!passwordIsValid) {
    throw new appError("Current password is incorrect", 401);
  }

  const password = await hashPassword(newPassword);
  const updatedUser = await prisma.user.update({
    where: { id: userId },
    data: { password },
  });

  return createSession(toAuthUser(updatedUser));
}
