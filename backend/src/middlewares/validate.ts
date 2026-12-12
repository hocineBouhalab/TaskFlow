import { NextFunction, Request, Response } from "express";
import { ZodError, ZodSchema } from "zod";
import logger from "../lib/logger";
import appError from "../utils/appError";

export const validate = (schema: ZodSchema) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      await schema.parseAsync({
        body: req.body,
        params: req.params,
        query: req.query,
      });
      next();
    } catch (error: ZodError | any) {
      const zodError = error as ZodError;
      const errors = zodError.issues.map((issue) => ({
        message: issue.message,
        field: issue.path.join("."),
      }));
      logger.error({ err: errors });
      const message = zodError.issues[0]?.message || "Validation error";
      next(new appError(message, 400));
    }
  };
};
