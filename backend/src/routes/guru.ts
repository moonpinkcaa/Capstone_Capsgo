import { Router } from 'express';
import { z } from 'zod';
import prisma from '../lib/prisma';
import { authenticate, requireRole, AuthRequest } from '../middleware/auth';

export const guruRouter = Router();
guruRouter.use(authenticate, requireRole('guru'));

const attendanceStatusSchema = z.enum(['present', 'permission', 'sick', 'absent']);
const dateOnlySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const monthSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);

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
      subject: { select: { id: true, name: true } },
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

// =====================================================================
// ABSENSI
// Dua jenis absensi disimpan di tabel yang sama namun terpisah oleh attendanceType:
//  - daily   : absensi harian kelas, HANYA oleh Wali Kelas kelas tersebut.
//  - subject : absensi pertemuan mapel, HANYA oleh guru pengajar/pengganti pada jadwal itu,
//              dan hanya pada hari jadwal tersebut berlangsung.
// Kunci unik berbeda (kelas+tanggal+jenis+sesi vs jadwal+tanggal) sehingga keduanya
// tidak dapat saling menimpa walaupun kelas, siswa, dan tanggalnya sama.
// =====================================================================

const recordsSchema = z.array(z.object({ studentId: z.number().int().positive(), status: attendanceStatusSchema, notes: z.string().max(255).optional().nullable() })).min(1);
const JS_DAY_TO_WEEKDAY = [null, 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'] as const;

function homeroomClassWhere(userId: number) {
  return { isActive: true, teachingAssignments: { some: { teacherUserId: userId, assignmentRole: 'wali_kelas' as const } } };
}

/** Jadwal mengajar yang boleh diabsen guru ini: sebagai pengajar utama, atau pengganti saat guru utama berhalangan. */
function teachableScheduleWhere(userId: number) {
  return {
    scheduleType: 'teaching' as const,
    classId: { not: null },
    schoolClass: { isActive: true },
    OR: [{ teacherUserId: userId }, { substituteTeacherUserId: userId, isTeacherAbsent: true }],
  };
}

function parseAttendanceDate(text: string) {
  const date = new Date(`${text}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== text) return { error: 'Tanggal absensi tidak valid.' };
  // Toleransi 1 hari untuk perbedaan zona waktu (WITA/WIB vs UTC server).
  const latestAllowed = new Date();
  latestAllowed.setUTCDate(latestAllowed.getUTCDate() + 1);
  if (date > latestAllowed) return { error: 'Absensi tidak dapat diisi untuk tanggal yang akan datang.' };
  return { date };
}

function scheduleDateError(schedule: { dayOfWeek: string; scheduleDate: Date | null }, date: Date) {
  if (schedule.scheduleDate) {
    return schedule.scheduleDate.toISOString().slice(0, 10) === date.toISOString().slice(0, 10)
      ? null
      : `Jadwal ini hanya berlangsung pada tanggal ${schedule.scheduleDate.toISOString().slice(0, 10)}.`;
  }
  return JS_DAY_TO_WEEKDAY[date.getUTCDay()] === schedule.dayOfWeek
    ? null
    : `Jadwal ini berlangsung setiap hari ${schedule.dayOfWeek}. Pilih tanggal yang jatuh pada hari ${schedule.dayOfWeek}.`;
}

function validateRoster(records: z.infer<typeof recordsSchema>, activeStudentIds: number[]) {
  const ids = records.map((record) => record.studentId);
  if (new Set(ids).size !== ids.length) return 'Ada siswa yang tercatat lebih dari satu kali.';
  const valid = new Set(activeStudentIds);
  if (ids.length !== valid.size || ids.some((id) => !valid.has(id))) return 'Absensi harus diisi tepat satu kali untuk setiap siswa aktif di kelas.';
  return null;
}

const scheduleSummarySelect = {
  id: true, title: true, dayOfWeek: true, scheduleDate: true, startTime: true, endTime: true, room: true,
  classId: true, teacherUserId: true, substituteTeacherUserId: true, isTeacherAbsent: true,
  schoolClass: { select: { id: true, className: true, academicYear: true } },
  subject: { select: { id: true, name: true } },
} as const;

// Ruang lingkup absensi guru: kelas perwalian (harian) dan jadwal mengajar (mapel).
guruRouter.get('/attendance/scope', async (req: AuthRequest, res) => {
  const userId = req.user!.id;
  const [homeroomClasses, schedules] = await Promise.all([
    prisma.schoolClass.findMany({
      where: homeroomClassWhere(userId),
      select: { id: true, className: true, academicYear: true, _count: { select: { students: { where: { isActive: true } } } } },
      orderBy: { className: 'asc' },
    }),
    prisma.teacherSchedule.findMany({ where: teachableScheduleWhere(userId), select: scheduleSummarySelect, orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }] }),
  ]);
  res.json({
    homeroomClasses: homeroomClasses.map(({ _count, ...item }) => ({ ...item, studentCount: _count.students })),
    schedules: schedules.map((item) => ({ ...item, role: item.teacherUserId === userId ? 'teacher' : 'substitute' })),
  });
});

// --- Absensi harian (Wali Kelas) ---
guruRouter.get('/attendance/class', async (req: AuthRequest, res) => {
  const classId = Number(req.query.classId);
  const dateResult = dateOnlySchema.safeParse(req.query.date);
  const sessionLabel = String(req.query.sessionLabel || 'Harian').trim().slice(0, 100) || 'Harian';
  if (!Number.isInteger(classId) || classId < 1 || !dateResult.success) return res.status(400).json({ error: 'Kelas atau tanggal tidak valid.' });
  const attendanceDate = new Date(`${dateResult.data}T00:00:00.000Z`);
  const schoolClass = await prisma.schoolClass.findFirst({
    where: { id: classId, ...homeroomClassWhere(req.user!.id) },
    include: { students: { where: { isActive: true }, orderBy: { fullName: 'asc' } } },
  });
  if (!schoolClass) return res.status(403).json({ error: 'Absensi harian hanya dapat dikelola oleh Wali Kelas kelas ini.' });
  const session = await prisma.attendanceSession.findUnique({
    where: { classId_attendanceDate_attendanceType_sessionLabel: { classId, attendanceDate, attendanceType: 'daily', sessionLabel } },
    include: { records: { select: { studentId: true, status: true, notes: true } } },
  });
  const recordsByStudent = new Map(session?.records.map((record) => [record.studentId, record]) || []);
  res.json({ attendanceType: 'daily', classId, attendanceDate: dateResult.data, sessionLabel, sessionId: session?.id || null, students: schoolClass.students.map((student) => ({ ...student, attendance: recordsByStudent.get(student.id) || null })) });
});

guruRouter.put('/attendance', async (req: AuthRequest, res) => {
  const schema = z.object({
    classId: z.number().int().positive(),
    attendanceDate: dateOnlySchema,
    sessionLabel: z.string().trim().min(1).max(100).default('Harian'),
    records: recordsSchema,
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Data absensi tidak valid.', details: parsed.error.issues });
  const { classId, attendanceDate: dateText, sessionLabel, records } = parsed.data;
  const dateCheck = parseAttendanceDate(dateText);
  if ('error' in dateCheck) return res.status(400).json({ error: dateCheck.error });
  const attendanceDate = dateCheck.date;
  const schoolClass = await prisma.schoolClass.findFirst({
    where: { id: classId, ...homeroomClassWhere(req.user!.id) },
    include: { students: { where: { isActive: true }, select: { id: true } } },
  });
  if (!schoolClass) return res.status(403).json({ error: 'Absensi harian hanya dapat dikelola oleh Wali Kelas kelas ini.' });
  const rosterError = validateRoster(records, schoolClass.students.map((student) => student.id));
  if (rosterError) return res.status(400).json({ error: rosterError });

  const session = await prisma.$transaction(async (tx) => {
    const savedSession = await tx.attendanceSession.upsert({
      where: { classId_attendanceDate_attendanceType_sessionLabel: { classId, attendanceDate, attendanceType: 'daily', sessionLabel } },
      create: { classId, attendanceDate, attendanceType: 'daily', sessionLabel, recordedById: req.user!.id },
      update: { recordedById: req.user!.id },
    });
    await tx.attendanceRecord.deleteMany({ where: { attendanceSessionId: savedSession.id } });
    await tx.attendanceRecord.createMany({ data: records.map((record) => ({ attendanceSessionId: savedSession.id, studentId: record.studentId, status: record.status, notes: record.notes || null })) });
    return savedSession;
  });
  res.json({ message: 'Absensi harian berhasil disimpan.', sessionId: session.id });
});

// --- Absensi mata pelajaran (berdasarkan jadwal mengajar) ---
async function loadTeachableSchedule(userId: number, scheduleId: number) {
  return prisma.teacherSchedule.findFirst({
    where: { id: scheduleId, ...teachableScheduleWhere(userId) },
    select: { ...scheduleSummarySelect, schoolClass: { select: { id: true, className: true, academicYear: true, students: { where: { isActive: true }, orderBy: { fullName: 'asc' } } } } },
  });
}

function subjectSessionLabel(schedule: { id: number; title: string; subject: { name: string } | null }) {
  return `${(schedule.subject?.name || schedule.title).slice(0, 85)} #${schedule.id}`;
}

guruRouter.get('/attendance/subject', async (req: AuthRequest, res) => {
  const scheduleId = Number(req.query.scheduleId);
  const dateResult = dateOnlySchema.safeParse(req.query.date);
  if (!Number.isInteger(scheduleId) || scheduleId < 1 || !dateResult.success) return res.status(400).json({ error: 'Jadwal atau tanggal tidak valid.' });
  const schedule = await loadTeachableSchedule(req.user!.id, scheduleId);
  if (!schedule || !schedule.schoolClass) return res.status(403).json({ error: 'Jadwal ini bukan jadwal mengajar Anda.' });
  const attendanceDate = new Date(`${dateResult.data}T00:00:00.000Z`);
  const dayError = scheduleDateError(schedule, attendanceDate);
  const session = await prisma.attendanceSession.findUnique({
    where: { scheduleId_attendanceDate: { scheduleId, attendanceDate } },
    include: { records: { select: { studentId: true, status: true, notes: true } } },
  });
  const recordsByStudent = new Map(session?.records.map((record) => [record.studentId, record]) || []);
  const { students, ...classInfo } = schedule.schoolClass;
  res.json({
    attendanceType: 'subject',
    scheduleId,
    classId: classInfo.id,
    attendanceDate: dateResult.data,
    dayMismatch: dayError,
    sessionId: session?.id || null,
    schedule: { ...schedule, schoolClass: classInfo },
    students: students.map((student) => ({ ...student, attendance: recordsByStudent.get(student.id) || null })),
  });
});

guruRouter.put('/attendance/subject', async (req: AuthRequest, res) => {
  const schema = z.object({ scheduleId: z.number().int().positive(), attendanceDate: dateOnlySchema, records: recordsSchema });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Data absensi tidak valid.', details: parsed.error.issues });
  const { scheduleId, attendanceDate: dateText, records } = parsed.data;
  const dateCheck = parseAttendanceDate(dateText);
  if ('error' in dateCheck) return res.status(400).json({ error: dateCheck.error });
  const attendanceDate = dateCheck.date;
  const schedule = await loadTeachableSchedule(req.user!.id, scheduleId);
  if (!schedule || !schedule.schoolClass) return res.status(403).json({ error: 'Anda hanya dapat mengisi absensi pada jadwal mengajar Anda sendiri.' });
  const dayError = scheduleDateError(schedule, attendanceDate);
  if (dayError) return res.status(400).json({ error: dayError });
  const rosterError = validateRoster(records, schedule.schoolClass.students.map((student) => student.id));
  if (rosterError) return res.status(400).json({ error: rosterError });

  const session = await prisma.$transaction(async (tx) => {
    const savedSession = await tx.attendanceSession.upsert({
      where: { scheduleId_attendanceDate: { scheduleId, attendanceDate } },
      create: {
        classId: schedule.schoolClass!.id,
        attendanceDate,
        attendanceType: 'subject',
        scheduleId,
        subjectId: schedule.subject?.id ?? null,
        sessionLabel: subjectSessionLabel(schedule),
        recordedById: req.user!.id,
      },
      update: { recordedById: req.user!.id },
    });
    // Hanya catatan milik sesi mapel ini yang diganti; sesi harian Wali Kelas tidak tersentuh.
    await tx.attendanceRecord.deleteMany({ where: { attendanceSessionId: savedSession.id } });
    await tx.attendanceRecord.createMany({ data: records.map((record) => ({ attendanceSessionId: savedSession.id, studentId: record.studentId, status: record.status, notes: record.notes || null })) });
    return savedSession;
  });
  res.json({ message: 'Absensi mata pelajaran berhasil disimpan.', sessionId: session.id });
});

// --- Rekap & riwayat (terpisah per jenis absensi) ---
type ReportScope = { sessionWhere: Record<string, unknown>; classIds: number[] } | { error: string; status: number };

async function resolveReportScope(userId: number, query: Record<string, unknown>): Promise<ReportScope> {
  const type = query.type === undefined ? 'daily' : query.type;
  if (type !== 'daily' && type !== 'subject') return { error: 'Jenis absensi tidak valid.', status: 400 };
  const optionalId = (value: unknown) => (value === undefined || value === 'all' || value === '' ? null : z.coerce.number().int().positive().safeParse(value));
  const classIdResult = optionalId(query.classId);
  const scheduleIdResult = optionalId(query.scheduleId);
  const subjectIdResult = optionalId(query.subjectId);
  if ([classIdResult, scheduleIdResult, subjectIdResult].some((result) => result !== null && !result.success)) return { error: 'Filter rekap tidak valid.', status: 400 };
  const classId = classIdResult?.success ? classIdResult.data : null;
  const scheduleId = scheduleIdResult?.success ? scheduleIdResult.data : null;
  const subjectId = subjectIdResult?.success ? subjectIdResult.data : null;

  if (type === 'daily') {
    const classes = await prisma.schoolClass.findMany({ where: homeroomClassWhere(userId), select: { id: true } });
    const allowed = classes.map((item) => item.id);
    if (classId !== null && !allowed.includes(classId)) return { error: 'Rekap harian hanya tersedia untuk kelas perwalian Anda.', status: 403 };
    const classIds = classId !== null ? [classId] : allowed;
    return { classIds, sessionWhere: { attendanceType: 'daily', classId: { in: classIds } } };
  }

  const schedules = await prisma.teacherSchedule.findMany({ where: teachableScheduleWhere(userId), select: { id: true, classId: true, subjectId: true } });
  if (scheduleId !== null && !schedules.some((item) => item.id === scheduleId)) return { error: 'Jadwal tersebut bukan jadwal mengajar Anda.', status: 403 };
  if (classId !== null && !schedules.some((item) => item.classId === classId)) return { error: 'Anda tidak mengajar mata pelajaran di kelas tersebut.', status: 403 };
  const filtered = schedules.filter((item) => (scheduleId === null || item.id === scheduleId) && (classId === null || item.classId === classId) && (subjectId === null || item.subjectId === subjectId));
  const classIds = [...new Set(filtered.map((item) => item.classId!))];
  // Sesi yang pernah dicatat guru ini tetap terlihat walau jadwalnya sudah dihapus Operator.
  const orphanFilter = scheduleId === null ? [{ scheduleId: null, recordedById: userId, ...(classId !== null ? { classId } : {}), ...(subjectId !== null ? { subjectId } : {}) }] : [];
  return { classIds, sessionWhere: { attendanceType: 'subject', OR: [{ scheduleId: { in: filtered.map((item) => item.id) } }, ...orphanFilter] } };
}

guruRouter.get('/attendance/report', async (req: AuthRequest, res) => {
  const periodResult = z.enum(['daily', 'weekly', 'monthly']).safeParse(req.query.period);
  // Untuk rekap bulanan, month=YYYY-MM memilih bulan/tahun secara eksplisit (riwayat bulan sebelumnya).
  const monthParam = typeof req.query.month === 'string' ? req.query.month : undefined;
  if (monthParam !== undefined && !monthSchema.safeParse(monthParam).success) return res.status(400).json({ error: 'Format bulan tidak valid (YYYY-MM).' });
  const dateResult = dateOnlySchema.safeParse(monthParam ? `${monthParam}-01` : req.query.date);
  if (!periodResult.success || !dateResult.success) return res.status(400).json({ error: 'Periode atau tanggal rekap tidak valid.' });
  const scope = await resolveReportScope(req.user!.id, req.query);
  if ('error' in scope) return res.status(scope.status).json({ error: scope.error });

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

  const classes = scope.classIds.length ? await prisma.schoolClass.findMany({
    where: { id: { in: scope.classIds } },
    select: { id: true, className: true, students: { where: { isActive: true }, select: { id: true, fullName: true, studentNumber: true } } },
  }) : [];
  const students: { id: number; fullName: string; studentNumber: string | null; classId: number; className: string; isActive?: boolean }[] =
    classes.flatMap((schoolClass) => schoolClass.students.map((student) => ({ ...student, classId: schoolClass.id, className: schoolClass.className })));
  const sessions = await prisma.attendanceSession.findMany({
    where: { ...scope.sessionWhere, attendanceDate: { gte: from, lt: to } },
    include: {
      schoolClass: { select: { id: true, className: true } },
      schedule: { select: { id: true, title: true, dayOfWeek: true, startTime: true, endTime: true } },
      subject: { select: { id: true, name: true } },
      recordedBy: { select: { id: true, name: true } },
      records: { select: { status: true, student: { select: { id: true, fullName: true, studentNumber: true } } } },
    },
    orderBy: [{ attendanceDate: 'asc' }, { sessionLabel: 'asc' }],
  });
  // Siswa nonaktif tetap muncul bila punya catatan pada periode ini (riwayat tidak hilang).
  const knownIds = new Set(students.map((student) => student.id));
  for (const session of sessions) {
    for (const record of session.records) {
      if (knownIds.has(record.student.id)) continue;
      knownIds.add(record.student.id);
      students.push({ ...record.student, classId: session.schoolClass.id, className: session.schoolClass.className, isActive: false });
    }
  }
  res.json({ type: req.query.type === 'subject' ? 'subject' : 'daily', period: periodResult.data, from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10), students, sessions });
});

// Daftar bulan yang memiliki riwayat absensi (sesuai jenis & filter) untuk pemilih Bulan/Tahun.
guruRouter.get('/attendance/months', async (req: AuthRequest, res) => {
  const scope = await resolveReportScope(req.user!.id, req.query);
  if ('error' in scope) return res.status(scope.status).json({ error: scope.error });
  const sessions = await prisma.attendanceSession.findMany({
    where: scope.sessionWhere,
    select: { attendanceDate: true, _count: { select: { records: true } } },
  });
  const byMonth = new Map<string, { month: string; sessions: number; records: number }>();
  for (const session of sessions) {
    const month = session.attendanceDate.toISOString().slice(0, 7);
    const entry = byMonth.get(month) || { month, sessions: 0, records: 0 };
    entry.sessions += 1;
    entry.records += session._count.records;
    byMonth.set(month, entry);
  }
  res.json([...byMonth.values()].sort((a, b) => b.month.localeCompare(a.month)));
});
