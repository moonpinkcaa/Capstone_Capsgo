import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../lib/api';

const modules = [
  { endpoint: '/operator/teachers', label: 'Guru', icon: 'groups', to: '/operator/guru', tone: 'bg-[#e8efff] text-[#2563eb]' },
  { endpoint: '/operator/facilities', label: 'Fasilitas', icon: 'domain', to: '/operator/fasilitas', tone: 'bg-[#dbeafe] text-[#1d4ed8]' },
  { endpoint: '/operator/extracurriculars', label: 'Ekstrakurikuler', icon: 'sports', to: '/operator/ekstrakurikuler', tone: 'bg-[#fff1d6] text-[#9b6500]' },
  { endpoint: '/operator/events', label: 'Kegiatan', icon: 'event', to: '/operator/kegiatan', tone: 'bg-[#f4e9ff] text-[#7445a3]' },
  { endpoint: '/operator/achievements', label: 'Prestasi', icon: 'emoji_events', to: '/operator/prestasi', tone: 'bg-[#ffeded] text-[#a44242]' },
  { endpoint: '/operator/users', label: 'Akun Guru', icon: 'person', to: '/operator/akun-guru', tone: 'bg-[#e0f2fe] text-[#0369a1]' },
  { endpoint: '/operator/schedules', label: 'Jadwal & Rapat', icon: 'calendar_month', to: '/operator/jadwal-guru', tone: 'bg-[#dbeafe] text-[#1e40af]' },
];

type RecentItem = { id: string; name: string; module: string; updatedAt?: string; to: string };

export default function OperatorDashboard() {
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [recent, setRecent] = useState<RecentItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all(modules.map(async (module) => {
      try {
        const response = await api.get(module.endpoint);
        return { module, rows: response.data as Record<string, any>[] };
      } catch {
        return { module, rows: [] as Record<string, any>[] };
      }
    })).then((results) => {
      setCounts(Object.fromEntries(results.map(({ module, rows }) => [module.label, rows.length])));
      const latest = results.flatMap(({ module, rows }) => rows.map((row) => ({
        id: `${module.label}-${row.id}`,
        name: row.fullName || row.name || row.title || row.username || module.label,
        module: module.label,
        updatedAt: row.updatedAt || row.createdAt,
        to: module.to,
      }))).sort((a, b) => new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime()).slice(0, 6);
      setRecent(latest);
    }).finally(() => setLoading(false));
  }, []);

  return <div className="mx-auto max-w-7xl space-y-8"><header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-[#a66b05]">Ringkasan pengelolaan</p><h1 className="mt-2 font-display text-3xl font-bold text-[#1e3a8a]">Dashboard Operator</h1><p className="mt-2 text-sm text-[#64748b]">Pantau dan kelola konten website sekolah dari satu tempat.</p></div><Link to="/operator/profil-sekolah" className="inline-flex items-center justify-center gap-2 bg-[#2563eb] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#1d4ed8]"><span className="material-symbols-outlined text-lg">edit</span>Perbarui profil sekolah</Link></header>
    <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">{modules.map((module) => <Link key={module.label} to={module.to} className="group flex items-center gap-4 border border-[#cbd5e1] bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"><span className={`flex h-12 w-12 items-center justify-center ${module.tone}`}><span className="material-symbols-outlined text-2xl">{module.icon}</span></span><span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-[#64748b]">{module.label}</span><strong className="mt-1 block font-display text-2xl font-bold text-[#1e3a8a]">{loading ? '—' : counts[module.label] ?? 0}</strong></span><span className="material-symbols-outlined text-xl text-[#94a3b8] transition group-hover:translate-x-1 group-hover:text-[#2563eb]">arrow_forward</span></Link>)}</section>
    <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]"><section className="border border-[#cbd5e1] bg-white shadow-sm"><div className="flex items-center justify-between border-b border-[#e2e8f0] p-5"><div><h2 className="font-display text-lg font-bold text-[#1e3a8a]">Terakhir diperbarui</h2><p className="mt-1 text-xs text-[#64748b]">Konten terbaru dari modul Operator</p></div><span className="material-symbols-outlined text-2xl text-[#a66b05]">history</span></div>{recent.length ? <div className="divide-y divide-[#e2e8f0]">{recent.map((item) => <Link to={item.to} key={item.id} className="flex items-center gap-3 px-5 py-4 hover:bg-[#f8fafc]"><span className="flex h-9 w-9 items-center justify-center bg-[#eff6ff] text-[#2563eb]"><span className="material-symbols-outlined text-lg">description</span></span><span className="min-w-0 flex-1"><strong className="block truncate text-sm text-[#334155]">{item.name}</strong><span className="mt-1 block text-xs text-[#64748b]">{item.module}</span></span><span className="text-xs text-[#64748b]">{item.updatedAt ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(new Date(item.updatedAt)) : '—'}</span></Link>)}</div> : <p className="p-8 text-center text-sm text-[#64748b]">Belum ada konten untuk ditampilkan.</p>}</section>
      <section className="border border-[#cbd5e1] bg-white p-5 shadow-sm"><h2 className="font-display text-lg font-bold text-[#1e3a8a]">Akses cepat</h2><p className="mt-1 text-xs text-[#64748b]">Pintasan ke pekerjaan yang sering dilakukan.</p><div className="mt-4 space-y-2"><Link to="/operator/guru" className="flex items-center gap-3 bg-[#f8fafc] p-3 text-sm font-semibold text-[#334155] hover:bg-[#eff6ff]"><span className="material-symbols-outlined text-[#2563eb]">person_add</span>Kelola data guru</Link><Link to="/operator/kegiatan" className="flex items-center gap-3 bg-[#f8fafc] p-3 text-sm font-semibold text-[#334155] hover:bg-[#eff6ff]"><span className="material-symbols-outlined text-[#a66b05]">add_a_photo</span>Tambah dokumentasi kegiatan</Link><Link to="/operator/prestasi" className="flex items-center gap-3 bg-[#f8fafc] p-3 text-sm font-semibold text-[#334155] hover:bg-[#eff6ff]"><span className="material-symbols-outlined text-[#a66b05]">emoji_events</span>Catat prestasi siswa</Link><Link to="/operator/akun-guru" className="flex items-center gap-3 bg-[#f8fafc] p-3 text-sm font-semibold text-[#334155] hover:bg-[#eff6ff]"><span className="material-symbols-outlined text-[#2563eb]">manage_accounts</span>Buat akun Guru</Link><Link to="/operator/jadwal-guru" className="flex items-center gap-3 bg-[#f8fafc] p-3 text-sm font-semibold text-[#334155] hover:bg-[#eff6ff]"><span className="material-symbols-outlined text-[#2563eb]">calendar_month</span>Atur jadwal & rapat guru</Link></div></section></div>
    <p className="text-xs leading-5 text-[#64748b]">Ringkasan dihitung dari data yang tersedia di backend. Pengelolaan absensi, koperasi, dan arsip belum diaktifkan karena modul tersebut belum tersedia atau masih memerlukan konfirmasi sekolah.</p>
  </div>;
}
