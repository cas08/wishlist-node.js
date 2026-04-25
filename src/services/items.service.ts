import { prisma } from '../db/index.js';
import { HttpError } from '../lib/httpError.js';
import type { Role } from '../generated/prisma/client.js';
import type { CreateItemInput, UpdateItemInput } from '../schemas/item.schema.js';

export async function listForWishlist(
  wishlistId: string,
  userId: string,
  role: Role,
) {
  const wishlist = await prisma.wishlist.findUnique({ where: { id: wishlistId } });
  if (!wishlist) throw new HttpError(404, 'Wishlist not found');
  if (
    wishlist.visibility === 'PRIVATE' &&
    wishlist.ownerId !== userId &&
    role !== 'ADMIN'
  ) {
    throw new HttpError(403, 'Forbidden');
  }
  return prisma.wishItem.findMany({
    where: { wishlistId },
    orderBy: [{ priority: 'asc' }, { createdAt: 'desc' }],
  });
}

async function assertOwner(wishlistId: string, userId: string, role: Role) {
  const wishlist = await prisma.wishlist.findUnique({ where: { id: wishlistId } });
  if (!wishlist) throw new HttpError(404, 'Wishlist not found');
  if (wishlist.ownerId !== userId && role !== 'ADMIN') {
    throw new HttpError(403, 'Forbidden');
  }
  return wishlist;
}

export async function createItem(
  wishlistId: string,
  userId: string,
  role: Role,
  input: CreateItemInput,
) {
  await assertOwner(wishlistId, userId, role);
  return prisma.wishItem.create({
    data: {
      wishlistId,
      title: input.title,
      description: input.description,
      url: input.url,
      priceCents: input.priceCents,
      currency: input.currency,
      priority: input.priority ?? 3,
    },
  });
}

async function assertItemOwner(itemId: string, userId: string, role: Role) {
  const item = await prisma.wishItem.findUnique({
    where: { id: itemId },
    include: { wishlist: true },
  });
  if (!item) throw new HttpError(404, 'Item not found');
  if (item.wishlist.ownerId !== userId && role !== 'ADMIN') {
    throw new HttpError(403, 'Forbidden');
  }
  return item;
}

export async function updateItem(
  itemId: string,
  userId: string,
  role: Role,
  input: UpdateItemInput,
) {
  await assertItemOwner(itemId, userId, role);
  return prisma.wishItem.update({ where: { id: itemId }, data: input });
}

export async function deleteItem(itemId: string, userId: string, role: Role) {
  await assertItemOwner(itemId, userId, role);
  const activeCount = await prisma.reservation.count({
    where: { wishItemId: itemId, status: 'ACTIVE' },
  });
  if (activeCount > 0) {
    throw new HttpError(409, 'Cannot delete item with active reservations');
  }
  await prisma.wishItem.delete({ where: { id: itemId } });
  return { message: 'Item deleted' };
}
