import type { Request, Response } from 'express';
import { asyncHandler } from '../lib/asyncHandler.js';
import { parseBody } from '../lib/parseBody.js';
import { param } from '../lib/params.js';
import { HttpError } from '../lib/httpError.js';
import {
  createWishlistSchema,
  updateWishlistSchema,
} from '../schemas/wishlist.schema.js';
import * as Wishlists from '../services/wishlists.service.js';

export const list = asyncHandler(async (req: Request, res: Response) => {
  res.json(await Wishlists.listForUser(req.user!.userId));
});

export const getById = asyncHandler(async (req: Request, res: Response) => {
  res.json(
    await Wishlists.getById(
      param(req.params.id, 'id'),
      req.user!.userId,
      req.user!.role,
    ),
  );
});

export const create = asyncHandler(async (req: Request, res: Response) => {
  const input = parseBody(createWishlistSchema, req.body);
  const wishlist = await Wishlists.create(req.user!.userId, input);
  res.status(201).json(wishlist);
});

export const update = asyncHandler(async (req: Request, res: Response) => {
  const input = parseBody(updateWishlistSchema, req.body);
  const wishlist = await Wishlists.update(
    param(req.params.id, 'id'),
    req.user!.userId,
    req.user!.role,
    input,
  );
  res.json(wishlist);
});

export const remove = asyncHandler(async (req: Request, res: Response) => {
  const result = await Wishlists.remove(
    param(req.params.id, 'id'),
    req.user!.userId,
    req.user!.role,
  );
  res.json(result);
});

export const uploadCover = asyncHandler(async (req: Request, res: Response) => {
  if (!req.file) throw new HttpError(400, 'No file uploaded (field "cover")');
  const wishlist = await Wishlists.uploadCover(
    param(req.params.id, 'id'),
    req.user!.userId,
    req.user!.role,
    req.file,
  );
  res.json(wishlist);
});

export const deleteCover = asyncHandler(async (req: Request, res: Response) => {
  const wishlist = await Wishlists.deleteCover(
    param(req.params.id, 'id'),
    req.user!.userId,
    req.user!.role,
  );
  res.json(wishlist);
});
