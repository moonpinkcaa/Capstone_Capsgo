import { useEffect, useState } from 'react';
import api from '../../lib/api';

export default function Teachers() {
  const [teachers, setTeachers] = useState<any[]>([]);
  useEffect(() => { api.get('/public/teachers').then(r => setTeachers(r.data)); }, []);

  return (
    <div className="max-w-5xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold mb-6">Guru & Tenaga Pendidik</h1>
      {teachers.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {teachers.map(t => (
            <div key={t.id} className="bg-white p-6 rounded-xl border border-slate-200 text-center">
              <div className="w-20 h-20 bg-slate-200 rounded-full mx-auto mb-3" />
              <h3 className="font-bold text-slate-900">{t.fullName}</h3>
              {t.position && <p className="text-sm text-slate-500">{t.position}</p>}
            </div>
          ))}
        </div>
      ) : <p className="text-slate-400">Belum ada data guru.</p>}
    </div>
  );
}
