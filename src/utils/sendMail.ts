import nodemailer, { type Transporter } from 'nodemailer';
import { env } from '../config/env.js';

let cached: Transporter | null = null;

function getTransporter(): Transporter {
  if (cached) return cached;
  if (!env.SMTP_HOST || !env.SMTP_PORT) {
    throw new Error('SMTP is not configured');
  }
  cached = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_PORT === 465,
    auth:
      env.SMTP_USER && env.SMTP_PASSWORD
        ? { user: env.SMTP_USER, pass: env.SMTP_PASSWORD }
        : undefined,
  });
  return cached;
}

interface MailInput {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

export async function sendMail({ to, subject, text, html }: MailInput) {
  const transporter = getTransporter();
  const from = env.SENDER_EMAIL || env.SMTP_USER || 'no-reply@example.com';
  return transporter.sendMail({ from, to, subject, text, html });
}
