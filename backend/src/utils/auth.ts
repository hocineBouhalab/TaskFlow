import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { randomUUID } from "crypto";
import { jwtAccessSecret, jwtRefreshSecret } from "../lib/secrets";

export const hashPassword = async (password: string) => {
  return await bcrypt.hash(password, 10);
};

export const comparePasswords = async (password: string, hash: string) => {
  return await bcrypt.compare(password, hash);
};

export const generateTokens = (userId: string, role: string, email: string) => {
  const accessToken = jwt.sign(
    { userId, role, email, jti: randomUUID() },
    jwtAccessSecret,
    {
      expiresIn: "15m",
    },
  );
  const refreshToken = jwt.sign(
    { userId, role, email, jti: randomUUID() },
    jwtRefreshSecret,
    {
      expiresIn: "7d",
    },
  );
  return { accessToken, refreshToken };
};

export const verifyAccessToken = (token: string) => {
  return jwt.verify(token, jwtAccessSecret);
};

export const verifyRefreshToken = (token: string) => {
  return jwt.verify(token, jwtRefreshSecret);
};
