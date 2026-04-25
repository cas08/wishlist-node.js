import type { Request, Response } from 'express';
import { asyncHandler } from '../lib/asyncHandler.js';
import { parseBody } from '../lib/parseBody.js';
import { enrichInputSchema } from '../schemas/enrich.schema.js';
import * as Enrich from '../services/enrich.service.js';

export const enrich = asyncHandler(async (req: Request, res: Response) => {
  const { url } = parseBody(enrichInputSchema, req.body);
  const suggestion = await Enrich.enrichFromUrl(url);
  res.json(suggestion);
});
