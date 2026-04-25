import type { Request, Response } from 'express';
import { asyncHandler } from '../lib/asyncHandler.js';
import { parseBody } from '../lib/parseBody.js';
import { param } from '../lib/params.js';
import { createReservationSchema } from '../schemas/reservation.schema.js';
import * as Reservations from '../services/reservations.service.js';

export const list = asyncHandler(async (req: Request, res: Response) => {
  res.json(await Reservations.list(req.user!.userId, req.user!.role));
});

export const create = asyncHandler(async (req: Request, res: Response) => {
  const input = parseBody(createReservationSchema, req.body);
  const reservation = await Reservations.create(req.user!.userId, input.wishItemId);
  res.status(201).json(reservation);
});

export const fulfill = asyncHandler(async (req: Request, res: Response) => {
  const r = await Reservations.fulfill(
    param(req.params.id, 'id'),
    req.user!.userId,
    req.user!.role,
  );
  res.json(r);
});

export const cancel = asyncHandler(async (req: Request, res: Response) => {
  const r = await Reservations.cancel(
    param(req.params.id, 'id'),
    req.user!.userId,
    req.user!.role,
  );
  res.json(r);
});
