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
  if (!profile) profile = await prisma.schoolProfile.create({ data: { schoolName: 'SD 003 Loa Janan Ilir' } });
  res.json(profile);
});

operatorRouter.put('/school-profile', async (req: AuthRequest, res) => {
  let profile = await prisma.schoolProfile.findFirst();
  if (!profile) profile = await prisma.schoolProfile.create({ data: { schoolName: 'SD 003 Loa Janan Ilir' } });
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
    include: {
      students: { orderBy: { fullName: 'asc' } },
      teachingAssignments: { include: { teacher: { select: { id: true, name: true, username: true, teacherType: true } } } },
    },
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
  const assignmentItemSchema = z.object({
    userId: z.number().int().positive(),
    assignmentRole: z.enum(['wali_kelas', 'guru_mapel']).optional(),
    subjectName: z.string().trim().max(150).optional().nullable(),
  });
  const schema = z.union([
    z.object({ assignments: z.array(assignmentItemSchema).max(100) }),
    z.object({ userIds: z.array(z.number().int()).max(100) }),
  ]);
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Daftar Guru tidak valid.' });

  const requestedAssignments = 'assignments' in parsed.data
    ? parsed.data.assignments
    : parsed.data.userIds.map((userId) => ({ userId, assignmentRole: undefined, subjectName: null }));

  const userIds = requestedAssignments.map((item) => item.userId);
  if (new Set(userIds).size !== userIds.length) return res.status(400).json({ error: 'Daftar Guru tidak boleh duplikat.' });

  const schoolClass = await prisma.schoolClass.findUnique({ where: { id: classId } });
  if (!schoolClass) return res.status(404).json({ error: 'Kelas tidak ditemukan.' });

  const teachers = await prisma.user.findMany({
    where: { id: { in: userIds }, role: 'guru', isActive: true },
    select: { id: true, teacherType: true },
  });
  if (teachers.length !== userIds.length) return res.status(400).json({ error: 'Pastikan semua akun Guru aktif.' });

  const teacherById = new Map(teachers.map((teacher) => [teacher.id, teacher]));
  await prisma.$transaction(async (tx) => {
    await tx.teachingAssignment.deleteMany({ where: { classId, academicYear: schoolClass.academicYear } });
    if (requestedAssignments.length) {
      await tx.teachingAssignment.createMany({
        data: requestedAssignments.map((item) => ({
          teacherUserId: item.userId,
          classId,
          academicYear: schoolClass.academicYear,
          assignmentRole: item.assignmentRole || teacherById.get(item.userId)!.teacherType,
          subjectName: item.subjectName?.trim() || null,
        })),
      });
    }
  });
  res.json({ message: 'Penugasan Guru diperbarui.' });
});

// --- Jadwal Mengajar, Rapat Guru, dan Penggantian Guru ---
const weekDays = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'] as const;
const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;
const schedulePayloadSchema = z.object({
  scheduleType: z.enum(['teaching', 'meeting']),
  dayOfWeek: z.enum(weekDays),
  scheduleDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable().or(z.literal('')),
  startTime: z.string().regex(timePattern, 'Format jam mulai harus HH:MM'),
  endTime: z.string().regex(timePattern, 'Format jam selesai harus HH:MM'),
  title: z.string().trim().min(1, 'Judul/mata pelajaran wajib diisi.').max(150),
  room: z.string().trim().max(100).optional().nullable(),
  classId: z.preprocess((v) => v === '' || v === null || v === undefined ? null : Number(v), z.number().int().positive().nullable().optional()),
  teacherUserId: z.preprocess((v) => v === '' || v === null || v === undefined ? null : Number(v), z.number().int().positive().nullable().optional()),
  targetAllTeachers: z.boolean().optional(),
  isTeacherAbsent: z.boolean().optional(),
  substituteTeacherUserId: z.preprocess((v) => v === '' || v === null || v === undefined ? null : Number(v), z.number().int().positive().nullable().optional()),
  substitutionNote: z.string().trim().max(255).optional().nullable(),
  notes: z.string().trim().max(2000).optional().nullable(),
});

const scheduleInclude = {
  schoolClass: { select: { id: true, className: true, academicYear: true } },
  teacher: { select: { id: true, name: true, username: true, teacherType: true } },
  substituteTeacher: { select: { id: true, name: true, username: true, teacherType: true } },
};

async function validateScheduleData(raw: unknown) {
  const parsed = schedulePayloadSchema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message || 'Data jadwal tidak valid.' };
  const data = parsed.data;
  if (data.endTime <= data.startTime) return { error: 'Jam selesai harus lebih akhir dari jam mulai.' };

  const targetAllTeachers = data.scheduleType === 'meeting' ? (data.targetAllTeachers ?? true) : false;
  if (data.scheduleType === 'teaching' && !data.teacherUserId) {
    return { error: 'Pilih guru pengajar untuk jadwal mengajar.' };
  }
  if (data.scheduleType === 'meeting' && !targetAllTeachers && !data.teacherUserId) {
    return { error: 'Pilih guru peserta atau tandai untuk semua guru.' };
  }

  if (data.classId) {
    const schoolClass = await prisma.schoolClass.findUnique({ where: { id: data.classId }, select: { id: true } });
    if (!schoolClass) return { error: 'Kelas yang dipilih tidak ditemukan.' };
  }
  if (data.teacherUserId) {
    const teacher = await prisma.user.findFirst({ where: { id: data.teacherUserId, role: 'guru', isActive: true }, select: { id: true } });
    if (!teacher) return { error: 'Guru utama harus merupakan akun Guru yang aktif.' };
  }

  const isTeacherAbsent = Boolean(data.isTeacherAbsent || data.substituteTeacherUserId);
  if (data.substituteTeacherUserId) {
    if (data.substituteTeacherUserId === data.teacherUserId) {
      return { error: 'Guru pengganti harus berbeda dengan guru utama.' };
    }
    const substitute = await prisma.user.findFirst({ where: { id: data.substituteTeacherUserId, role: 'guru', isActive: true }, select: { id: true } });
    if (!substitute) return { error: 'Guru pengganti harus merupakan akun Guru yang aktif.' };
  }

  return {
    data: {
      scheduleType: data.scheduleType,
      dayOfWeek: data.dayOfWeek,
      scheduleDate: data.scheduleDate ? new Date(`${data.scheduleDate}T00:00:00.000Z`) : null,
      startTime: data.startTime,
      endTime: data.endTime,
      title: data.title,
      room: data.room?.trim() || null,
      classId: data.scheduleType === 'teaching' ? (data.classId ?? null) : null,
      teacherUserId: data.teacherUserId ?? null,
      targetAllTeachers,
      isTeacherAbsent: data.scheduleType === 'teaching' ? isTeacherAbsent : false,
      substituteTeacherUserId: data.scheduleType === 'teaching' && isTeacherAbsent ? (data.substituteTeacherUserId ?? null) : null,
      substitutionNote: data.scheduleType === 'teaching' && isTeacherAbsent ? (data.substitutionNote?.trim() || null) : null,
      notes: data.notes?.trim() || null,
    },
  };
}

operatorRouter.get('/schedules', async (req, res) => {
  const day = typeof req.query.dayOfWeek === 'string' && weekDays.includes(req.query.dayOfWeek as any)
    ? (req.query.dayOfWeek as typeof weekDays[number])
    : undefined;
  const type = req.query.scheduleType === 'teaching' || req.query.scheduleType === 'meeting'
    ? req.query.scheduleType
    : undefined;
  const schedules = await prisma.teacherSchedule.findMany({
    where: { ...(day ? { dayOfWeek: day } : {}), ...(type ? { scheduleType: type } : {}) },
    include: scheduleInclude,
    orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }, { id: 'asc' }],
  });
  res.json(schedules);
});

operatorRouter.post('/schedules', async (req, res) => {
  const validated = await validateScheduleData(req.body);
  if ('error' in validated) return res.status(400).json({ error: validated.error });
  const created = await prisma.teacherSchedule.create({ data: validated.data, include: scheduleInclude });
  res.status(201).json(created);
});

operatorRouter.put('/schedules/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: 'ID jadwal tidak valid.' });
  const validated = await validateScheduleData(req.body);
  if ('error' in validated) return res.status(400).json({ error: validated.error });
  const updated = await prisma.teacherSchedule.update({ where: { id }, data: validated.data, include: scheduleInclude });
  res.json(updated);
});

operatorRouter.patch('/schedules/:id/substitute', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: 'ID jadwal tidak valid.' });
  const schema = z.object({
    isTeacherAbsent: z.boolean(),
    substituteTeacherUserId: z.preprocess((v) => v === '' || v === null || v === undefined ? null : Number(v), z.number().int().positive().nullable().optional()),
    substitutionNote: z.string().trim().max(255).optional().nullable(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Data penggantian guru tidak valid.' });

  const existing = await prisma.teacherSchedule.findUnique({ where: { id } });
  if (!existing) return res.status(404).json({ error: 'Jadwal tidak ditemukan.' });
  if (existing.scheduleType !== 'teaching') return res.status(400).json({ error: 'Penggantian guru hanya berlaku untuk jadwal mengajar.' });

  const { isTeacherAbsent, substituteTeacherUserId, substitutionNote } = parsed.data;
  if (isTeacherAbsent && substituteTeacherUserId) {
    if (substituteTeacherUserId === existing.teacherUserId) {
      return res.status(400).json({ error: 'Guru pengganti harus berbeda dengan guru utama.' });
    }
    const substitute = await prisma.user.findFirst({ where: { id: substituteTeacherUserId, role: 'guru', isActive: true }, select: { id: true } });
    if (!substitute) return res.status(400).json({ error: 'Guru pengganti harus merupakan akun Guru yang aktif.' });
  }

  const updated = await prisma.teacherSchedule.update({
    where: { id },
    data: {
      isTeacherAbsent,
      substituteTeacherUserId: isTeacherAbsent ? (substituteTeacherUserId ?? null) : null,
      substitutionNote: isTeacherAbsent ? (substitutionNote?.trim() || null) : null,
    },
    include: scheduleInclude,
  });
  res.json(updated);
});

operatorRouter.delete('/schedules/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: 'ID jadwal tidak valid.' });
  await prisma.teacherSchedule.delete({ where: { id } });
  res.json({ message: 'Jadwal berhasil dihapus.' });
});

// --- User Management ---
operatorRouter.get('/users', async (_req, res) => {
  const users = await prisma.user.findMany({
    where: { role: 'guru' },
    select: { id: true, name: true, email: true, username: true, teacherType: true, isActive: true, lastLoginAt: true, createdAt: true },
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
    teacherType: z.enum(['wali_kelas', 'guru_mapel']).default('wali_kelas'),
  });
  try {
    const data = schema.parse(req.body);
    const hashed = await bcrypt.hash(data.password, 10);
    const user = await prisma.user.create({
      data: { ...data, password: hashed, role: 'guru' },
      select: { id: true, name: true, email: true, username: true, role: true, teacherType: true },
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

operatorRouter.patch('/users/:id/teacher-type', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: 'ID akun tidak valid.' });
  const schema = z.object({ teacherType: z.enum(['wali_kelas', 'guru_mapel']) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Jenis guru tidak valid.' });
  const user = await prisma.user.findFirst({ where: { id, role: 'guru' }, select: { id: true } });
  if (!user) return res.status(404).json({ error: 'Akun Guru tidak ditemukan.' });
  const updated = await prisma.user.update({
    where: { id },
    data: { teacherType: parsed.data.teacherType },
    select: { id: true, name: true, teacherType: true },
  });
  await prisma.teacherProfile.updateMany({ where: { userId: id }, data: { teacherType: parsed.data.teacherType } });
  res.json(updated);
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
