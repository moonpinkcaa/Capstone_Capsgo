import { Router } from 'express';
import { z } from 'zod';
import prisma from '../lib/prisma';
import { authenticate, requireRole, AuthRequest } from '../middleware/auth';

export const guruRouter = Router();
guruRouter.use(authenticate, requireRole('guru'));

const attendanceStatusSchema = z.enum(['present', 'permission', 'sick', 'absent']);
const dateOnlySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

guruRouter.get('/dashboard', async (req: AuthRequest, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.id },
    select: { id: true, name: true, email: true, username: true, role: true, teacherType: true, teacherProfile: true },
  });
  res.json({ user });
});

guruRouter.get('/schedules', async (req: AuthRequest, res) => {
  const userId = req.user!.id;
  const schedules = await prisma.teacherSchedule.findMany({
    where: {
      OR: [
        { teacherUserId: userId },
        { substituteTeacherUserId: userId },
        { scheduleType: 'meeting', targetAllTeachers: true },
      ],
    },
    include: {
      schoolClass: { select: { id: true, className: true, academicYear: true } },
      teacher: { select: { id: true, name: true, username: true, teacherType: true } },
      substituteTeacher: { select: { id: true, name: true, username: true, teacherType: true } },
    },
    orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }, { id: 'asc' }],
  });
  res.json(schedules);
});

guruRouter.get('/profile', async (req: AuthRequest, res) => {
  const profile = await prisma.teacherProfile.findUnique({ where: { userId: req.user!.id } });
  res.json(profile);
});

guruRouter.get('/classes', async (req: AuthRequest, res) => {
  const classes = await prisma.schoolClass.findMany({
    where: { isActive: true, teachingAssignments: { some: { teacherUserId: req.user!.id } } },
    include: {
      students: { where: { isActive: true }, orderBy: { fullName: 'asc' } },
      teachingAssignments: { where: { teacherUserId: req.user!.id } },
    },
    orderBy: [{ academicYear: 'desc' }, { className: 'asc' }],
  });
  res.json(classes);
});

guruRouter.post('/classes/:id/students', async (req: AuthRequest, res) => {
  const classId = Number(req.params.id);
  if (!Number.isInteger(classId) || classId < 1) return res.status(400).json({ error: 'ID kelas tidak valid.' });
  const schema = z.object({ fullName: z.string().trim().min(1).max(150), studentNumber: z.string().trim().max(50).optional().nullable() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Nama siswa wajib diisi.' });
  const schoolClass = await prisma.schoolClass.findFirst({
    where: { id: classId, isActive: true, teachingAssignments: { some: { teacherUserId: req.user!.id } } },
    select: { id: true },
  });
  if (!schoolClass) return res.status(403).json({ error: 'Anda hanya dapat menambahkan siswa ke kelas yang ditugaskan.' });
  const student = await prisma.student.create({ data: { ...parsed.data, classId } });
  res.status(201).json(student);
});

guruRouter.get('/attendance/class', async (req: AuthRequest, res) => {
  const classId = Number(req.query.classId);
  const dateResult = dateOnlySchema.safeParse(req.query.date);
  const sessionLabel = String(req.query.sessionLabel || 'Harian').trim().slice(0, 100) || 'Harian';
  if (!Number.isInteger(classId) || classId < 1 || !dateResult.success) return res.status(400).json({ error: 'Kelas atau tanggal tidak valid.' });
  const attendanceDate = new Date(`${dateResult.data}T00:00:00.000Z`);
  const schoolClass = await prisma.schoolClass.findFirst({
    where: { id: classId, isActive: true, teachingAssignments: { some: { teacherUserId: req.user!.id } } },
    include: { students: { where: { isActive: true }, orderBy: { fullName: 'asc' } } },
  });
  if (!schoolClass) return res.status(403).json({ error: 'Kelas ini tidak ada dalam penugasan Anda.' });
  const session = await prisma.attendanceSession.findUnique({
    where: { classId_attendanceDate_sessionLabel: { classId, attendanceDate, sessionLabel } },
    include: { records: { select: { studentId: true, status: true, notes: true } } },
  });
  const recordsByStudent = new Map(session?.records.map((record) => [record.studentId, record]) || []);
  res.json({ classId, attendanceDate: dateResult.data, sessionLabel, sessionId: session?.id || null, students: schoolClass.students.map((student) => ({ ...student, attendance: recordsByStudent.get(student.id) || null })) });
});

guruRouter.put('/attendance', async (req: AuthRequest, res) => {
  const schema = z.object({
    classId: z.number().int().positive(),
    attendanceDate: dateOnlySchema,
    sessionLabel: z.string().trim().min(1).max(100).default('Harian'),
    records: z.array(z.object({ studentId: z.number().int().positive(), status: attendanceStatusSchema, notes: z.string().max(255).optional().nullable() })).min(1),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Data absensi tidak valid.', details: parsed.error.issues });
  const { classId, attendanceDate: dateText, sessionLabel, records } = parsed.data;
  const studentIds = records.map((record) => record.studentId);
  if (new Set(studentIds).size !== studentIds.length) return res.status(400).json({ error: 'Ada siswa yang tercatat lebih dari satu kali.' });
  const attendanceDate = new Date(`${dateText}T00:00:00.000Z`);
  const schoolClass = await prisma.schoolClass.findFirst({
    where: { id: classId, isActive: true, teachingAssignments: { some: { teacherUserId: req.user!.id } } },
    include: { students: { where: { isActive: true }, select: { id: true } } },
  });
  if (!schoolClass) return res.status(403).json({ error: 'Kelas ini tidak ada dalam penugasan Anda.' });
  const validIds = new Set(schoolClass.students.map((student) => student.id));
  if (records.length !== validIds.size || studentIds.some((id) => !validIds.has(id))) return res.status(400).json({ error: 'Absensi harus diisi tepat satu kali untuk setiap siswa aktif di kelas.' });

  const session = await prisma.$transaction(async (tx) => {
    const savedSession = await tx.attendanceSession.upsert({
      where: { classId_attendanceDate_sessionLabel: { classId, attendanceDate, sessionLabel } },
      create: { classId, attendanceDate, sessionLabel, recordedById: req.user!.id },
      update: { recordedById: req.user!.id },
    });
    await tx.attendanceRecord.deleteMany({ where: { attendanceSessionId: savedSession.id } });
    await tx.attendanceRecord.createMany({ data: records.map((record) => ({ attendanceSessionId: savedSession.id, studentId: record.studentId, status: record.status, notes: record.notes || null })) });
    return savedSession;
  });
  res.json({ message: 'Absensi berhasil disimpan.', sessionId: session.id });
});

guruRouter.get('/attendance/report', async (req: AuthRequest, res) => {
  const periodResult = z.enum(['daily', 'weekly', 'monthly']).safeParse(req.query.period);
  const dateResult = dateOnlySchema.safeParse(req.query.date);
  const classIdResult = req.query.classId === undefined || req.query.classId === 'all'
    ? null
    : z.coerce.number().int().positive().safeParse(req.query.classId);
  if (!periodResult.success || !dateResult.success || (classIdResult !== null && !classIdResult.success)) return res.status(400).json({ error: 'Periode, tanggal, atau kelas rekap tidak valid.' });
  const reference = new Date(`${dateResult.data}T00:00:00.000Z`);
  let from = new Date(reference);
  let to = new Date(reference);
  if (periodResult.data === 'daily') to.setUTCDate(to.getUTCDate() + 1);
  if (periodResult.data === 'weekly') {
    from.setUTCDate(from.getUTCDate() - ((from.getUTCDay() + 6) % 7));
    to = new Date(from);
    to.setUTCDate(to.getUTCDate() + 7);
  }
  if (periodResult.data === 'monthly') {
    from = new Date(Date.UTC(reference.getUTCFullYear(), reference.getUTCMonth(), 1));
    to = new Date(Date.UTC(reference.getUTCFullYear(), reference.getUTCMonth() + 1, 1));
  }
  const assignedClasses = await prisma.schoolClass.findMany({
    where: { isActive: true, teachingAssignments: { some: { teacherUserId: req.user!.id } } },
    select: { id: true, className: true, students: { where: { isActive: true }, select: { id: true, fullName: true, studentNumber: true } } },
  });
  const requestedClassId = classIdResult?.success ? classIdResult.data : null;
  if (requestedClassId !== null && !assignedClasses.some((schoolClass) => schoolClass.id === requestedClassId)) {
    return res.status(403).json({ error: 'Kelas tersebut tidak ada dalam penugasan Anda.' });
  }
  const reportClasses = requestedClassId === null ? assignedClasses : assignedClasses.filter((schoolClass) => schoolClass.id === requestedClassId);
  const classIds = reportClasses.map((schoolClass) => schoolClass.id);
  const students = reportClasses.flatMap((schoolClass) => schoolClass.students.map((student) => ({ ...student, classId: schoolClass.id, className: schoolClass.className })));
  const sessions = classIds.length ? await prisma.attendanceSession.findMany({
    where: { classId: { in: classIds }, attendanceDate: { gte: from, lt: to } },
    include: { schoolClass: { select: { id: true, className: true } }, records: { select: { status: true, student: { select: { id: true, fullName: true, studentNumber: true } } } } },
    orderBy: [{ attendanceDate: 'asc' }, { sessionLabel: 'asc' }],
  }) : [];
  res.json({ period: periodResult.data, from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10), students, sessions });
});
