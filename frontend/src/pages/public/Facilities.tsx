import { useEffect, useState } from 'react';
import api from '../../lib/api';

type Facility = { id: number | string; name: string; category?: string; description?: string; imagePath?: string };

const localFacilities: Facility[] = [
  { id: 'aula', name: 'Aula Sekolah', category: 'Kegiatan', description: 'Ruang untuk kegiatan, pertemuan, dan acara sekolah.', imagePath: '/fasilitas%20sekolah/aula_sekolah.jpg' },
  { id: 'kantin', name: 'Kantin Sekolah', category: 'Layanan siswa', description: 'Area kantin untuk memenuhi kebutuhan makan dan minum siswa.', imagePath: '/fasilitas%20sekolah/Kantin.jpg' },
  { id: 'koperasi', name: 'Koperasi Sekolah', category: 'Layanan siswa', description: 'Koperasi untuk mendukung kebutuhan warga sekolah.', imagePath: '/fasilitas%20sekolah/koprasi_sekolah.jpg' },
  { id: 'lapangan', name: 'Lapangan Sekolah', category: 'Olahraga', description: 'Area untuk kegiatan olahraga dan aktivitas luar ruang.', imagePath: '/fasilitas%20sekolah/LAPANGAN_sekolah.jpg' },
  { id: 'mushola-1', name: 'Mushola Sekolah', category: 'Keagamaan', description: 'Tempat beribadah dan kegiatan keagamaan di sekolah.', imagePath: '/fasilitas%20sekolah/musolah.jpg' },
  { id: 'mushola-2', name: 'Mushola Sekolah — sudut lain', category: 'Keagamaan', description: 'Tampilan lain fasilitas mushola sekolah.', imagePath: '/fasilitas%20sekolah/musolah%202.jpg' },
  { id: 'perpustakaan', name: 'Perpustakaan', category: 'Literasi', description: 'Ruang membaca dan menemukan berbagai pengetahuan.', imagePath: '/fasilitas%20sekolah/PERPUSTAKAAN.jpg' },
  { id: 'kelas', name: 'Ruang Kelas', category: 'Akademik', description: 'Ruang belajar untuk mendukung kegiatan belajar mengajar.', imagePath: '/fasilitas%20sekolah/RUANG%20KELAS.jpg' },
  { id: 'uks', name: 'Unit Kesehatan Sekolah', category: 'Kesehatan', description: 'Ruang untuk pertolongan pertama dan layanan kesehatan siswa.', imagePath: '/fasilitas%20sekolah/UKS.jpg' },
  { id: 'wudhu-putri', name: 'Tempat Wudu Putri', category: 'Keagamaan', description: 'Fasilitas tempat wudu untuk siswi dan warga sekolah.', imagePath: '/fasilitas%20sekolah/wuduh%20_cewe.jpg' },
  { id: 'wudhu-putra', name: 'Tempat Wudu Putra', category: 'Keagamaan', description: 'Fasilitas tempat wudu untuk siswa dan warga sekolah.', imagePath: '/fasilitas%20sekolah/wuduh%20_cowo.jpg' },
];

function Icon({ name, className = '' }: { name: string; className?: string }) {
  return <span className={`material-symbols-outlined ${className}`}>{name}</span>;
}

export default function Facilities() {
  const [items, setItems] = useState<Facility[]>(localFacilities);

  useEffect(() => {
    api.get('/public/facilities').then((response) => {
      const savedFacilities: Facility[] = response.data || [];
      const savedByName = new Map(savedFacilities.map((facility) => [facility.name.toLocaleLowerCase(), facility]));
      const mergedFacilities = localFacilities.map((facility) => savedByName.get(facility.name.toLocaleLowerCase()) || facility);
      const localNames = new Set(localFacilities.map((facility) => facility.name.toLocaleLowerCase()));
      const additionalFacilities = savedFacilities.filter((facility) => !localNames.has(facility.name.toLocaleLowerCase()));
      setItems([...mergedFacilities, ...additionalFacilities]);
    }).catch(() => undefined);
  }, []);

  return (
    <div className="min-h-screen bg-[#fbfaf6] text-[#17201d]">
      <section className="bg-[#173d32] px-5 py-16 text-white sm:px-8 sm:py-20">
        <div className="mx-auto max-w-6xl">
          <span className="text-xs font-bold uppercase tracking-[.2em] text-[#ffcf70]">Lingkungan sekolah</span>
          <h1 className="mt-3 font-display text-4xl font-extrabold sm:text-5xl">Fasilitas Sekolah</h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-[#c9d8ce]">Berbagai fasilitas yang mendukung kegiatan belajar, kesehatan, olahraga, dan kenyamanan warga sekolah.</p>
        </div>
      </section>

      <main className="mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((facility) => <article key={facility.id} className="group overflow-hidden border border-[#dfe6df] bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
            <div className="relative aspect-[4/3] overflow-hidden bg-[#e8eee8]"><img src={facility.imagePath || '/logo-sekolah.png'} alt={facility.name} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" /><span className="absolute bottom-3 left-3 bg-[#173d32] px-3 py-1 text-[11px] font-bold text-white">{facility.category || 'Fasilitas sekolah'}</span></div>
            <div className="p-5"><h2 className="font-display text-lg font-bold text-[#173d32]">{facility.name}</h2>{facility.description && <p className="mt-2 text-sm leading-6 text-[#68736d]">{facility.description}</p>}<span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[#a66b05]">Fasilitas sekolah <Icon name="arrow_forward" className="text-base" /></span></div>
          </article>)}
        </div>
      </main>
    </div>
  );
}
