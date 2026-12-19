export const SCHOOL_INFO = {
  name: 'SD 003 Loa Janan Ilir',
  shortName: 'SD 003',
  subName: 'Loa Janan Ilir',
  accreditation: 'B',
  address: 'Jl. KH. Harun Nafsi Gg. Hadiah, Rapak Dalam, Kec. Loa Janan Ilir, Kota Samarinda, Kalimantan Timur (Kode Pos 75132)',
  mapQuery: 'SDN 003 Loa Janan Ilir, Jl. KH. Harun Nafsi Gg. Hadiah, Rapak Dalam, Kec. Loa Janan Ilir, Kota Samarinda, Kalimantan Timur 75132',
  phone: '082251798375',
  email: 'sdnlji03@gmail.com',
  instagramHandle: '@sdn003_lji',
  instagramUrl: 'https://www.instagram.com/sdn003_lji/',
  serviceHours: "Senin - Jum'at, 08.00 - 15.00 WIB",
  vision: 'Terwujudnya siswa yang cerdas, terampil, berkarakter, berakhlak, serta berwawasan lingkungan dengan berlandaskan iman dan taqwa.',
  mission: [
    '1. Menyelenggarakan pembelajaran secara efektif untuk meningkatkan potensi dan prestasi akademik siswa.',
    '2. Meningkatkan pengembangan diri untuk membentuk peserta didik yang berkarakter menjadi insan yang berbudaya, berbudi pekerti luhur, berakhlak mulia, dan bertaqwa kepada Allah Tuhan Yang Maha Esa.',
    '3. Meningkatkan prestasi akademik dan nonakademik, serta meningkatkan kompetensi tenaga pendidik dan kependidikan.',
    '4. Meningkatkan mutu kelulusan yang berprestasi.',
    '5. Meningkatkan kerja sama dengan orang tua, alumni, masyarakat, dan instansi di lingkungan sekolah.',
    '6. Meningkatkan kompetensi peserta didik agar lebih kreatif dan inovatif untuk menuju persaingan yang semakin kompetitif.',
    '7. Mengembangkan potensi sekolah agar memiliki kepedulian memelihara dan melestarikan lingkungan hidup secara berkesinambungan.',
    '8. Terciptanya sekolah yang ramah anak, bersih, indah, sehat, dan asri.',
  ].join('\n'),
  stats: {
    teachers: 20,
    staff: 4,
    students: 413,
    classes: 14,
    accreditation: 'B',
  },
} as const;

export function resolveSchoolName(name?: string | null) {
  if (!name || name === 'SDN 003 Samarinda' || name === 'SD Negeri 003 Samarinda') {
    return SCHOOL_INFO.name;
  }
  return name;
}

export function resolveSchoolAddress(address?: string | null) {
  if (!address || address === 'Samarinda, Kalimantan Timur') {
    return SCHOOL_INFO.address;
  }
  return address;
}
