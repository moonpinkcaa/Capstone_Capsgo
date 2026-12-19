import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const adapter = new PrismaMariaDb({
  host: 'localhost',
  port: 3306,
  user: 'root',
  password: '',
  database: 'capsgo',
});

const prisma = new PrismaClient({ adapter });

const VISION =
  'Terwujudnya siswa yang cerdas, terampil, berkarakter, berakhlak, serta berwawasan lingkungan dengan berlandaskan iman dan taqwa.';

const MISSION = [
  '1. Menyelenggarakan pembelajaran secara efektif untuk meningkatkan potensi dan prestasi akademik siswa.',
  '2. Meningkatkan pengembangan diri untuk membentuk peserta didik yang berkarakter menjadi insan yang berbudaya, berbudi pekerti luhur, berakhlak mulia, dan bertaqwa kepada Allah Tuhan Yang Maha Esa.',
  '3. Meningkatkan prestasi akademik dan nonakademik, serta meningkatkan kompetensi tenaga pendidik dan kependidikan.',
  '4. Meningkatkan mutu kelulusan yang berprestasi.',
  '5. Meningkatkan kerja sama dengan orang tua, alumni, masyarakat, dan instansi di lingkungan sekolah.',
  '6. Meningkatkan kompetensi peserta didik agar lebih kreatif dan inovatif untuk menuju persaingan yang semakin kompetitif.',
  '7. Mengembangkan potensi sekolah agar memiliki kepedulian memelihara dan melestarikan lingkungan hidup secara berkesinambungan.',
  '8. Terciptanya sekolah yang ramah anak, bersih, indah, sehat, dan asri.',
].join('\n');

async function main() {
  const hashedPassword = await bcrypt.hash('password123', 10);

  await prisma.user.upsert({
    where: { email: 'operator@sdn003samarinda.sch.id' },
    update: {},
    create: {
      name: 'Operator SDN 003',
      email: 'operator@sdn003samarinda.sch.id',
      username: 'operator',
      password: hashedPassword,
      role: 'operator',
      isActive: true,
    },
  });

  const guruBudi = await prisma.user.upsert({
    where: { email: 'guru@sdn003samarinda.sch.id' },
    update: {},
    create: {
      name: 'Budi Santoso, S.Pd',
      email: 'guru@sdn003samarinda.sch.id',
      username: 'guru_budi',
      password: hashedPassword,
      role: 'guru',
      teacherType: 'wali_kelas',
      isActive: true,
    },
  });

  const scheduleCount = await prisma.teacherSchedule.count();
  if (scheduleCount === 0) {
    await prisma.teacherSchedule.createMany({
      data: [
        {
          scheduleType: 'teaching',
          dayOfWeek: 'Senin',
          startTime: '07:30',
          endTime: '09:00',
          title: 'Matematika & Tematik',
          room: 'Ruang Kelas 4A',
          teacherUserId: guruBudi.id,
          targetAllTeachers: false,
          notes: 'Jadwal mengajar rutin pagi',
        },
        {
          scheduleType: 'meeting',
          dayOfWeek: 'Sabtu',
          startTime: '09:00',
          endTime: '11:00',
          title: 'Rapat Guru & Evaluasi Pembelajaran Mingguan',
          room: 'Ruang Guru',
          targetAllTeachers: true,
          notes: 'Wajib dihadiri seluruh Wali Kelas dan Guru Mata Pelajaran.',
        },
      ],
    });
  }

  await prisma.schoolProfile.upsert({
    where: { id: 1 },
    update: {
      schoolName: 'SD 003 Loa Janan Ilir',
      shortDescription: 'Sekolah Dasar Negeri 003 Loa Janan Ilir (Akreditasi B)',
      vision: VISION,
      mission: MISSION,
      address: 'Jl. KH. Harun Nafsi Gg. Hadiah, Rapak Dalam, Kec. Loa Janan Ilir, Kota Samarinda, Kalimantan Timur (Kode Pos 75132)',
      publicPhone: '082251798375',
      publicEmail: 'sdnlji03@gmail.com',
    },
    create: {
      schoolName: 'SD 003 Loa Janan Ilir',
      shortDescription: 'Sekolah Dasar Negeri 003 Loa Janan Ilir (Akreditasi B)',
      vision: VISION,
      mission: MISSION,
      address: 'Jl. KH. Harun Nafsi Gg. Hadiah, Rapak Dalam, Kec. Loa Janan Ilir, Kota Samarinda, Kalimantan Timur (Kode Pos 75132)',
      publicPhone: '082251798375',
      publicEmail: 'sdnlji03@gmail.com',
    },
  });

  await prisma.schoolEvent.upsert({
    where: { slug: 'kerja-bakti-membersihkan-lingkungan-sekolah' },
    update: {},
    create: {
      title: 'Kerja Bakti Membersihkan Lingkungan Sekolah',
      slug: 'kerja-bakti-membersihkan-lingkungan-sekolah',
      description:
        'Kegiatan Jumat Bersih bersama guru dan siswa untuk menjaga kebersihan ruang kelas, halaman, serta taman sekolah agar tetap nyaman, sehat, dan asri.',
      eventDate: new Date('2026-11-20T00:00:00.000Z'),
      startDate: new Date('2026-11-20T00:00:00.000Z'),
      endDate: new Date('2026-11-20T00:00:00.000Z'),
      location: 'Lingkungan SD 003 Loa Janan Ilir',
      imagePath: '/bg_halamanawal/sekolah.jpeg',
      publicationStatus: 'published',
    },
  });

  console.log('Seed completed');
}

main().catch(console.error).finally(() => prisma.$disconnect());
