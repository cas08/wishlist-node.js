import { prisma } from '../db/index.js';
import { HttpError } from '../lib/httpError.js';
import type { Role } from '../generated/prisma/client.js';

export async function list(userId: string, role: Role) {
  if (role === 'ADMIN') {
    return prisma.reservation.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        wishItem: true,
        reservedBy: { select: { id: true, name: true, email: true } },
      },
    });
  }
  return prisma.reservation.findMany({
    where: { reservedById: userId },
    orderBy: { createdAt: 'desc' },
    include: { wishItem: true },
  });
}

export async function create(userId: string, wishItemId: string) {
  return prisma.$transaction(async (tx) => {
    const item = await tx.wishItem.findUnique({
      where: { id: wishItemId },
      include: { wishlist: true },
    });
    if (!item) throw new HttpError(404, 'Item not found');
    if (item.wishlist.ownerId === userId) {
      throw new HttpError(422, 'You cannot reserve an item from your own wishlist');
    }
    if (item.status !== 'AVAILABLE') {
      throw new HttpError(409, 'Item is not available for reservation');
    }
    const existing = await tx.reservation.findFirst({
      where: { wishItemId, reservedById: userId, status: 'ACTIVE' },
    });
    if (existing) {
      throw new HttpError(409, 'You already have an active reservation for this item');
    }
    const reservation = await tx.reservation.create({
      data: { wishItemId, reservedById: userId, status: 'ACTIVE' },
    });
    await tx.wishItem.update({
      where: { id: wishItemId },
      data: { status: 'RESERVED' },
    });
    return reservation;
  });
}

async function loadForActor(reservationId: string, userId: string, role: Role) {
  const reservation = await prisma.reservation.findUnique({
    where: { id: reservationId },
  });
  if (!reservation) throw new HttpError(404, 'Reservation not found');
  if (reservation.reservedById !== userId && role !== 'ADMIN') {
    throw new HttpError(403, 'Forbidden');
  }
  return reservation;
}

export async function fulfill(reservationId: string, userId: string, role: Role) {
  const current = await loadForActor(reservationId, userId, role);
  if (current.status !== 'ACTIVE') {
    throw new HttpError(409, `Reservation is ${current.status.toLowerCase()}`);
  }
  return prisma.$transaction(async (tx) => {
    const updated = await tx.reservation.update({
      where: { id: reservationId },
      data: { status: 'FULFILLED', fulfilledAt: new Date() },
    });
    await tx.wishItem.update({
      where: { id: updated.wishItemId },
      data: { status: 'FULFILLED' },
    });
    return updated;
  });
}

export async function cancel(reservationId: string, userId: string, role: Role) {
  const current = await loadForActor(reservationId, userId, role);
  if (current.status !== 'ACTIVE') {
    throw new HttpError(409, `Reservation is ${current.status.toLowerCase()}`);
  }
  return prisma.$transaction(async (tx) => {
    const updated = await tx.reservation.update({
      where: { id: reservationId },
      data: { status: 'CANCELLED' },
    });
    await tx.wishItem.update({
      where: { id: updated.wishItemId },
      data: { status: 'AVAILABLE' },
    });
    return updated;
  });
}
