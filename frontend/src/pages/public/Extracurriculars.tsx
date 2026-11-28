import { useEffect, useState } from 'react';
import api from '../../lib/api';
import { schoolExtracurriculars, type SchoolExtracurricular } from '../../lib/schoolExtracurriculars';

type Extracurricular = SchoolExtracurricular & { id: string | number };

export default function Extracurriculars() {
  const [items, setItems] = useState<Extracurricular[]>(schoolExtracurriculars);

  useEffect(() => {
    api.get('/public/extracurriculars').then((response) => {
      const savedItems: Extracurricular[] = response.data || [];
      const localNames = new Set(schoolExtracurriculars.map((item) => item.name.toLocaleLowerCase()));
      const additionalItems = savedItems
        .filter((item) => !localNames.has(item.name.toLocaleLowerCase()))
        .map((item) => ({ ...item, id: item.id, category: item.category || 'Kegiatan sekolah', description: item.description || '', imagePath: item.imagePath || '/logo-sekolah.png' }));
      setItems([...schoolExtracurriculars, ...additionalItems]);
    }).catch(() => undefined);
  }, []);

  return (
    <div className="min-h-screen bg-[#fbfaf6] text-[#17201d]">
      <section className="bg-[#173d32] px-5 py-16 text-white sm:px-8 sm:py-20">
        <div className="mx-auto max-w-6xl"><span className="text-xs font-bold uppercase tracking-[.2em] text-[#ffcf70]">Kegiatan siswa</span><h1 className="mt-3 font-display text-4xl font-extrabold sm:text-5xl">Ekstrakurikuler</h1><p className="mt-4 max-w-2xl text-sm leading-7 text-[#c9d8ce]">Ruang untuk mengembangkan minat, bakat, kedisiplinan, dan kebersamaan siswa.</p></div>
      </section>
      <main className="mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">{items.map((item) => <article key={item.id} className="group overflow-hidden border border-[#dfe6df] bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg"><div className="relative aspect-[4/3] overflow-hidden bg-[#e8eee8]"><img src={item.imagePath} alt={item.name} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" /><span className="absolute bottom-3 left-3 bg-[#173d32] px-3 py-1 text-[11px] font-bold text-white">{item.category}</span></div><div className="p-5"><h2 className="font-display text-xl font-bold text-[#173d32]">{item.name}</h2><p className="mt-2 text-sm leading-6 text-[#68736d]">{item.description}</p></div></article>)}</div>
      </main>
    </div>
  );
}
