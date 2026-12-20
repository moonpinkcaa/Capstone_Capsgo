/**
 * Data dummy jadwal guru untuk menguji pemisahan absensi Wali Kelas vs Guru Mata Pelajaran.
 *
 *  A. Guru Nisu (akun "anisuy")  — Wali Kelas 3A: absensi harian 3A + jadwal tematik di 3A.
 *  B. Guru Syafira (akun "syafira") — Guru Mapel Pendidikan Agama Islam di 3A, 6B, dan 5A.
 *
 * Aman dijalankan berulang (idempoten):
 *  - Master mapel dibuat bila belum ada.
 *  - Jadwal yang sudah ada (guru + kelas + hari + jam mulai sama) hanya ditautkan ke mapel, tidak diduplikasi.
 *  - Jadwal yang bentrok dengan jadwal lain dilewati dan dilaporkan.
 *  - Absensi mapel dummy Syafira di 3A hanya dibuat untuk tanggal yang belum diabsen.
 *  - Absensi harian Wali Kelas TIDAK disentuh.
 *
 * Jalankan: npm run seed:teacher-schedules
 */
import 'dotenv/config';
import { randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { AttendanceStatus, WeekDay } from '@prisma/client';
import prisma from './lib/prisma';

const ACADEMIC_YEAR = '2026/2027';
const SUBJECTS = ['Pendidikan Agama Islam', 'Matematika', 'Bahasa Indonesia', 'IPAS', 'Pendidikan Pancasila', 'Seni Budaya', 'PJOK', 'Bahasa Inggris'];
const PAI = 'Pendidikan Agama Islam';

type Slot = { classNames: string[]; subject: string; day: WeekDay; start: string; end: string; room: string };

const NISU_SLOTS: Slot[] = [
  { classNames: ['3a', '3A'], subject: 'Matematika', day: 'Senin', start: '07:30', end: '09:00', room: 'Ruang Kelas 3A' },
  { classNames: ['3a', '3A'], subject: 'Bahasa Indonesia', day: 'Selasa', start: '07:30', end: '09:00', room: 'Ruang Kelas 3A' },
  { classNames: ['3a', '3A'], subject: 'Matematika', day: 'Rabu', start: '07:30', end: '09:00', room: 'Ruang Kelas 3A' },
  { classNames: ['3a', '3A'], subject: 'IPAS', day: 'Kamis', start: '07:30', end: '09:00', room: 'Ruang Kelas 3A' },
  { classNames: ['3a', '3A'], subject: 'Pendidikan Pancasila', day: 'Jumat', start: '07:30', end: '08:40', room: 'Ruang Kelas 3A' },
  { classNames: ['3a', '3A'], subject: 'Seni Budaya', day: 'Sabtu', start: '07:30', end: '09:00', room: 'Ruang Kelas 3A' },
];

const SYAFIRA_SLOTS: Slot[] = [
  { classNames: ['3a', '3A'], subject: PAI, day: 'Selasa', start: '09:15', end: '10:25', room: 'Ruang Kelas 3A' },
  { classNames: ['3a', '3A'], subject: PAI, day: 'Kamis', start: '09:15', end: '10:25', room: 'Ruang Kelas 3A' },
  { classNames: ['6B', '6b'], subject: PAI, day: 'Rabu', start: '07:30', end: '08:40', room: 'Ruang Kelas 6B' },
  { classNames: ['kelas 5A', '5A'], subject: PAI, day: 'Jumat', start: '09:15', end: '10:25', room: 'Ruang Kelas 5A' },
];

const JS_DAY: Record<WeekDay, number> = { Senin: 1, Selasa: 2, Rabu: 3, Kamis: 4, Jumat: 5, Sabtu: 6 };

async function findOrCreateTeacher(usernames: string[], fallback: { name: string; username: string; email: string; teacherType: 'wali_kelas' | 'guru_mapel' }) {
  let user = await prisma.user.findFirst({ where: { username: { in: usernames }, role: 'guru' } });
  if (!user) {
    // Hanya terjadi pada database baru. Kata sandi acak; atur lewat "Tautan reset" di menu Akun Guru.
    user = await prisma.user.create({
      data: { ...fallback, role: 'guru', password: await bcrypt.hash(randomBytes(24).toString('hex'), 10) },
    });
    console.log(`Akun guru "${fallback.username}" dibuat (atur kata sandi lewat Operator > Akun Guru > Tautan reset).`);
  }
  return user;
}

async function ensureAssignment(teacherUserId: number, classId: number, assignmentRole: 'wali_kelas' | 'guru_mapel', subjectName: string | null) {
  await prisma.teachingAssignment.upsert({
    where: { teacherUserId_classId_academicYear: { teacherUserId, classId, academicYear: ACADEMIC_YEAR } },
    update: { assignmentRole, subjectName },
    create: { teacherUserId, classId, academicYear: ACADEMIC_YEAR, assignmentRole, subjectName },
  });
}

async function ensureSlot(teacherUserId: number, slot: Slot, subjectIds: Map<string, number>, teacherLabel: string) {
  const schoolClass = await prisma.schoolClass.findFirst({ where: { className: { in: slot.classNames } } });
  if (!schoolClass) {
    console.log(`  - Lewati ${slot.subject} ${slot.day}: kelas ${slot.classNames[0]} tidak ditemukan.`);
    return null;
  }
  const subjectId = subjectIds.get(slot.subject)!;
  const existing = await prisma.teacherSchedule.findFirst({
    where: { scheduleType: 'teaching', teacherUserId, classId: schoolClass.id, dayOfWeek: slot.day, startTime: slot.start },
  });
  if (existing) {
    if (!existing.subjectId) await prisma.teacherSchedule.update({ where: { id: existing.id }, data: { subjectId } });
    console.log(`  = ${teacherLabel}: ${slot.day} ${slot.start} ${schoolClass.className} sudah ada (#${existing.id}), ditautkan ke mapel ${slot.subject}.`);
    return existing;
  }
  const clash = await prisma.teacherSchedule.findFirst({
    where: {
      scheduleType: 'teaching', dayOfWeek: slot.day, startTime: { lt: slot.end }, endTime: { gt: slot.start },
      OR: [{ classId: schoolClass.id }, { teacherUserId }],
    },
  });
  if (clash) {
    console.log(`  ! ${teacherLabel}: ${slot.day} ${slot.start} ${schoolClass.className} dilewati, bentrok dengan "${clash.title}" (#${clash.id}).`);
    return null;
  }
  const created = await prisma.teacherSchedule.create({
    data: {
      scheduleType: 'teaching', dayOfWeek: slot.day, startTime: slot.start, endTime: slot.end,
      title: slot.subject, subjectId, room: slot.room, classId: schoolClass.id, teacherUserId,
      notes: 'Data dummy jadwal mengajar',
    },
  });
  console.log(`  + ${teacherLabel}: ${slot.day} ${slot.start}-${slot.end} ${slot.subject} di ${schoolClass.className} (#${created.id}).`);
  return created;
}

function subjectStatus(seed: number, index: number): AttendanceStatus {
  const hash = (seed * 53 + index * 29 + 7) % 100;
  if (hash < 88) return 'present';
  if (hash < 93) return 'permission';
  if (hash < 97) return 'sick';
  return 'absent';
}

async function main() {
  // 1. Master mata pelajaran
  const subjectIds = new Map<string, number>();
  for (const name of SUBJECTS) {
    const subject = await prisma.subject.upsert({ where: { name }, update: { isActive: true }, create: { name } });
    subjectIds.set(name, subject.id);
  }
  console.log(`Mata pelajaran siap: ${SUBJECTS.length}.`);

  // 2. Guru
  const nisu = await findOrCreateTeacher(['anisuy', 'nisu'], { name: 'Nisu', username: 'nisu', email: 'nisu@sdn003lji.sch.id', teacherType: 'wali_kelas' });
  let syafira = await findOrCreateTeacher(['syafira', 'syafira '], { name: 'Syafira', username: 'syafira', email: 'syafira@sdn003lji.sch.id', teacherType: 'guru_mapel' });
  // Perbaiki username/nama yang tersimpan dengan spasi di akhir ("syafira ") agar bisa login dengan "syafira".
  if (syafira.username !== syafira.username.trim() || syafira.name !== syafira.name.trim()) {
    const taken = await prisma.user.findFirst({ where: { username: syafira.username.trim(), id: { not: syafira.id } } });
    if (!taken) {
      syafira = await prisma.user.update({ where: { id: syafira.id }, data: { username: syafira.username.trim(), name: syafira.name.trim() } });
      console.log(`Username Syafira dirapikan menjadi "${syafira.username}".`);
    }
  }
  await prisma.user.update({ where: { id: nisu.id }, data: { teacherType: 'wali_kelas' } });
  await prisma.user.update({ where: { id: syafira.id }, data: { teacherType: 'guru_mapel' } });
  await prisma.teacherProfile.updateMany({ where: { userId: nisu.id }, data: { teacherType: 'wali_kelas' } });
  await prisma.teacherProfile.updateMany({ where: { userId: syafira.id }, data: { teacherType: 'guru_mapel' } });

  // 3. Penugasan kelas
  const class3A = await prisma.schoolClass.findFirst({ where: { className: { in: ['3a', '3A'] } } });
  if (!class3A) throw new Error('Kelas 3A tidak ditemukan.');
  await ensureAssignment(nisu.id, class3A.id, 'wali_kelas', null);
  for (const slot of SYAFIRA_SLOTS) {
    const schoolClass = await prisma.schoolClass.findFirst({ where: { className: { in: slot.classNames } } });
    if (schoolClass) await ensureAssignment(syafira.id, schoolClass.id, 'guru_mapel', PAI);
  }

  // 4. Jadwal mengajar
  console.log('Jadwal Nisu (Wali Kelas 3A):');
  for (const slot of NISU_SLOTS) await ensureSlot(nisu.id, slot, subjectIds, 'Nisu');
  console.log('Jadwal Syafira (Guru Mapel PAI):');
  const syafiraSchedules = [];
  for (const slot of SYAFIRA_SLOTS) {
    const schedule = await ensureSlot(syafira.id, slot, subjectIds, 'Syafira');
    if (schedule) syafiraSchedules.push(schedule);
  }

  // 5. Riwayat absensi mapel Syafira di 3A (Nov – 19 Des 2026) — terpisah dari absensi harian.
  const students = await prisma.student.findMany({ where: { classId: class3A.id, isActive: true }, orderBy: { id: 'asc' } });
  let created = 0;
  let skipped = 0;
  for (const schedule of syafiraSchedules.filter((item) => item.classId === class3A.id)) {
    for (let cursor = new Date(Date.UTC(2026, 10, 1)); cursor <= new Date(Date.UTC(2026, 11, 19)); cursor.setUTCDate(cursor.getUTCDate() + 1)) {
      if (cursor.getUTCDay() !== JS_DAY[schedule.dayOfWeek]) continue;
      const attendanceDate = new Date(cursor);
      const exists = await prisma.attendanceSession.findUnique({ where: { scheduleId_attendanceDate: { scheduleId: schedule.id, attendanceDate } }, select: { id: true } });
      if (exists) { skipped += 1; continue; }
      await prisma.attendanceSession.create({
        data: {
          classId: class3A.id,
          attendanceDate,
          attendanceType: 'subject',
          scheduleId: schedule.id,
          subjectId: schedule.subjectId,
          sessionLabel: `${PAI.slice(0, 85)} #${schedule.id}`,
          recordedById: syafira.id,
          notes: 'Data dummy absensi mata pelajaran',
          records: { create: students.map((student, index) => ({ studentId: student.id, status: subjectStatus(attendanceDate.getUTCDate() + schedule.id, index) })) },
        },
      });
      created += 1;
    }
  }
  console.log(`Absensi mapel PAI 3A: ${created} pertemuan dibuat, ${skipped} sudah ada.`);
  console.log(`Selesai. Nisu = "${nisu.username}" (Wali Kelas ${class3A.className}), Syafira = "${syafira.username}" (Guru Mapel ${PAI}).`);
}

main()
  .catch((error) => { console.error(error); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
