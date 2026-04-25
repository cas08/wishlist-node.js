import type { Request, Response, NextFunction } from 'express';
import { HttpError } from '../lib/httpError.js';

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message });
  }
  if (err instanceof Error) {
    console.error(err);
    return res.status(500).json({ error: err.message || 'Internal Server Error' });
  }
  console.error('Unknown error:', err);
  return res.status(500).json({ error: 'Internal Server Error' });
}
