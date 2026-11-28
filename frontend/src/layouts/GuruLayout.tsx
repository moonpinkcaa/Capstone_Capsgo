import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';

const sideLinks = [
  { to: '/guru', label: 'Dashboard', icon: 'space_dashboard' },
  { to: '/guru/jadwal', label: 'Jadwal Mengajar', icon: 'calendar_month' },
  { to: '/guru/kelas', label: 'Kelas Saya', icon: 'groups' },
  { to: '/guru/absensi', label: 'Absensi', icon: 'fact_check' },
];

const pageTitles: Record<string, string> = {
  '/guru': 'Dashboard Guru',
  '/guru/jadwal': 'Jadwal Mengajar',
  '/guru/kelas': 'Kelas Saya',
  '/guru/absensi': 'Absensi & Rekap',
};

export default function GuruLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const handleLogout = () => { logout(); navigate('/'); };
  const pageTitle = pageTitles[location.pathname] || 'Portal Guru';

  return <div className="min-h-screen bg-[#f5f6f2] lg:flex">
    <aside className="z-20 flex w-full flex-col bg-[#173d32] text-white lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:shrink-0">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-4 lg:px-5"><div className="flex items-center gap-3"><img src="/logo-sekolah.png" alt="Logo sekolah" className="h-10 w-10 object-contain" /><div><div className="font-display text-sm font-bold">CAPSGO</div><div className="text-xs text-white/60">Portal Guru</div></div></div><div className="text-right lg:hidden"><p className="max-w-36 truncate text-xs font-semibold">{user?.name}</p><button onClick={handleLogout} className="mt-1 text-[11px] text-white/65 hover:text-white">Keluar</button></div></div>
      <nav aria-label="Navigasi Guru" className="flex gap-1 overflow-x-auto p-2 lg:flex-1 lg:flex-col lg:gap-1 lg:overflow-y-auto lg:overflow-x-hidden lg:p-3">{sideLinks.map((link) => <NavLink key={link.to} to={link.to} end={link.to === '/guru'} className={({ isActive }) => `flex shrink-0 items-center gap-2 whitespace-nowrap px-3 py-2.5 text-xs font-semibold transition lg:w-full lg:text-sm ${isActive ? 'bg-white/15 text-white' : 'text-white/70 hover:bg-white/10 hover:text-white'}`}><span className="material-symbols-outlined text-lg">{link.icon}</span>{link.label}</NavLink>)}</nav>
      <div className="hidden border-t border-white/10 p-4 lg:block"><div className="truncate text-sm font-medium">{user?.name}</div><p className="mt-1 text-xs text-white/55">Akun Guru</p><button onClick={handleLogout} className="mt-3 text-xs text-white/60 hover:text-rose-200">Keluar dari portal</button></div>
    </aside>
    <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8"><header className="mb-7 flex items-center justify-between"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-[#a66b05]">Portal Internal</p><h1 className="mt-1 font-display text-2xl font-bold text-[#173d32] sm:text-3xl">{pageTitle}</h1></div><div className="hidden items-center gap-3 sm:flex"><span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#e3ebe2] text-[#173d32]"><span className="material-symbols-outlined">person</span></span><div><p className="max-w-48 truncate text-sm font-semibold text-[#173d32]">{user?.name}</p><p className="text-xs text-[#68736d]">Guru</p></div></div></header><Outlet /></main>
  </div>;
}
