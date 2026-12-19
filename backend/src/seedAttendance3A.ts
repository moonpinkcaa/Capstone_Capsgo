import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { PrismaClient, AttendanceStatus } from '@prisma/client';

const adapter = new PrismaMariaDb({
  host: 'localhost',
  port: 3306,
  user: 'root',
  password: '',
  database: 'capsgo',
});
const prisma = new PrismaClient({ adapter });

const EXTRA_STUDENTS = [
  { fullName: 'Ahmad Fauzan', studentNumber: '3A-004' },
  { fullName: 'Aisyah Putri Rahma', studentNumber: '3A-005' },
  { fullName: 'Alif Pratama', studentNumber: '3A-006' },
  { fullName: 'Anindita Zahra', studentNumber: '3A-007' },
  { fullName: 'Bagas Saputra', studentNumber: '3A-008' },
  { fullName: 'Citra Lestari', studentNumber: '3A-009' },
  { fullName: 'Daffa Ramadhan', studentNumber: '3A-010' },
  { fullName: 'Fadhil Hakim', studentNumber: '3A-011' },
  { fullName: 'Keisha Azzahra', studentNumber: '3A-012' },
  { fullName: 'Muhammad Rizky', studentNumber: '3A-013' },
  { fullName: 'Nabila Khairunnisa', studentNumber: '3A-014' },
  { fullName: 'Rafiandra Putra', studentNumber: '3A-015' },
];

function chooseStatus(dayIndex: number, studentIndex: number): AttendanceStatus {
  // Deterministic realistic distribution across 1 month:
  // ~85% present, ~6% permission, ~5% sick, ~4% absent
  // Make student index 1 and 4 have 4+ absent days to showcase the "Perlu perhatian" flag
  if (studentIndex === 1 && [2, 6, 11, 16, 21].includes(dayIndex)) return 'absent';
  if (studentIndex === 4 && [4, 9, 14, 19].includes(dayIndex)) return 'absent';

  const hash = (dayIndex * 31 + studentIndex * 17) % 100;
  if (hash < 84) return 'present';
  if (hash < 91) return 'permission';
  if (hash < 96) return 'sick';
  return 'absent';
}

async function main() {
  const schoolClass =
    (await prisma.schoolClass.findFirst({
      where: {
        OR: [{ className: '3a' }, { className: '3A' }, { className: 'Kelas 3A' }, { className: 'Kelas 3 A' }],
      },
      include: { teachingAssignments: true },
    })) ||
    (await prisma.schoolClass.create({
      data: { className: 'Kelas 3A', gradeLevel: 3, academicYear: '2026/2027' },
      include: { teachingAssignments: true },
    }));

  // Ensure at least 15 active students (preserving existing budi, delpan, rifa)
  for (const extra of EXTRA_STUDENTS) {
    const exists = await prisma.student.findFirst({
      where: { classId: schoolClass.id, fullName: extra.fullName },
    });
    if (!exists) {
      await prisma.student.create({
        data: {
          classId: schoolClass.id,
          fullName: extra.fullName,
          studentNumber: extra.studentNumber,
          isActive: true,
        },
      });
    }
  }

  const students = await prisma.student.findMany({
    where: { classId: schoolClass.id, isActive: true },
    orderBy: { id: 'asc' },
  });

  // Determine teacher recorder (prefer assigned teacher such as anisuy)
  const recorderId =
    schoolClass.teachingAssignments[0]?.teacherUserId ||
    (await prisma.user.findFirst({ where: { username: 'anisuy', role: 'guru', isActive: true } }))?.id ||
    (await prisma.user.findFirst({ where: { role: 'guru', isActive: true }, orderBy: { id: 'asc' } }))?.id;

  if (!recorderId) {
    throw new Error('Tidak ditemukan akun guru aktif untuk mencatat absensi.');
  }

  // Generate 1 full month of school days (Mon-Sat) from 2026-11-18 to 2026-12-18
  const start = new Date('2026-11-18T00:00:00.000Z');
  const end = new Date('2026-12-18T00:00:00.000Z');
  let createdSessions = 0;
  let dayCounter = 0;

  for (const cursor = new Date(start); cursor <= end; cursor.setUTCDate(cursor.getUTCDate() + 1)) {
    const dow = cursor.getUTCDay();
    if (dow === 0) continue; // skip Sunday

    const attendanceDate = new Date(cursor);
    const session = await prisma.attendanceSession.upsert({
      where: {
        classId_attendanceDate_sessionLabel: {
          classId: schoolClass.id,
          attendanceDate,
          sessionLabel: 'Harian',
        },
      },
      create: {
        classId: schoolClass.id,
        attendanceDate,
        sessionLabel: 'Harian',
        recordedById: recorderId,
      },
      update: {
        recordedById: recorderId,
      },
    });

    await prisma.attendanceRecord.deleteMany({ where: { attendanceSessionId: session.id } });
    await prisma.attendanceRecord.createMany({
      data: students.map((student, studentIdx) => ({
        attendanceSessionId: session.id,
        studentId: student.id,
        status: chooseStatus(dayCounter, studentIdx),
      })),
    });

    createdSessions += 1;
    dayCounter += 1;
  }

  console.log(
    `Dummy absensi 1 bulan selesai: kelas "${schoolClass.className}" (${students.length} siswa, ${createdSessions} hari efektif, 2026-11-18 s.d. 2026-12-18).`,
  );
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
