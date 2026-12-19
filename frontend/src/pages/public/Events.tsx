import { useEffect, useState } from 'react';
import api from '../../lib/api';
import { fallbackSchoolEvents, type SchoolEventItem } from '../../lib/schoolEvents';

function Icon({ name, className = '' }: { name: string; className?: string }) {
  return <span className={`material-symbols-outlined ${className}`}>{name}</span>;
}

export default function Events() {
  const [events, setEvents] = useState<SchoolEventItem[]>(fallbackSchoolEvents);

  useEffect(() => {
    api.get('/public/events')
      .then((response) => {
        const saved: SchoolEventItem[] = response.data || [];
        const savedTitles = new Set(saved.map((item) => item.title.toLocaleLowerCase()));
        const remainingFallbacks = fallbackSchoolEvents.filter((item) => !savedTitles.has(item.title.toLocaleLowerCase()));
        setEvents([...saved, ...remainingFallbacks]);
      })
      .catch(() => undefined);
  }, []);

  const formatDateRange = (start?: string, end?: string) => {
    const dates = [start, end]
      .filter(Boolean)
      .map((date) => new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(date!)));
    if (dates.length === 2 && dates[0] === dates[1]) return dates[0];
    return dates.join(' – ');
  };

  return (
    <div className="min-h-screen bg-[#fbfaf6] text-[#0f172a]">
      <section className="bg-[#1e40af] px-5 py-16 text-white sm:px-8 sm:py-20">
        <div className="mx-auto max-w-6xl">
          <span className="text-xs font-bold uppercase tracking-[.2em] text-[#ffcf70]">Dokumentasi</span>
          <h1 className="mt-3 font-display text-4xl font-extrabold sm:text-5xl">Dokumentasi Kegiatan Sekolah</h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-blue-100">
            Catatan berbagai kegiatan belajar, kebersamaan, dan program sekolah di SD 003 Loa Janan Ilir.
          </p>
        </div>
      </section>

      <main className="mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((event: any) => {
            const dateText = formatDateRange(event.startDate || event.eventDate, event.endDate);
            return (
              <article key={event.id} className="group overflow-hidden border border-[#cbd5e1] bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
                <div className="relative aspect-[4/3] overflow-hidden bg-[#dbeafe]">
                  <img
                    src={event.imagePath || '/bg_halamanawal/sekolah.jpeg'}
                    alt={event.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  {event.location && (
                    <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 bg-[#2563eb] px-3 py-1 text-[11px] font-bold text-white">
                      <Icon name="location_on" className="text-sm" />
                      {event.location}
                    </span>
                  )}
                </div>
                <div className="p-5">
                  {dateText && (
                    <p className="inline-flex items-center gap-1 text-xs font-semibold text-[#a66b05]">
                      <Icon name="calendar_today" className="text-sm" />
                      {dateText}
                    </p>
                  )}
                  <h2 className="mt-2 font-display text-lg font-bold leading-snug text-[#1e3a8a]">{event.title}</h2>
                  {event.description && <p className="mt-2 text-sm leading-6 text-[#64748b]">{event.description}</p>}
                </div>
              </article>
            );
          })}
        </div>
      </main>
    </div>
  );
}
