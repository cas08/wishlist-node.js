import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { randomUUID } from 'node:crypto';
import { prisma } from '../db/index.js';
import { env } from '../config/env.js';
import { HttpError } from '../lib/httpError.js';
import * as Cloudinary from './cloudinary.service.js';
import type { Role } from '../generated/prisma/client.js';
import type {
  CreateWishlistInput,
  UpdateWishlistInput,
} from '../schemas/wishlist.schema.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const COVERS_DIR = path.resolve(__dirname, '..', 'uploads', 'covers');

function localUrlFor(filename: string) {
  return `${env.APP_URL}/uploads/covers/${filename}`;
}

function localPathFromUrl(url: string): string | null {
  const marker = '/uploads/covers/';
  const idx = url.indexOf(marker);
  if (idx === -1) return null;
  const filename = url.slice(idx + marker.length);
  if (!filename) return null;
  return path.join(COVERS_DIR, filename);
}

async function removeLocalFile(absPath: string) {
  try {
    await fs.unlink(absPath);
  } catch {

  }
}

export async function listForUser(userId: string) {
  return prisma.wishlist.findMany({
    where: {
      OR: [{ ownerId: userId }, { visibility: 'PUBLIC' }],
    },
    orderBy: { createdAt: 'desc' },
    include: { owner: { select: { id: true, name: true, email: true, avatarUrl: true } } },
  });
}

export async function getById(id: string, userId: string, role: Role) {
  const wishlist = await prisma.wishlist.findUnique({
    where: { id },
    include: {
      owner: { select: { id: true, name: true, email: true, avatarUrl: true } },
      items: true,
    },
  });
  if (!wishlist) throw new HttpError(404, 'Wishlist not found');
  if (
    wishlist.visibility === 'PRIVATE' &&
    wishlist.ownerId !== userId &&
    role !== 'ADMIN'
  ) {
    throw new HttpError(403, 'Forbidden');
  }
  return wishlist;
}

export async function create(userId: string, input: CreateWishlistInput) {
  return prisma.wishlist.create({
    data: {
      ownerId: userId,
      title: input.title,
      description: input.description,
      visibility: input.visibility ?? 'PRIVATE',
    },
  });
}

async function assertOwnerOrAdmin(id: string, userId: string, role: Role) {
  const wishlist = await prisma.wishlist.findUnique({ where: { id } });
  if (!wishlist) throw new HttpError(404, 'Wishlist not found');
  if (wishlist.ownerId !== userId && role !== 'ADMIN') {
    throw new HttpError(403, 'Forbidden');
  }
  return wishlist;
}

export async function update(
  id: string,
  userId: string,
  role: Role,
  input: UpdateWishlistInput,
) {
  await assertOwnerOrAdmin(id, userId, role);
  return prisma.wishlist.update({ where: { id }, data: input });
}

export async function remove(id: string, userId: string, role: Role) {
  const wishlist = await assertOwnerOrAdmin(id, userId, role);
  if (wishlist.coverPublicId) {
    await Cloudinary.destroyPublicId(wishlist.coverPublicId);
  } else if (wishlist.coverUrl) {
    const prev = localPathFromUrl(wishlist.coverUrl);
    if (prev) await removeLocalFile(prev);
  }
  await prisma.wishlist.delete({ where: { id } });
  return { message: 'Wishlist deleted' };
}

export async function uploadCover(
  id: string,
  userId: string,
  role: Role,
  file: Express.Multer.File,
) {
  const wishlist = await assertOwnerOrAdmin(id, userId, role);

  const buffer = await sharp(file.buffer)
    .rotate()
    .resize(512, 512, { fit: 'cover', position: 'attention' })
    .jpeg({ quality: 85 })
    .toBuffer();

  let coverUrl: string;
  let coverPublicId: string | null = null;

  if (env.STORAGE_DRIVER === 'cloudinary') {
    const result = await Cloudinary.uploadBuffer(buffer, 'wishlist/covers');
    coverUrl = result.url;
    coverPublicId = result.publicId;
  } else {
    await fs.mkdir(COVERS_DIR, { recursive: true });
    const filename = `${randomUUID()}.jpg`;
    await fs.writeFile(path.join(COVERS_DIR, filename), buffer);
    coverUrl = localUrlFor(filename);
  }

  if (wishlist.coverPublicId) {
    await Cloudinary.destroyPublicId(wishlist.coverPublicId);
  } else if (wishlist.coverUrl) {
    const prev = localPathFromUrl(wishlist.coverUrl);
    if (prev) await removeLocalFile(prev);
  }

  return prisma.wishlist.update({
    where: { id },
    data: { coverUrl, coverPublicId },
  });
}

export async function deleteCover(id: string, userId: string, role: Role) {
  const wishlist = await assertOwnerOrAdmin(id, userId, role);
  if (wishlist.coverPublicId) {
    await Cloudinary.destroyPublicId(wishlist.coverPublicId);
  } else if (wishlist.coverUrl) {
    const prev = localPathFromUrl(wishlist.coverUrl);
    if (prev) await removeLocalFile(prev);
  }
  return prisma.wishlist.update({
    where: { id },
    data: { coverUrl: null, coverPublicId: null },
  });
}
