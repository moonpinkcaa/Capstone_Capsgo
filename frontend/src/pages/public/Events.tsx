import { useEffect, useState } from 'react';
import api from '../../lib/api';

export default function Events() {
  const [events, setEvents] = useState<any[]>([]);
  useEffect(() => { api.get('/public/events').then(r => setEvents(r.data)); }, []);

  return (
    <div className="max-w-5xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold mb-6">Kegiatan Sekolah</h1>
      {events.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {events.map(e => (
            <div key={e.id} className="bg-white p-6 rounded-xl border border-slate-200">
              <h3 className="font-bold text-slate-900">{e.title}</h3>
              {(e.startDate || e.eventDate || e.endDate) && <p className="text-xs text-slate-500 mt-1">{[e.startDate || e.eventDate, e.endDate].filter(Boolean).map((date: string) => new Date(date).toLocaleDateString('id-ID')).join(' – ')}</p>}
              {e.description && <p className="text-sm text-slate-600 mt-2 line-clamp-3">{e.description}</p>}
            </div>
          ))}
        </div>
      ) : <p className="text-slate-400">Belum ada data kegiatan.</p>}
    </div>
  );
}
