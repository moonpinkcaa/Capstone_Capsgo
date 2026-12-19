import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import prisma from '../lib/prisma';
import { authenticate, AuthRequest } from '../middleware/auth';

export const authRouter = Router();

const loginSchema = z.object({
  login: z.string().min(1),
  password: z.string().min(1),
});

authRouter.post('/login', async (req, res) => {
  try {
    const { login, password } = loginSchema.parse(req.body);
    const isEmail = login.includes('@');
    const user = await prisma.user.findFirst({
      where: isEmail ? { email: login } : { username: login },
    });

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ error: 'Kombinasi identitas akun atau kata sandi tidak sesuai.' });
    }
    if (!user.isActive) {
      return res.status(403).json({ error: 'Akun Anda dinonaktifkan. Hubungi Operator.' });
    }

    await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });

    const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET!, { expiresIn: '7d' });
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
