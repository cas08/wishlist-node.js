import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { randomUUID } from 'node:crypto';
import { prisma } from '../db/index.js';
import { env } from '../config/env.js';
import { HttpError } from '../lib/httpError.js';
import * as Cloudinary from './cloudinary.service.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const AVATARS_DIR = path.resolve(__dirname, '..', 'uploads', 'avatars');

function sanitizeUser<T extends { passwordHash?: string | null; resetTokenHash?: string | null }>(
  user: T,
) {
  const clone: Record<string, unknown> = { ...user };
  delete clone.passwordHash;
  delete clone.resetTokenHash;
  delete clone.resetTokenExpires;
  return clone;
}

export async function getMe(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new HttpError(404, 'User not found');
  return sanitizeUser(user);
}

export async function listUsers() {
  const users = await prisma.user.findMany({ orderBy: { createdAt: 'desc' } });
  return users.map(sanitizeUser);
}

export async function getUser(id: string) {
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) throw new HttpError(404, 'User not found');
  return sanitizeUser(user);
}

async function processImage(buffer: Buffer) {
  return sharp(buffer)
    .rotate()
    .resize(512, 512, { fit: 'cover', position: 'attention' })
    .jpeg({ quality: 85 })
    .toBuffer();
}

async function removeLocalFile(absPath: string) {
  try {
    await fs.unlink(absPath);
  } catch {
    /* ignore */
  }
}

function localUrlFor(kind: 'avatars' | 'covers', filename: string) {
  return `${env.APP_URL}/uploads/${kind}/${filename}`;
}

function localPathFromUrl(kind: 'avatars' | 'covers', url: string): string | null {
  const marker = `/uploads/${kind}/`;
  const idx = url.indexOf(marker);
  if (idx === -1) return null;
  const filename = url.slice(idx + marker.length);
  if (!filename) return null;
  return path.join(
    AVATARS_DIR.replace(/avatars$/, kind),
    filename,
  );
}

export async function uploadAvatar(userId: string, file: Express.Multer.File) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new HttpError(404, 'User not found');

  const buffer = await processImage(file.buffer);

  let avatarUrl: string;
  let avatarPublicId: string | null = null;

  if (env.STORAGE_DRIVER === 'cloudinary') {
    const result = await Cloudinary.uploadBuffer(buffer, 'wishlist/avatars');
    avatarUrl = result.url;
    avatarPublicId = result.publicId;
  } else {
    await fs.mkdir(AVATARS_DIR, { recursive: true });
    const filename = `${randomUUID()}.jpg`;
    await fs.writeFile(path.join(AVATARS_DIR, filename), buffer);
    avatarUrl = localUrlFor('avatars', filename);
  }

  if (user.avatarPublicId) {
    await Cloudinary.destroyPublicId(user.avatarPublicId);
  } else if (user.avatarUrl) {
    const prev = localPathFromUrl('avatars', user.avatarUrl);
    if (prev) await removeLocalFile(prev);
  }

  const updated = await prisma.user.update({
    where: { id: userId },
    data: { avatarUrl, avatarPublicId },
  });
  return sanitizeUser(updated);
}

export async function deleteAvatar(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new HttpError(404, 'User not found');
  if (user.avatarPublicId) {
    await Cloudinary.destroyPublicId(user.avatarPublicId);
  } else if (user.avatarUrl) {
    const prev = localPathFromUrl('avatars', user.avatarUrl);
    if (prev) await removeLocalFile(prev);
  }
  const updated = await prisma.user.update({
    where: { id: userId },
    data: { avatarUrl: null, avatarPublicId: null },
  });
  return sanitizeUser(updated);
}
