import type { Request, Response, NextFunction } from 'express';
import { HttpError } from '../lib/httpError.js';
import type { Role } from '../generated/prisma/client.js';

export function authorize(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) return next(new HttpError(401, 'Unauthenticated'));
    if (!roles.includes(req.user.role)) {
      return next(new HttpError(403, 'Forbidden'));
    }
    next();
  };
}
