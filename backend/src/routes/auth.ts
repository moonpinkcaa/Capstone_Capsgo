import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import prisma from '../lib/prisma';
import { authenticate, AuthRequest } from '../middleware/auth';
import { rateLimit } from '../middleware/rateLimit';
import { audit, clientIp, hashToken, strongPasswordSchema } from '../lib/security';

export const authRouter = Router();

const loginSchema = z.object({
  login: z.string().trim().min(1),
  password: z.string().min(1),
});

function signToken(user: { id: number; role: string }) {
  return jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET!, { expiresIn: '7d' });
}

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  keyPrefix: 'login',
  key: (req) => String(req.body?.login || '').toLowerCase().slice(0, 100),
  message: 'Terlalu banyak percobaan masuk. Tunggu 15 menit lalu coba lagi.',
});

authRouter.post('/login', loginLimiter, async (req, res) => {
  try {
    const { login, password } = loginSchema.parse(req.body);
    const isEmail = login.includes('@');
    const user = await prisma.user.findFirst({
      where: isEmail ? { email: { equals: login, mode: 'insensitive' } } : { username: { equals: login, mode: 'insensitive' } },
    });

    if (!user || !(await bcrypt.compare(password, user.password))) {
      if (user?.role === 'operator') {
        await audit({ action: 'login_failed', target: { id: user.id, label: user.username }, ipAddress: clientIp(req) });
      }
      return res.status(401).json({ error: 'Kombinasi identitas akun atau kata sandi tidak sesuai.' });
    }
    if (!user.isActive) {
      return res.status(403).json({ error: 'Akun Anda dinonaktifkan. Hubungi Operator.' });
    }

    await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });

    const token = signToken(user);
    res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role, teacherType: user.teacherType } });
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ error: 'Data tidak valid', details: err.issues });
    throw err;
  }
});

authRouter.get('/me', authenticate, async (req: AuthRequest, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.id },
    select: { id: true, name: true, email: true, username: true, role: true, teacherType: true },
  });
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json(user);
});

// Ganti kata sandi oleh pemilik akun (wajib kata sandi lama). Sesi lain otomatis keluar.
authRouter.post('/change-password', authenticate, rateLimit({ windowMs: 15 * 60 * 1000, max: 10, keyPrefix: 'change-password' }), async (req: AuthRequest, res) => {
  const schema = z.object({ currentPassword: z.string().min(1), newPassword: strongPasswordSchema });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Data kata sandi tidak valid.' });
  const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
  if (!user) return res.status(404).json({ error: 'Akun tidak ditemukan.' });
  if (!(await bcrypt.compare(parsed.data.currentPassword, user.password))) {
    return res.status(400).json({ error: 'Kata sandi saat ini tidak sesuai.' });
  }
  if (await bcrypt.compare(parsed.data.newPassword, user.password)) {
    return res.status(400).json({ error: 'Kata sandi baru harus berbeda dari kata sandi lama.' });
  }
  await prisma.user.update({
    where: { id: user.id },
    data: { password: await bcrypt.hash(parsed.data.newPassword, 10), passwordChangedAt: new Date() },
  });
  await audit({ action: 'password_changed', actor: { id: user.id, label: user.username }, target: { id: user.id, label: user.username }, ipAddress: clientIp(req) });
  res.json({ message: 'Kata sandi berhasil diganti.', token: signToken(user) });
});

// --- Pemulihan akun dengan token sekali pakai ---
// Endpoint ini tidak ditautkan dari halaman login. Token hanya dapat diterbitkan oleh
// pihak berwenang (perintah CLI di server sekolah atau Operator yang sedang login),
// sehingga publik tidak dapat membuat atau memulihkan akun sendiri.
const recoveryLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 10, keyPrefix: 'recovery' });
const tokenSchema = z.string().trim().min(20).max(200);

async function findValidToken(token: string) {
  const record = await prisma.passwordResetToken.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { user: { select: { id: true, name: true, username: true, email: true, role: true } } },
  });
  if (!record || record.usedAt || record.expiresAt <= new Date()) return null;
  return record;
}

function maskEmail(email: string) {
  const [local, domain] = email.split('@');
  return `${local.slice(0, 2)}${'*'.repeat(Math.max(local.length - 2, 1))}@${domain}`;
}

authRouter.post('/recovery/verify', recoveryLimiter, async (req, res) => {
  const parsed = tokenSchema.safeParse(req.body?.token);
  if (!parsed.success) return res.status(400).json({ error: 'Tautan pemulihan tidak valid.' });
  const record = await findValidToken(parsed.data);
  if (!record) return res.status(400).json({ error: 'Tautan pemulihan tidak valid, sudah dipakai, atau kedaluwarsa. Minta tautan baru kepada pihak berwenang.' });
  res.json({
    name: record.user.name,
    username: record.user.username,
    email: maskEmail(record.user.email),
    role: record.user.role,
    expiresAt: record.expiresAt,
  });
});

authRouter.post('/recovery/reset', recoveryLimiter, async (req, res) => {
  const schema = z.object({ token: tokenSchema, newPassword: strongPasswordSchema });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Data tidak valid.' });
  const record = await findValidToken(parsed.data.token);
  if (!record) return res.status(400).json({ error: 'Tautan pemulihan tidak valid, sudah dipakai, atau kedaluwarsa.' });

  // Tandai token terpakai secara atomik agar tidak bisa dipakai dua kali bersamaan.
  const consumed = await prisma.passwordResetToken.updateMany({ where: { id: record.id, usedAt: null }, data: { usedAt: new Date() } });
  if (consumed.count !== 1) return res.status(400).json({ error: 'Tautan pemulihan sudah dipakai.' });

  await prisma.user.update({
    where: { id: record.userId },
    data: { password: await bcrypt.hash(parsed.data.newPassword, 10), passwordChangedAt: new Date() },
  });
  await audit({ action: 'password_recovered', target: { id: record.user.id, label: record.user.username }, detail: `Token via ${record.issuedVia}`, ipAddress: clientIp(req) });
  res.json({ message: 'Kata sandi berhasil diatur. Silakan masuk dengan kata sandi baru.', username: record.user.username, role: record.user.role });
});
