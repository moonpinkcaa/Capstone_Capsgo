import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import ProfileAvatar from '../components/ProfileAvatar';
import ChangePasswordDialog from '../components/ChangePasswordDialog';
import { formatTeacherType } from '../lib/teacherRole';

const sideLinks = [
  { to: '/guru', label: 'Dashboard', icon: 'space_dashboard' },
  { to: '/guru/jadwal', label: 'Jadwal Mengajar', icon: 'calendar_month' },
  { to: '/guru/kelas', label: 'Kelas Saya', icon: 'groups' },
  { to: '/guru/absensi', label: 'Absensi', icon: 'fact_check' },
];

const pageTitles: Record<string, string> = {
  '/guru': 'Dashboard Guru',
  '/guru/jadwal': 'Jadwal Mengajar & Rapat',
  '/guru/kelas': 'Kelas Saya',
  '/guru/absensi': 'Absensi & Rekap',
};

export default function GuruLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const handleLogout = () => { logout(); navigate('/'); };
  const [passwordOpen, setPasswordOpen] = useState(false);
  const pageTitle = pageTitles[location.pathname] || 'Portal Guru';
  const roleLabel = formatTeacherType(user?.teacherType);

  return (
    <div className="min-h-screen bg-[#f4f7fb] lg:flex">
      <aside className="z-20 flex w-full flex-col bg-[#1e40af] text-white lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:shrink-0">
        <div className="flex items-center justify-between border-b border-white/15 px-4 py-4 lg:px-5">
          <div className="flex items-center gap-3">
            <img src="/logo-sekolah.png" alt="Logo sekolah" className="h-10 w-10 object-contain" />
            <div>
              <div className="font-display text-sm font-bold">CAPSGO</div>
              <div className="text-xs text-blue-200/80">Portal Guru</div>
            </div>
          </div>
          <div className="flex items-center gap-2.5 lg:hidden">
            <ProfileAvatar name={user?.name} role={user?.role} size="sm" />
            <div className="text-right">
              <p className="max-w-32 truncate text-xs font-semibold">{user?.name}</p>
              <button onClick={() => setPasswordOpen(true)} className="mr-2 text-[11px] text-blue-100/80 hover:text-white">Kata sandi</button>
              <button onClick={handleLogout} className="text-[11px] text-blue-100/80 hover:text-white">Keluar</button>
            </div>
          </div>
        </div>
        <nav aria-label="Navigasi Guru" className="flex gap-1 overflow-x-auto p-2 lg:flex-1 lg:flex-col lg:gap-1 lg:overflow-y-auto lg:overflow-x-hidden lg:p-3">
          {sideLinks.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.to === '/guru'} className={({ isActive }) => `flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2.5 text-xs font-semibold transition lg:w-full lg:text-sm ${isActive ? 'bg-white/20 text-white shadow-sm' : 'text-blue-100/80 hover:bg-white/10 hover:text-white'}`}>
              <span className="material-symbols-outlined text-lg">{link.icon}</span>
              {link.label}
            </NavLink>
          ))}
        </nav>
        <div className="hidden border-t border-white/15 p-4 lg:block">
          <div className="flex items-center gap-3">
            <ProfileAvatar name={user?.name} role={user?.role} size="md" />
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold text-white">{user?.name}</div>
              <p className="text-xs text-blue-200/80">{roleLabel}</p>
            </div>
          </div>
          <button onClick={() => setPasswordOpen(true)} className="mt-3 flex items-center gap-1.5 text-xs font-medium text-blue-100/80 transition hover:text-white">
            <span className="material-symbols-outlined text-sm">key</span>
            Ganti kata sandi
          </button>
          <button onClick={handleLogout} className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-blue-100/80 transition hover:text-rose-200">
            <span className="material-symbols-outlined text-sm">logout</span>
            Keluar dari portal
          </button>
        </div>
      </aside>
      <ChangePasswordDialog open={passwordOpen} onClose={() => setPasswordOpen(false)} />
      <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
        <header className="mb-7 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.18em] text-[#a66b05]">Portal Internal</p>
            <h1 className="mt-1 font-display text-2xl font-bold text-[#1e3a8a] sm:text-3xl">{pageTitle}</h1>
          </div>
          <div className="hidden items-center gap-3 sm:flex">
            <ProfileAvatar name={user?.name} role={user?.role} size="md" />
            <div>
              <p className="max-w-48 truncate text-sm font-semibold text-[#1e3a8a]">{user?.name}</p>
              <p className="text-xs text-[#64748b]">{roleLabel}</p>
            </div>
          </div>
        </header>
        <Outlet />
      </main>
    </div>
  );
}
