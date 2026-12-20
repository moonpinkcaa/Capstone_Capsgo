import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import prisma from '../lib/prisma';

export interface AuthRequest extends Request {
  user?: { id: number; role: string };
}

export async function authenticate(req: AuthRequest, res: Response, next: NextFunction) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ error: 'Token required' });

  let decoded: { id: number; role: string; iat?: number };
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET!) as { id: number; role: string; iat?: number };
  } catch {
    return res.status(401).json({ error: 'Invalid token' });
  }

  try {
    // Status akun dibaca dari database agar akun yang dinonaktifkan atau
    // kata sandinya dipulihkan langsung kehilangan akses (tidak menunggu token kedaluwarsa).
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: { id: true, role: true, isActive: true, passwordChangedAt: true },
    });
    if (!user || !user.isActive) return res.status(401).json({ error: 'Akun tidak aktif. Silakan masuk kembali.' });
    if (user.passwordChangedAt && decoded.iat && Math.floor(user.passwordChangedAt.getTime() / 1000) > decoded.iat) {
      return res.status(401).json({ error: 'Sesi berakhir karena kata sandi telah diganti. Silakan masuk kembali.' });
    }
    req.user = { id: user.id, role: user.role };
    next();
  } catch (error) {
    next(error);
  }
}

export function requireRole(...roles: string[]) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    next();
  };
}
