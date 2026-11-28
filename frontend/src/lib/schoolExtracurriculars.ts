export type SchoolExtracurricular = {
  id: string;
  name: string;
  category: string;
  description: string;
  imagePath: string;
};

export const schoolExtracurriculars: SchoolExtracurricular[] = [
  { id: 'pramuka', name: 'Pramuka', category: 'Kepemimpinan', description: 'Melatih kemandirian, kedisiplinan, kerja sama, dan kepemimpinan.', imagePath: '/estrakulikuler/PRAMUKA.png' },
  { id: 'tari', name: 'Seni Tari', category: 'Seni & Budaya', description: 'Mengembangkan kreativitas dan kecintaan terhadap seni budaya.', imagePath: '/estrakulikuler/TARI.jpg' },
  { id: 'karate', name: 'Karate', category: 'Olahraga', description: 'Melatih kebugaran, fokus, disiplin, dan rasa percaya diri.', imagePath: '/estrakulikuler/KARATE.jpeg' },
  { id: 'pbb', name: 'PBB (Baris-Berbaris)', category: 'Kedisiplinan', description: 'Membangun kedisiplinan, kekompakan, dan tanggung jawab.', imagePath: '/estrakulikuler/PBB%28BARISBERBARIS%29.jpg' },
  { id: 'habsyi', name: 'Habsyi', category: 'Seni & Keagamaan', description: 'Kegiatan seni musik rebana dan selawat bersama.', imagePath: '/estrakulikuler/HABSI.png' },
];
