import { createHash, randomBytes } from 'node:crypto';
import { z } from 'zod';
import type { Request } from 'express';
import prisma from './prisma';

/** Masa berlaku token pemulihan/aktivasi kata sandi (menit). */
export const RESET_TOKEN_TTL_MINUTES = 30;

/**
 * Aturan kata sandi akun internal: minimal 8 karakter, mengandung huruf dan angka.
 * Dipakai untuk ganti kata sandi, pemulihan, dan pembuatan akun Operator.
 */
export const strongPasswordSchema = z
  .string()
  .min(8, 'Kata sandi minimal 8 karakter.')
  .max(72, 'Kata sandi maksimal 72 karakter.')
  .regex(/[A-Za-z]/, 'Kata sandi harus mengandung huruf.')
  .regex(/\d/, 'Kata sandi harus mengandung angka.');

export function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

export function frontendBaseUrl() {
  return (process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/+$/, '');
}

/** Token dikirim di fragmen (#) agar tidak ikut tercatat di log server atau header Referer. */
export function recoveryLink(token: string) {
  return `${frontendBaseUrl()}/pemulihan-akun#token=${token}`;
}

/**
 * Membuat token sekali pakai untuk userId. Token lama yang belum dipakai dibatalkan,
 * sehingga hanya tautan terbaru yang berlaku.
 */
export async function issuePasswordResetToken(userId: number, issuedVia: 'cli' | 'operator', issuedById: number | null) {
  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MINUTES * 60 * 1000);
  await prisma.$transaction([
    prisma.passwordResetToken.updateMany({ where: { userId, usedAt: null }, data: { usedAt: new Date() } }),
    prisma.passwordResetToken.create({ data: { userId, tokenHash: hashToken(token), issuedVia, issuedById, expiresAt } }),
  ]);
  return { token, link: recoveryLink(token), expiresAt };
}

export function clientIp(req: Request) {
  return (req.ip || req.socket.remoteAddress || '').slice(0, 64) || null;
}

type AuditInput = {
  action: string;
  actor?: { id: number; label: string } | null;
  target?: { id: number; label: string } | null;
  detail?: string | null;
  ipAddress?: string | null;
};

/** Pencatatan audit tidak boleh menggagalkan proses utama. */
export async function audit(input: AuditInput) {
  try {
    await prisma.accountAuditLog.create({
      data: {
        action: input.action,
        actorUserId: input.actor?.id ?? null,
        actorLabel: input.actor?.label.slice(0, 120) ?? null,
        targetUserId: input.target?.id ?? null,
        targetLabel: input.target?.label.slice(0, 120) ?? null,
        detail: input.detail?.slice(0, 255) ?? null,
        ipAddress: input.ipAddress ?? null,
      },
    });
  } catch (error) {
    console.error('Gagal mencatat audit akun:', error);
  }
}
