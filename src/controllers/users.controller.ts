import type { Request, Response } from 'express';
import { asyncHandler } from '../lib/asyncHandler.js';
import { HttpError } from '../lib/httpError.js';
import { param } from '../lib/params.js';
import * as Users from '../services/users.service.js';

export const getMe = asyncHandler(async (req: Request, res: Response) => {
  const user = await Users.getMe(req.user!.userId);
  res.json(user);
});

export const listUsers = asyncHandler(async (_req: Request, res: Response) => {
  res.json(await Users.listUsers());
});

export const getUser = asyncHandler(async (req: Request, res: Response) => {
  res.json(await Users.getUser(param(req.params.id, 'id')));
});

export const uploadAvatar = asyncHandler(async (req: Request, res: Response) => {
  if (!req.file) throw new HttpError(400, 'No file uploaded (field "avatar")');
  const user = await Users.uploadAvatar(req.user!.userId, req.file);
  res.json(user);
});

export const deleteAvatar = asyncHandler(async (req: Request, res: Response) => {
  const user = await Users.deleteAvatar(req.user!.userId);
  res.json(user);
});
