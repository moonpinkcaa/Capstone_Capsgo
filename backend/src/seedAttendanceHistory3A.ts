/**
 * Data dummy riwayat absensi 2 bulan (Oktober & November 2026) untuk kelas 3A.
 *
 * Berbeda dengan seedAttendance3A.ts, seeder ini TIDAK menimpa sesi yang sudah ada:
 * bila tanggal tersebut sudah pernah diabsen (oleh guru atau seeder lain), tanggal itu
 * dilewati. Ini sekaligus menjadi bukti bahwa input bulan baru tidak menghapus data lama.
 *
 * Jalankan: npm run seed:attendance-history
 */
import 'dotenv/config';
import { AttendanceStatus } from '@prisma/client';
import prisma from './lib/prisma';

const MONTHS = [
  { year: 2026, month: 10 },
  { year: 2026, month: 11 },
];

function chooseStatus(seed: number, studentIndex: number): AttendanceStatus {
  const hash = (seed * 37 + studentIndex * 13 + seed * studentIndex) % 100;
  if (hash < 85) return 'present';
  if (hash < 92) return 'permission';
  if (hash < 97) return 'sick';
  return 'absent';
}

async function main() {
  const schoolClass = await prisma.schoolClass.findFirst({
    where: { className: { in: ['3a', '3A', 'Kelas 3A', 'Kelas 3 A'] } },
    include: { teachingAssignments: { orderBy: { id: 'asc' } } },
  });
  if (!schoolClass) throw new Error('Kelas 3A tidak ditemukan. Buat kelas melalui Portal Operator terlebih dahulu.');

  const students = await prisma.student.findMany({ where: { classId: schoolClass.id, isActive: true }, orderBy: { id: 'asc' } });
  if (!students.length) throw new Error('Kelas 3A belum memiliki siswa aktif.');

  const recorderId = schoolClass.teachingAssignments[0]?.teacherUserId
    ?? (await prisma.user.findFirst({ where: { role: 'guru', isActive: true }, orderBy: { id: 'asc' } }))?.id;
  if (!recorderId) throw new Error('Tidak ada akun guru aktif untuk dicatat sebagai pengisi absensi.');

  for (const { year, month } of MONTHS) {
    let created = 0;
    let skipped = 0;
    const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
    for (let day = 1; day <= daysInMonth; day += 1) {
      const attendanceDate = new Date(Date.UTC(year, month - 1, day));
      if (attendanceDate.getUTCDay() === 0) continue; // Minggu libur

      const existing = await prisma.attendanceSession.findUnique({
        where: { classId_attendanceDate_attendanceType_sessionLabel: { classId: schoolClass.id, attendanceDate, attendanceType: 'daily', sessionLabel: 'Harian' } },
        select: { id: true },
      });
      if (existing) { skipped += 1; continue; }

      await prisma.attendanceSession.create({
        data: {
          classId: schoolClass.id,
          attendanceDate,
          sessionLabel: 'Harian',
          recordedById: recorderId,
          notes: 'Data dummy riwayat absensi',
          records: {
            create: students.map((student, index) => ({ studentId: student.id, status: chooseStatus(month * 31 + day, index) })),
          },
        },
      });
      created += 1;
    }
    console.log(`${year}-${String(month).padStart(2, '0')}: ${created} sesi baru dibuat, ${skipped} sesi yang sudah ada dibiarkan (tidak ditimpa).`);
  }
  console.log(`Selesai: kelas "${schoolClass.className}" (${students.length} siswa aktif).`);
}

main()
  .catch((error) => { console.error(error); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
