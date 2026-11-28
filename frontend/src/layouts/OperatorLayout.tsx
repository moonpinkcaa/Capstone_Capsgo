import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';

const sideLinks = [
  { to: '/operator', label: 'Dashboard' },
  { to: '/operator/profil-sekolah', label: 'Profil Sekolah' },
  { to: '/operator/guru', label: 'Data Guru' },
  { to: '/operator/fasilitas', label: 'Fasilitas' },
  { to: '/operator/ekstrakurikuler', label: 'Ekstrakurikuler' },
  { to: '/operator/kegiatan', label: 'Dokumentasi Kegiatan' },
  { to: '/operator/prestasi', label: 'Prestasi Siswa' },
  { to: '/operator/akun-guru', label: 'Akun Guru' },
  { to: '/operator/kelas-siswa', label: 'Kelas & Siswa' },
];

export default function OperatorLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const handleLogout = () => { logout(); navigate('/'); };

  return (
    <div className="min-h-screen bg-[#f5f6f2] lg:flex">
      <aside className="z-20 flex w-full flex-col bg-[#173d32] text-white lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:shrink-0">
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-4 lg:px-5"><div className="flex items-center gap-3"><img src="/logo-sekolah.png" alt="Logo sekolah" className="h-10 w-10 object-contain" /><div><div className="font-display text-sm font-bold">CAPSGO</div><div className="text-xs text-white/60">Portal Operator</div></div></div><div className="text-right lg:hidden"><p className="text-xs font-semibold">{user?.name}</p><button onClick={handleLogout} className="mt-1 text-[11px] text-white/65 hover:text-white">Keluar</button></div></div>
        <nav aria-label="Navigasi Operator" className="flex gap-1 overflow-x-auto p-2 lg:flex-1 lg:flex-col lg:gap-1 lg:overflow-y-auto lg:overflow-x-hidden lg:p-3">{sideLinks.map((link) => <NavLink key={link.to} to={link.to} end={link.to === '/operator'} className={({ isActive }) => `shrink-0 whitespace-nowrap px-3 py-2.5 text-xs font-semibold transition lg:w-full lg:text-sm ${isActive ? 'bg-white/15 text-white' : 'text-white/70 hover:bg-white/10 hover:text-white'}`}>{link.label}</NavLink>)}</nav>
        <div className="hidden border-t border-white/10 p-4 lg:block"><div className="truncate text-sm font-medium">{user?.name}</div><button onClick={handleLogout} className="mt-1 text-xs text-white/60 hover:text-rose-200">Keluar dari portal</button></div>
      </aside>
      <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8"><Outlet /></main>
    </div>
  );
}
