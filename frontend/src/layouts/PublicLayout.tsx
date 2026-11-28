import { Link, Outlet, useLocation } from 'react-router-dom';

const navLinks = [
  { to: '/', label: 'Beranda' },
  { to: '/profil-sekolah', label: 'Profil' },
  { to: '/fasilitas', label: 'Fasilitas' },
  { to: '/prestasi', label: 'Prestasi' },
  { to: '/ekstrakurikuler', label: 'Ekstrakurikuler' },
];

function Icon({ name, className = '' }: { name: string; className?: string }) {
  return <span className={`material-symbols-outlined ${className}`}>{name}</span>;
}

export default function PublicLayout() {
  const location = useLocation();

  return (
    <div className="min-h-screen bg-[#faf8ff]">
      <header className="fixed left-0 top-0 z-50 w-full shadow-[0_1px_8px_rgba(0,0,0,0.04)]">
        <div className="h-20 bg-[#fbfaf6]">
          <div className="mx-auto flex h-20 min-h-20 max-h-20 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
            <Link to="/" className="flex shrink-0 items-center gap-2.5">
              <img src="/logo-sekolah.png" alt="Logo SDN 003 Loa Janan Ilir" className="h-17 w-17 object-contain" />
              <div className="flex flex-col">
                <span className="font-display text-base font-bold leading-none tracking-tight text-[#173d32]">SDN 003</span>
                <span className="mt-0.5 text-[10px] leading-none text-[#68736d]">Samarinda</span>
              </div>
            </Link>

            <nav className="hidden items-center gap-0.5 xl:flex" aria-label="Navigasi utama">
              {navLinks.map((link) => {
                const active = link.to === '/' ? location.pathname === '/' : location.pathname.startsWith(link.to);
                return (
                  <Link
                    key={link.to}
                    to={link.to}
                     className={`group relative isolate overflow-hidden rounded-sm px-2.5 py-1.5 text-sm font-bold transition-colors duration-300 ${active ? 'text-[#315fb3]' : 'text-[#3f4944] hover:text-[#315fb3]'}`}
                  >
                    <span className="absolute inset-x-0 bottom-0 -z-10 h-full translate-y-full bg-[#dce5ff] transition-transform duration-300 ease-out group-hover:translate-y-0" />
                    {active && <span className="absolute bottom-0 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-[#a66b05]" />}
                    <span className="relative">{link.label}</span>
                  </Link>
                );
              })}
            </nav>

            <div className="flex items-center gap-2">
              <Link to="/kontak" aria-label="Hubungi sekolah" className="inline-flex items-center gap-1 rounded-sm px-1.5 py-2 text-xs font-semibold text-[#173d32] transition hover:bg-[#e6efe7]">
                <Icon name="phone" className="text-base" />
                <span className="hidden sm:inline">Hubungi</span>
              </Link>
              <Link to="/masuk" aria-label="Masuk ke portal" className="group inline-flex items-center gap-1.5 rounded-sm bg-[#4169b2] px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#34579b]">
                <span>Masuk</span>
                <Icon name="person" className="text-base text-[#dce5ff] transition-transform duration-200 group-hover:scale-110" />
              </Link>
            </div>
          </div>
        </div>
      </header>

      <main className="pt-20"><Outlet /></main>

      <footer className="mt-20 bg-[#173d32] text-[#d8e4da]">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-2 lg:grid-cols-4">
          <div><div className="flex items-center gap-3"><img src="/logo-sekolah.png" alt="Logo SDN 003 Loa Janan Ilir" className="h-14 w-14 object-contain" /><span className="font-display text-lg font-bold text-white">SDN 003 Samarinda</span></div><p className="mt-4 text-sm leading-6 text-[#b9cbbd]">Website informasi dan pengelolaan data sekolah.</p></div>
          <div><h4 className="font-display font-semibold text-white">Informasi</h4><p className="mt-3 flex gap-2 text-sm"><Icon name="location_on" className="text-lg text-[#ffcf70]" /><span>Samarinda, Kalimantan Timur</span></p></div>
          <div><h4 className="font-display font-semibold text-white">Navigasi</h4><div className="mt-3 space-y-2 text-sm">{navLinks.slice(0, 3).map((link) => <Link className="block hover:text-[#ffcf70]" key={link.to} to={link.to}>{link.label}</Link>)}</div></div>
          <div><h4 className="font-display font-semibold text-white">Portal Internal</h4><p className="mt-3 text-sm leading-6 text-[#b9cbbd]">Akses khusus Guru dan Operator sekolah.</p><Link to="/masuk" className="mt-3 inline-block font-semibold text-[#ffcf70] hover:underline">Masuk ke Portal →</Link></div>
        </div>
        <div className="border-t border-white/10 px-4 py-4 text-center text-xs text-[#b9cbbd] sm:px-6">© {new Date().getFullYear()} SDN 003 Samarinda. Hak Cipta Dilindungi.</div>
      </footer>
    </div>
  );
}
