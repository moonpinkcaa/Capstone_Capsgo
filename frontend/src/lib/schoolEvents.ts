export type SchoolEventItem = {
  id: number | string;
  title: string;
  slug: string;
  description: string;
  startDate?: string;
  endDate?: string;
  location?: string;
  imagePath: string;
};

export const fallbackSchoolEvents: SchoolEventItem[] = [
  {
    id: 'kerja-bakti-jumat-bersih',
    title: 'Kerja Bakti Membersihkan Lingkungan Sekolah',
    slug: 'kerja-bakti-membersihkan-lingkungan-sekolah',
    description: 'Kegiatan Jumat Bersih bersama guru dan siswa untuk menjaga kebersihan ruang kelas, halaman, serta taman sekolah agar tetap nyaman, sehat, dan asri.',
    startDate: '2026-11-20T00:00:00.000Z',
    endDate: '2026-11-20T00:00:00.000Z',
    location: 'Lingkungan SD 003 Loa Janan Ilir',
    imagePath: '/bg_halamanawal/sekolah.jpeg',
  },
  {
    id: 'upacara-dan-pembiasaan-pagi',
    title: 'Upacara Bendera & Pembiasaan Karakter Siswa',
    slug: 'upacara-dan-pembiasaan-pagi',
    description: 'Pembiasaan kedisiplinan, cinta tanah air, dan kebersamaan siswa setiap hari Senin di halaman sekolah.',
    startDate: '2026-11-16T00:00:00.000Z',
    endDate: '2026-11-16T00:00:00.000Z',
    location: 'Lapangan Upacara Sekolah',
    imagePath: '/bg_halamanawal/siswa.jpeg',
  },
  {
    id: 'kebersamaan-guru-tenaga-pendidik',
    title: 'Kebersamaan Guru & Tenaga Kependidikan',
    slug: 'kebersamaan-guru-tenaga-pendidik',
    description: 'Kegiatan kolaborasi dan kekompakan guru dalam mempersiapkan program pembelajaran dan layanan siswa.',
    startDate: '2026-11-10T00:00:00.000Z',
    endDate: '2026-11-10T00:00:00.000Z',
    location: 'Halaman SD 003 Loa Janan Ilir',
    imagePath: '/bg_halamanawal/guru.jpeg',
  },
  {
    id: 'senam-dan-olahraga-bersama',
    title: 'Olahraga & Senam Pagi Bersama',
    slug: 'senam-dan-olahraga-bersama',
    description: 'Menjaga kebugaran jasmani dan semangat belajar siswa melalui aktivitas olahraga pagi di lapangan sekolah.',
    startDate: '2026-11-06T00:00:00.000Z',
    endDate: '2026-11-06T00:00:00.000Z',
    location: 'Lapangan Sekolah',
    imagePath: '/fasilitas%20sekolah/LAPANGAN_sekolah.jpg',
  },
  {
    id: 'kegiatan-literasi-dan-aula',
    title: 'Pembelajaran & Pertemuan di Aula Sekolah',
    slug: 'kegiatan-literasi-dan-aula',
    description: 'Pemanfaatan ruang aula sekolah untuk kegiatan bersama, pembinaan siswa, serta agenda sekolah.',
    startDate: '2026-11-02T00:00:00.000Z',
    endDate: '2026-11-02T00:00:00.000Z',
    location: 'Aula Sekolah',
    imagePath: '/fasilitas%20sekolah/aula_sekolah.jpg',
  },
];
