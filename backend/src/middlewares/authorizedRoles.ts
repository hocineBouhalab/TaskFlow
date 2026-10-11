import { Request, Response, NextFunction } from "express";
import appError from "../utils/appError";

export const authorizeRoles = (...roles: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!roles.includes(req.user.role)) {
      return next(
        new appError("You do not have permission to perform this action", 403),
      );
    }
    next();
  };
};
