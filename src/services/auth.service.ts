import bcrypt from 'bcrypt';
import jwt, { type SignOptions } from 'jsonwebtoken';
import crypto from 'node:crypto';
import { Prisma } from '../generated/prisma/client.js';
import { prisma } from '../db/index.js';
import { env } from '../config/env.js';
import { HttpError } from '../lib/httpError.js';
import { escapeHtml } from '../lib/escapeHtml.js';
import { sendMail } from '../utils/sendMail.js';
import type {
  LoginInput,
  RegisterInput,
  RequestResetInput,
  ResetPasswordInput,
} from '../schemas/auth.schema.js';

const SALT_ROUNDS = 10;

function sanitizeUser<T extends { passwordHash?: string | null; resetTokenHash?: string | null }>(
  user: T,
) {
  const clone: Record<string, unknown> = { ...user };
  delete clone.passwordHash;
  delete clone.resetTokenHash;
  delete clone.resetTokenExpires;
  return clone;
}

export function signToken(payload: { userId: string; email: string; role: string }) {
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  } as SignOptions);
}

export async function register(input: RegisterInput) {
  const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);
  try {
    const user = await prisma.user.create({
      data: {
        name: input.name,
        email: input.email,
        passwordHash,
      },
    });
    const token = signToken({ userId: user.id, email: user.email, role: user.role });
    return { token, user: sanitizeUser(user) };
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === 'P2002'
    ) {
      throw new HttpError(409, 'Email already registered');
    }
    throw err;
  }
}

export async function login(input: LoginInput) {
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  if (!user || !user.passwordHash) {
    throw new HttpError(401, 'Invalid credentials');
  }
  const ok = await bcrypt.compare(input.password, user.passwordHash);
  if (!ok) throw new HttpError(401, 'Invalid credentials');
  const token = signToken({ userId: user.id, email: user.email, role: user.role });
  return { token, user: sanitizeUser(user) };
}

function sha256(raw: string) {
  return crypto.createHash('sha256').update(raw).digest('hex');
}

export async function requestPasswordReset(input: RequestResetInput) {
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  if (user) {
    const raw = crypto.randomBytes(32).toString('hex');
    const hash = sha256(raw);
    const expiresAt = new Date(Date.now() + env.PASSWORD_RESET_TOKEN_TTL_MIN * 60_000);
    await prisma.user.update({
      where: { id: user.id },
      data: { resetTokenHash: hash, resetTokenExpires: expiresAt },
    });
    const resetUrl = `${env.FRONTEND_URL}/?reset=${raw}`;
    try {
      await sendMail({
        to: user.email,
        subject: 'Wishlist - password reset',
        text: `Reset your password: ${resetUrl}\nThis link expires in ${env.PASSWORD_RESET_TOKEN_TTL_MIN} minutes.`,
        html: `<p>Hello, ${escapeHtml(user.name)}.</p>
<p>Click the link below to reset your Wishlist password:</p>
<p><a href="${escapeHtml(resetUrl)}">${escapeHtml(resetUrl)}</a></p>
<p>The link expires in ${env.PASSWORD_RESET_TOKEN_TTL_MIN} minutes.</p>`,
      });
    } catch (err) {
      console.warn('Password reset email failed:', err);
    }
  }
  return { message: 'If that email exists, a reset link has been sent.' };
}

export async function resetPassword(input: ResetPasswordInput) {
  const hash = sha256(input.token);
  const user = await prisma.user.findUnique({ where: { resetTokenHash: hash } });
  if (!user || !user.resetTokenExpires || user.resetTokenExpires < new Date()) {
    throw new HttpError(400, 'Invalid or expired reset token');
  }
  const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);
  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash,
      resetTokenHash: null,
      resetTokenExpires: null,
    },
  });
  return { message: 'Password has been reset.' };
}
