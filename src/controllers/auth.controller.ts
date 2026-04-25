import type { Request, Response } from 'express';
import { asyncHandler } from '../lib/asyncHandler.js';
import { parseBody } from '../lib/parseBody.js';
import {
  loginSchema,
  registerSchema,
  requestResetSchema,
  resetPasswordSchema,
} from '../schemas/auth.schema.js';
import * as Auth from '../services/auth.service.js';

export const register = asyncHandler(async (req: Request, res: Response) => {
  const input = parseBody(registerSchema, req.body);
  const data = await Auth.register(input);
  res.status(201).json(data);
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const input = parseBody(loginSchema, req.body);
  const data = await Auth.login(input);
  res.json(data);
});

export const requestPasswordReset = asyncHandler(async (req: Request, res: Response) => {
  const input = parseBody(requestResetSchema, req.body);
  const data = await Auth.requestPasswordReset(input);
  res.json(data);
});

export const resetPassword = asyncHandler(async (req: Request, res: Response) => {
  const input = parseBody(resetPasswordSchema, req.body);
  const data = await Auth.resetPassword(input);
  res.json(data);
});
