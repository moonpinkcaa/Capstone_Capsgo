export type SchoolAchievement = {
  id: number;
  title: string;
  studentDisplayName: string;
  category: string;
  level: string;
  imagePath: string;
};

export const schoolAchievements: SchoolAchievement[] = [
  {
    id: -1,
    title: 'Koleksi Piala dan Prestasi Sekolah',
    studentDisplayName: 'Siswa SDN 003 Loa Janan Ilir',
    category: 'Prestasi sekolah',
    level: 'Sekolah',
    imagePath: '/prestasi/piala_prestasi.jpeg',
  },
  {
    id: -2,
    title: 'Finalis Duta Anak Samarinda',
    studentDisplayName: 'Rania Mihrimah',
    category: 'Duta Anak',
    level: 'Kota',
    imagePath: '/prestasi/Prestasi_duta_Anak_rania.jpeg',
  },
  {
    id: -3,
    title: 'Murid Terbaik 1',
    studentDisplayName: 'Rayhan',
    category: 'Akademik',
    level: 'Sekolah',
    imagePath: '/prestasi/prestasi_murid_terbaik_1_rayhan.jpeg',
  },
  {
    id: -4,
    title: 'Murid Terbaik 2',
    studentDisplayName: 'Ajeng',
    category: 'Akademik',
    level: 'Sekolah',
    imagePath: '/prestasi/prestasi_murid_terbaik_2_ajeng.jpeg',
  },
  {
    id: -5,
    title: 'Murid Terbaik 2',
    studentDisplayName: 'Rino',
    category: 'Akademik',
    level: 'Sekolah',
    imagePath: '/prestasi/prestasi_murid_terbaik_2_rino.jpeg',
  },
  {
    id: -6,
    title: 'Prestasi Pesta Siaga Pramuka',
    studentDisplayName: 'Regu Pramuka SDN 003 Loa Janan Ilir',
    category: 'Pramuka',
    level: 'Kecamatan',
    imagePath: '/prestasi/Prestasi_pramuka.jpeg',
  },
];
