import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../lib/api';
import { useAuth } from '../../lib/auth';

type TeacherProfile = { fullName: string; position?: string | null };
type DashboardAccount = { name: string; email: string; teacherProfile?: TeacherProfile | null };

const quickLinks = [
  { to: '/guru/jadwal', title: 'Jadwal mengajar', description: 'Lihat jadwal berdasarkan hari dan jam.', icon: 'calendar_month', tone: 'bg-[#e8efff] text-[#315fb3]' },
  { to: '/guru/kelas', title: 'Kelas saya', description: 'Buka kelas yang ditugaskan kepada Anda.', icon: 'groups', tone: 'bg-[#e5f3e8] text-[#2d7040]' },
  { to: '/guru/absensi', title: 'Absensi & rekap', description: 'Catat kehadiran dan evaluasi persentasenya.', icon: 'fact_check', tone: 'bg-[#fff1d6] text-[#9b6500]' },
];

export default function GuruDashboard() {
  const { user } = useAuth();
  const [account, setAccount] = useState<DashboardAccount | null>(null);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    api.get('/guru/dashboard').then((response) => setAccount(response.data.user)).catch(() => setLoadError(true));
  }, []);

  const name = account?.teacherProfile?.fullName || account?.name || user?.name || 'Guru';

  return <div className="mx-auto max-w-7xl space-y-7">
    <section className="relative overflow-hidden bg-[#173d32] p-6 text-white sm:p-8"><div className="relative z-10 max-w-2xl"><p className="text-xs font-bold uppercase tracking-[.18em] text-[#ffcf70]">Selamat datang di portal Guru</p><h2 className="mt-3 font-display text-2xl font-bold sm:text-3xl">Halo, {name}</h2><p className="mt-3 text-sm leading-6 text-white/75">Akses jadwal mengajar dan informasi kelas yang menjadi tanggung jawab Anda.</p>{account?.teacherProfile?.position && <span className="mt-4 inline-flex bg-white/10 px-3 py-1.5 text-xs font-semibold">{account.teacherProfile.position}</span>}</div><span className="material-symbols-outlined absolute -bottom-10 -right-3 text-[180px] text-white/[.06] sm:-right-2">school</span></section>

    {loadError && <div role="status" className="border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">Informasi akun belum dapat dimuat. Beberapa data portal mungkin belum tersedia.</div>}

    <section><div className="mb-4 flex items-end justify-between"><div><h2 className="font-display text-lg font-bold text-[#173d32]">Akses cepat</h2><p className="mt-1 text-sm text-[#68736d]">Menu yang tersedia untuk kegiatan mengajar Anda.</p></div></div><div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{quickLinks.map((item) => <Link key={item.to} to={item.to} className="group flex items-center gap-4 border border-[#dfe6df] bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"><span className={`flex h-12 w-12 shrink-0 items-center justify-center ${item.tone}`}><span className="material-symbols-outlined text-2xl">{item.icon}</span></span><span className="min-w-0 flex-1"><strong className="font-display text-base text-[#173d32]">{item.title}</strong><span className="mt-1 block text-sm text-[#68736d]">{item.description}</span></span><span className="material-symbols-outlined text-xl text-[#9ba79e] transition group-hover:translate-x-1 group-hover:text-[#315fb3]">arrow_forward</span></Link>)}</div></section>

    <section className="grid gap-4 lg:grid-cols-2"><div className="border border-[#dfe6df] bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><div><h2 className="font-display font-bold text-[#173d32]">Jadwal terdekat</h2><p className="mt-1 text-xs text-[#68736d]">Ringkasan kegiatan mengajar Anda</p></div><span className="material-symbols-outlined text-2xl text-[#a66b05]">schedule</span></div><div className="mt-5 border border-dashed border-[#dfe6df] bg-[#fafbf8] px-4 py-6 text-center"><span className="material-symbols-outlined text-3xl text-[#aab4ac]">event_busy</span><p className="mt-2 text-sm font-semibold text-[#36443c]">Belum ada jadwal yang tersedia</p><p className="mt-1 text-xs text-[#87918b]">Jadwal akan muncul setelah penugasan tersedia.</p><Link to="/guru/jadwal" className="mt-3 inline-flex text-xs font-bold text-[#315fb3]">Buka jadwal <span className="material-symbols-outlined ml-1 text-sm">arrow_forward</span></Link></div></div>
      <div className="border border-[#dfe6df] bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><div><h2 className="font-display font-bold text-[#173d32]">Kelas yang diampu</h2><p className="mt-1 text-xs text-[#68736d]">Kelas sesuai penugasan akun Anda</p></div><span className="material-symbols-outlined text-2xl text-[#a66b05]">diversity_3</span></div><div className="mt-5 border border-dashed border-[#dfe6df] bg-[#fafbf8] px-4 py-6 text-center"><span className="material-symbols-outlined text-3xl text-[#aab4ac]">group_off</span><p className="mt-2 text-sm font-semibold text-[#36443c]">Belum ada kelas yang ditugaskan</p><p className="mt-1 text-xs text-[#87918b]">Hubungi Operator jika penugasan kelas Anda belum tercatat.</p><Link to="/guru/kelas" className="mt-3 inline-flex text-xs font-bold text-[#315fb3]">Lihat kelas saya <span className="material-symbols-outlined ml-1 text-sm">arrow_forward</span></Link></div></div></section>

    <section className="flex gap-3 border border-[#eadfbd] bg-[#fff9e9] p-4"><span className="material-symbols-outlined mt-0.5 text-[#a66b05]">info</span><div><h2 className="text-sm font-bold text-[#614b1d]">Informasi portal</h2><p className="mt-1 text-xs leading-5 text-[#786744]">Absensi kini dapat digunakan pada kelas yang ditugaskan Operator. Dokumen akan tampil setelah dibagikan kepada akun Anda.</p></div></section>
  </div>;
}
