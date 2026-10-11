import rateLimit from "express-rate-limit";
import { RedisStore } from "rate-limit-redis";
import { redis } from "../lib/redis";

export const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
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
  max: 50,
  standardHeaders: true,
  legacyHeaders: false,
  message: " Too many login attempts, please try again later",
  store: new RedisStore({
    // @ts-ignore
    sendCommand: (...args: any[]) => redis.call(...args),
  }),
  validate: { singleCount: false },
});
