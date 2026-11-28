import { useEffect, useState } from 'react';
import api from '../../lib/api';
import { schoolAchievements } from '../../lib/schoolAchievements';

type Achievement = {
  id: number;
  title: string;
  studentDisplayName?: string;
  category?: string;
  level?: string;
  achievementDate?: string;
  startDate?: string;
  endDate?: string;
  description?: string;
  imagePath?: string;
};

function Icon({ name, className = '' }: { name: string; className?: string }) {
  return <span className={`material-symbols-outlined ${className}`}>{name}</span>;
}

function AchievementCard({ achievement }: { achievement: Achievement }) {
  const [isLandscape, setIsLandscape] = useState(false);
  const imageUrl = achievement.imagePath || '/logo-sekolah.png';
  const dateFormatter = new Intl.DateTimeFormat('id-ID', { year: 'numeric', month: 'long', day: 'numeric' });
  const date = [achievement.startDate || achievement.achievementDate, achievement.endDate].filter(Boolean).map((value) => dateFormatter.format(new Date(value!))).join(' – ');

  return (
    <article className={`group overflow-hidden border border-[#dfe6df] bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg ${isLandscape ? 'lg:col-span-3' : 'lg:col-span-2'}`}>
      <div className={`relative overflow-hidden bg-[#e8eee8] ${isLandscape ? 'aspect-[4/3]' : 'aspect-[4/5]'}`}>
        <img src={imageUrl} alt={achievement.title} onLoad={(event) => setIsLandscape(event.currentTarget.naturalWidth > event.currentTarget.naturalHeight)} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-4 pt-16">
          <span className="inline-flex items-center gap-1 text-xs font-bold text-[#ffcf70]"><Icon name="emoji_events" className="text-base" /> Prestasi</span>
        </div>
      </div>
      <div className="p-5">
        <span className="text-[10px] font-bold uppercase tracking-[.16em] text-[#a66b05]">Prestasi / lomba</span>
        <h2 className="mt-2 font-display text-lg font-bold leading-snug text-[#173d32]">{achievement.title}</h2>
        <p className="mt-3 text-sm text-[#68736d]"><span className="font-semibold text-[#173d32]">Nama siswa:</span> {achievement.studentDisplayName || 'Belum diisi'}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {achievement.level && <span className="bg-[#ffedb8] px-2.5 py-1 text-[11px] font-bold text-[#8d5a00]">{achievement.level}</span>}
          {achievement.category && <span className="bg-[#edf2ed] px-2.5 py-1 text-[11px] font-semibold text-[#526158]">{achievement.category}</span>}
        </div>
        {date && <p className="mt-4 border-t border-[#edf0ed] pt-3 text-xs text-[#87918b]">{date}</p>}
        {achievement.description && <p className="mt-3 text-sm leading-6 text-[#68736d]">{achievement.description}</p>}
      </div>
    </article>
  );
}

export default function Achievements() {
  const [items, setItems] = useState<Achievement[]>([]);

  useEffect(() => {
    api.get('/public/achievements')
      .then((response) => setItems(response.data))
      .catch(() => setItems([]));
  }, []);

  const displayedItems = [
    ...schoolAchievements,
    ...items.filter((item) => !schoolAchievements.some((schoolItem) => schoolItem.title === item.title && schoolItem.studentDisplayName === item.studentDisplayName)),
  ];

  return (
    <div className="min-h-screen bg-[#fbfaf6] text-[#17201d]">
      <section className="bg-[#173d32] px-5 py-16 text-white sm:px-8 sm:py-20">
        <div className="mx-auto max-w-6xl">
          <span className="text-xs font-bold uppercase tracking-[.2em] text-[#ffcf70]">Catatan pencapaian</span>
          <h1 className="mt-3 max-w-2xl font-display text-4xl font-extrabold leading-tight sm:text-5xl">Prestasi sekolah</h1>
          <p className="mt-4 max-w-xl text-sm leading-7 text-[#c9d8ce]">Apresiasi untuk kerja keras, bakat, dan semangat siswa dalam berbagai bidang.</p>
        </div>
      </section>

      <main className="mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
        {displayedItems.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-6">
            {displayedItems.map((achievement) => <AchievementCard key={achievement.id} achievement={achievement} />)}
          </div>
        ) : null}
      </main>
    </div>
  );
}
