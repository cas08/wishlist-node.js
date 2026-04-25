import type { Request, Response } from 'express';
import { asyncHandler } from '../lib/asyncHandler.js';
import { parseBody } from '../lib/parseBody.js';
import { param } from '../lib/params.js';
import { createItemSchema, updateItemSchema } from '../schemas/item.schema.js';
import * as Items from '../services/items.service.js';

export const list = asyncHandler(async (req: Request, res: Response) => {
  res.json(
    await Items.listForWishlist(
      param(req.params.id, 'id'),
      req.user!.userId,
      req.user!.role,
    ),
  );
});

export const create = asyncHandler(async (req: Request, res: Response) => {
  const input = parseBody(createItemSchema, req.body);
  const item = await Items.createItem(
    param(req.params.id, 'id'),
    req.user!.userId,
    req.user!.role,
    input,
  );
  res.status(201).json(item);
});

export const update = asyncHandler(async (req: Request, res: Response) => {
  const input = parseBody(updateItemSchema, req.body);
  const item = await Items.updateItem(
    param(req.params.itemId, 'itemId'),
    req.user!.userId,
    req.user!.role,
    input,
  );
  res.json(item);
});

export const remove = asyncHandler(async (req: Request, res: Response) => {
  const result = await Items.deleteItem(
    param(req.params.itemId, 'itemId'),
    req.user!.userId,
    req.user!.role,
  );
  res.json(result);
});
