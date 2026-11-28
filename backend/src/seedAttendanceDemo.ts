import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { PrismaClient } from '@prisma/client';

const adapter = new PrismaMariaDb({ host: 'localhost', port: 3306, user: 'root', password: '', database: 'capsgo' });
const prisma = new PrismaClient({ adapter });

async function main() {
  const academicYear = '2026/2027';
  const className = 'Kelas 4A (Demo Absensi)';
  const existingClass = await prisma.schoolClass.findFirst({ where: { className, academicYear } });
  const schoolClass = existingClass || await prisma.schoolClass.create({ data: { className, gradeLevel: 4, academicYear } });

  for (let index = 1; index <= 30; index += 1) {
    const studentNumber = `DEMO-4A-${String(index).padStart(3, '0')}`;
    const exists = await prisma.student.findFirst({ where: { classId: schoolClass.id, studentNumber } });
    if (!exists) {
      await prisma.student.create({ data: { classId: schoolClass.id, studentNumber, fullName: `Siswa Contoh ${String(index).padStart(2, '0')}` } });
    }
  }

  const demoTeacher = await prisma.user.findFirst({ where: { username: 'guru_budi', role: 'guru', isActive: true } })
    || await prisma.user.findFirst({ where: { role: 'guru', isActive: true }, orderBy: { id: 'asc' } });
  if (demoTeacher) {
    await prisma.teachingAssignment.upsert({
      where: { teacherUserId_classId_academicYear: { teacherUserId: demoTeacher.id, classId: schoolClass.id, academicYear } },
      update: {},
      create: { teacherUserId: demoTeacher.id, classId: schoolClass.id, academicYear },
    });
  }

  const count = await prisma.student.count({ where: { classId: schoolClass.id, isActive: true } });
  console.log(`Demo absensi siap: ${schoolClass.className} (${academicYear}), ${count} siswa${demoTeacher ? `; ditugaskan ke ${demoTeacher.username}` : '; tugaskan Guru melalui Portal Operator'}.`);
}

main().catch((error) => { console.error(error); process.exitCode = 1; }).finally(() => prisma.$disconnect());
