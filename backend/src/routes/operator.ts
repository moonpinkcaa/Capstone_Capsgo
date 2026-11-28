import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import prisma from '../lib/prisma';
import { authenticate, requireRole, AuthRequest } from '../middleware/auth';

export const operatorRouter = Router();
operatorRouter.use(authenticate, requireRole('operator'));

function parseDateFields(body: Record<string, unknown>, fields: string[]) {
  const result = { ...body };
  for (const field of fields) {
    if (!(field in result)) continue;
    const value = result[field];
    if (value === null || value === '') {
      result[field] = null;
      continue;
    }
    const date = new Date(value as string | number | Date);
    if (Number.isNaN(date.getTime())) return { error: `Format ${field} tidak valid.` };
    result[field] = date;
  }
  if (result.startDate instanceof Date && result.endDate instanceof Date && result.endDate < result.startDate) {
    return { error: 'Tanggal selesai harus sama atau setelah tanggal mulai.' };
  }
  return { data: result };
}

function publicationStatusError(body: Record<string, unknown>) {
  if (!('publicationStatus' in body)) return null;
  return ['draft', 'published', 'archived'].includes(String(body.publicationStatus))
    ? null
    : 'Status publikasi tidak valid.';
}

async function makeEventSlug(title: string) {
  const base = title.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 200) || 'kegiatan';
  let slug = base;
  let suffix = 2;
  while (await prisma.schoolEvent.findUnique({ where: { slug }, select: { id: true } })) {
    const ending = `-${suffix++}`;
    slug = `${base.slice(0, 220 - ending.length)}${ending}`;
  }
  return slug;
}

operatorRouter.post('/uploads', async (req, res) => {
  const schema = z.object({ data: z.string().min(1), mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp', 'image/gif']) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Format gambar tidak didukung.' });

  const [header, encoded] = parsed.data.data.split(',');
  if (!header?.includes(parsed.data.mimeType) || !encoded) return res.status(400).json({ error: 'Data gambar tidak valid.' });
  const image = Buffer.from(encoded, 'base64');
  if (!image.length || image.length > 5 * 1024 * 1024) return res.status(413).json({ error: 'Ukuran gambar maksimal 5 MB.' });

  const extension = ({ 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif' })[parsed.data.mimeType];
  const fileName = `${randomUUID()}${extension}`;
  const uploadDirectory = path.resolve(process.cwd(), 'uploads');
  await mkdir(uploadDirectory, { recursive: true });
  await writeFile(path.join(uploadDirectory, fileName), image, { flag: 'wx' });
  res.status(201).json({ imagePath: `/api/uploads/${fileName}` });
});

// --- School Profile ---
operatorRouter.get('/school-profile', async (_req, res) => {
  let profile = await prisma.schoolProfile.findFirst();
  if (!profile) profile = await prisma.schoolProfile.create({ data: { schoolName: 'SDN 003 Samarinda' } });
  res.json(profile);
});

operatorRouter.put('/school-profile', async (req: AuthRequest, res) => {
  let profile = await prisma.schoolProfile.findFirst();
  if (!profile) profile = await prisma.schoolProfile.create({ data: { schoolName: 'SDN 003 Samarinda' } });
  const updated = await prisma.schoolProfile.update({ where: { id: profile.id }, data: { ...req.body, updatedById: req.user!.id } });
  res.json(updated);
});

// --- Teachers ---
operatorRouter.get('/teachers', async (_req, res) => {
  const data = await prisma.teacherProfile.findMany({ orderBy: { createdAt: 'desc' } });
  res.json(data);
});
operatorRouter.post('/teachers', async (req, res) => {
  const teacher = await prisma.teacherProfile.create({ data: req.body });
  res.status(201).json(teacher);
});
operatorRouter.put('/teachers/:id', async (req, res) => {
  const teacher = await prisma.teacherProfile.update({ where: { id: Number(req.params.id) }, data: req.body });
  res.json(teacher);
});
operatorRouter.delete('/teachers/:id', async (req, res) => {
  await prisma.teacherProfile.delete({ where: { id: Number(req.params.id) } });
  res.json({ message: 'Deleted' });
});

// --- Facilities ---
operatorRouter.get('/facilities', async (_req, res) => {
  const data = await prisma.facility.findMany({ where: { deletedAt: null }, orderBy: { createdAt: 'desc' } });
  res.json(data);
});
operatorRouter.post('/facilities', async (req: AuthRequest, res) => {
  const facility = await prisma.facility.create({ data: { ...req.body, createdById: req.user!.id } });
  res.status(201).json(facility);
});
operatorRouter.put('/facilities/:id', async (req, res) => {
  const facility = await prisma.facility.update({ where: { id: Number(req.params.id) }, data: req.body });
  res.json(facility);
});
operatorRouter.delete('/facilities/:id', async (req, res) => {
  await prisma.facility.update({ where: { id: Number(req.params.id) }, data: { deletedAt: new Date() } });
  res.json({ message: 'Deleted' });
});

// --- Extracurriculars ---
operatorRouter.get('/extracurriculars', async (_req, res) => {
  const data = await prisma.extracurricular.findMany({ orderBy: { createdAt: 'desc' } });
  res.json(data);
});
operatorRouter.post('/extracurriculars', async (req, res) => {
  const item = await prisma.extracurricular.create({ data: req.body });
  res.status(201).json(item);
});
operatorRouter.put('/extracurriculars/:id', async (req, res) => {
  const item = await prisma.extracurricular.update({ where: { id: Number(req.params.id) }, data: req.body });
  res.json(item);
});
operatorRouter.delete('/extracurriculars/:id', async (req, res) => {
  await prisma.extracurricular.delete({ where: { id: Number(req.params.id) } });
  res.json({ message: 'Deleted' });
});

// --- Events ---
operatorRouter.get('/events', async (_req, res) => {
  const data = await prisma.schoolEvent.findMany({ orderBy: { createdAt: 'desc' } });
  res.json(data);
});
operatorRouter.post('/events', async (req, res) => {
  if (typeof req.body.title !== 'string' || !req.body.title.trim()) return res.status(400).json({ error: 'Judul kegiatan wajib diisi.' });
  const statusError = publicationStatusError(req.body);
  if (statusError) return res.status(400).json({ error: statusError });
  const parsed = parseDateFields(req.body, ['eventDate', 'startDate', 'endDate']);
  if (parsed.error) return res.status(400).json({ error: parsed.error });
  const slug = await makeEventSlug(req.body.title.trim());
  const item = await prisma.schoolEvent.create({ data: { ...parsed.data, slug } as any });
  res.status(201).json(item);
});
operatorRouter.put('/events/:id', async (req, res) => {
  const statusError = publicationStatusError(req.body);
  if (statusError) return res.status(400).json({ error: statusError });
  const parsed = parseDateFields(req.body, ['eventDate', 'startDate', 'endDate']);
  if (parsed.error) return res.status(400).json({ error: parsed.error });
  const item = await prisma.schoolEvent.update({ where: { id: Number(req.params.id) }, data: parsed.data as any });
  res.json(item);
});
operatorRouter.delete('/events/:id', async (req, res) => {
  await prisma.schoolEvent.delete({ where: { id: Number(req.params.id) } });
  res.json({ message: 'Deleted' });
});

// --- Achievements ---
operatorRouter.get('/achievements', async (_req, res) => {
  const data = await prisma.achievement.findMany({ orderBy: { createdAt: 'desc' } });
  res.json(data);
});
operatorRouter.post('/achievements', async (req: AuthRequest, res) => {
  const statusError = publicationStatusError(req.body);
  if (statusError) return res.status(400).json({ error: statusError });
  const parsed = parseDateFields(req.body, ['achievementDate', 'startDate', 'endDate']);
  if (parsed.error) return res.status(400).json({ error: parsed.error });
  const item = await prisma.achievement.create({ data: { ...parsed.data, verifiedById: req.user!.id } as any });
  res.status(201).json(item);
});
operatorRouter.put('/achievements/:id', async (req, res) => {
  const statusError = publicationStatusError(req.body);
  if (statusError) return res.status(400).json({ error: statusError });
  const parsed = parseDateFields(req.body, ['achievementDate', 'startDate', 'endDate']);
  if (parsed.error) return res.status(400).json({ error: parsed.error });
  const item = await prisma.achievement.update({ where: { id: Number(req.params.id) }, data: parsed.data as any });
  res.json(item);
});
operatorRouter.delete('/achievements/:id', async (req, res) => {
  await prisma.achievement.delete({ where: { id: Number(req.params.id) } });
  res.json({ message: 'Deleted' });
});

// --- Kelas, siswa, dan penugasan Guru untuk absensi ---
operatorRouter.get('/classes', async (_req, res) => {
  const classes = await prisma.schoolClass.findMany({
    include: { students: { orderBy: { fullName: 'asc' } }, teachingAssignments: { include: { teacher: { select: { id: true, name: true, username: true } } } } },
    orderBy: [{ academicYear: 'desc' }, { className: 'asc' }],
  });
  res.json(classes);
});

operatorRouter.post('/classes', async (req, res) => {
  const schema = z.object({ className: z.string().trim().min(1).max(100), gradeLevel: z.preprocess((value) => value === null || value === '' ? undefined : value, z.coerce.number().int().min(1).max(12).optional()), academicYear: z.string().trim().min(1).max(20) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Nama kelas, tingkat, atau tahun ajaran tidak valid.' });
  const schoolClass = await prisma.schoolClass.create({ data: parsed.data });
  res.status(201).json(schoolClass);
});

operatorRouter.post('/classes/:id/students', async (req, res) => {
  const classId = Number(req.params.id);
  if (!Number.isInteger(classId) || classId < 1) return res.status(400).json({ error: 'ID kelas tidak valid.' });
  const schema = z.object({ fullName: z.string().trim().min(1).max(150), studentNumber: z.string().trim().max(50).optional().nullable() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Nama siswa wajib diisi.' });
  const student = await prisma.student.create({ data: { ...parsed.data, classId } });
  res.status(201).json(student);
});

operatorRouter.delete('/students/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: 'ID siswa tidak valid.' });
  await prisma.student.update({ where: { id }, data: { isActive: false } });
  res.json({ message: 'Siswa dinonaktifkan.' });
});

operatorRouter.put('/classes/:id/teachers', async (req, res) => {
  const classId = Number(req.params.id);
  if (!Number.isInteger(classId) || classId < 1) return res.status(400).json({ error: 'ID kelas tidak valid.' });
  const schema = z.object({ userIds: z.array(z.number().int()).max(100) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success || new Set(parsed.data?.userIds).size !== parsed.data?.userIds.length) return res.status(400).json({ error: 'Daftar Guru tidak valid.' });
  const schoolClass = await prisma.schoolClass.findUnique({ where: { id: classId } });
  if (!schoolClass) return res.status(404).json({ error: 'Kelas tidak ditemukan.' });
  const teachers = await prisma.user.findMany({ where: { id: { in: parsed.data.userIds }, role: 'guru', isActive: true }, select: { id: true } });
  if (teachers.length !== parsed.data.userIds.length) return res.status(400).json({ error: 'Pastikan semua akun Guru aktif.' });
  await prisma.$transaction(async (tx) => {
    await tx.teachingAssignment.deleteMany({ where: { classId, academicYear: schoolClass.academicYear } });
    if (teachers.length) await tx.teachingAssignment.createMany({ data: teachers.map((teacher) => ({ teacherUserId: teacher.id, classId, academicYear: schoolClass.academicYear })) });
  });
  res.json({ message: 'Penugasan Guru diperbarui.' });
});

// --- User Management ---
operatorRouter.get('/users', async (_req, res) => {
  const users = await prisma.user.findMany({
    where: { role: 'guru' },
    select: { id: true, name: true, email: true, username: true, isActive: true, lastLoginAt: true, createdAt: true },
    orderBy: { createdAt: 'desc' },
  });
  res.json(users);
});

operatorRouter.post('/users', async (req, res) => {
  const schema = z.object({
    name: z.string().min(1).max(150),
    email: z.string().email().max(100),
    username: z.string().min(3).max(50),
    password: z.string().min(6),
  });
  try {
    const data = schema.parse(req.body);
    const hashed = await bcrypt.hash(data.password, 10);
    const user = await prisma.user.create({
      data: { ...data, password: hashed, role: 'guru' },
      select: { id: true, name: true, email: true, username: true, role: true },
    });
    res.status(201).json(user);
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ error: 'Validation failed', details: err.issues });
    if (typeof err === 'object' && err !== null && 'code' in err && err.code === 'P2002') {
      const target = 'meta' in err && typeof err.meta === 'object' && err.meta && 'target' in err.meta
        ? String(err.meta.target)
        : '';
      const field = target.includes('email') ? 'Email' : target.includes('username') ? 'Username' : 'Email atau username';
      return res.status(409).json({ error: `${field} sudah digunakan. Gunakan data yang berbeda.` });
    }
    throw err;
  }
});

operatorRouter.patch('/users/:id/toggle', async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: Number(req.params.id) } });
  if (!user) return res.status(404).json({ error: 'User not found' });
  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { isActive: !user.isActive },
    select: { id: true, name: true, isActive: true },
  });
  res.json(updated);
});

operatorRouter.delete('/users/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: 'ID akun tidak valid.' });
  const user = await prisma.user.findFirst({ where: { id, role: 'guru' }, select: { id: true } });
  if (!user) return res.status(404).json({ error: 'Akun Guru tidak ditemukan.' });
  await prisma.user.delete({ where: { id: user.id } });
  res.json({ message: 'Akun Guru berhasil dihapus.' });
});
