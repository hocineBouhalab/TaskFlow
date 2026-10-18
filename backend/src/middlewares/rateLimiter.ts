import rateLimit from "express-rate-limit";
import { RedisStore } from "rate-limit-redis";
import { redis } from "../lib/redis";

const isDev = process.env.NODE_ENV !== "production";

export const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isDev ? 10000 : 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: " Too many requests, please try again later",
  store: new RedisStore({
    // @ts-ignore
    sendCommand: (...args: any[]) => redis.call(...args),
  }),
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isDev ? 1000 : 50,
  standardHeaders: true,
  legacyHeaders: false,
  message: " Too many login attempts, please try again later",
  store: new RedisStore({
    // @ts-ignore
    sendCommand: (...args: any[]) => redis.call(...args),
  }),
  validate: { singleCount: false },
});
