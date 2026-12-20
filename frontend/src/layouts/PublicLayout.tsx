import { Link, Outlet, useLocation } from 'react-router-dom';
import { SCHOOL_INFO } from '../lib/schoolInfo';
import { formatPhoneDisplay, whatsappLink } from '../lib/contact';
import { useSchoolContact } from '../lib/useSchoolContact';
import EmailLink from '../components/EmailLink';

const navLinks = [
  { to: '/', label: 'Beranda' },
  { to: '/profil-sekolah', label: 'Profil' },
  { to: '/fasilitas', label: 'Fasilitas' },
  { to: '/prestasi', label: 'Prestasi' },
  { to: '/ekstrakurikuler', label: 'Ekstrakurikuler' },
  { to: '/kegiatan', label: 'Dokumentasi' },
];

function Icon({ name, className = '' }: { name: string; className?: string }) {
  return <span className={`material-symbols-outlined ${className}`}>{name}</span>;
}

function EmailSvgIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect width="20" height="16" x="2" y="4" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  );
}

function InstagramSvgIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

export default function PublicLayout() {
  const location = useLocation();
  const contact = useSchoolContact();

  return (
    <div className="min-h-screen bg-[#faf8ff]">
      <header className="fixed left-0 top-0 z-50 w-full shadow-[0_1px_8px_rgba(0,0,0,0.04)]">
        <div className="h-20 bg-[#fbfaf6]">
          <div className="mx-auto flex h-20 min-h-20 max-h-20 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
            <Link to="/" className="flex shrink-0 items-center gap-2.5">
              <img src="/logo-sekolah.png" alt={`Logo ${SCHOOL_INFO.name}`} className="h-17 w-17 object-contain" />
              <div className="flex flex-col">
                <span className="font-display text-base font-bold leading-none tracking-tight text-[#1e3a8a]">{SCHOOL_INFO.shortName}</span>
                <span className="mt-0.5 text-[10px] leading-none text-[#64748b]">{SCHOOL_INFO.subName}</span>
              </div>
            </Link>

            <nav className="hidden items-center gap-0.5 xl:flex" aria-label="Navigasi utama">
              {navLinks.map((link) => {
                const active = link.to === '/' ? location.pathname === '/' : location.pathname.startsWith(link.to);
                return (
                  <Link
                    key={link.to}
                    to={link.to}
                    className={`group relative isolate overflow-hidden rounded-sm px-2.5 py-1.5 text-sm font-bold transition-colors duration-300 ${active ? 'text-[#2563eb]' : 'text-[#334155] hover:text-[#2563eb]'}`}
                  >
                    <span className="absolute inset-x-0 bottom-0 -z-10 h-full translate-y-full bg-[#dbeafe] transition-transform duration-300 ease-out group-hover:translate-y-0" />
                    {active && <span className="absolute bottom-0 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-[#a66b05]" />}
                    <span className="relative">{link.label}</span>
                  </Link>
                );
              })}
            </nav>

            <div className="flex items-center gap-2">
              <Link to="/kontak" aria-label="Hubungi sekolah" className="inline-flex items-center gap-1 rounded-sm px-1.5 py-2 text-xs font-semibold text-[#1e3a8a] transition hover:bg-[#dbeafe]">
                <Icon name="phone" className="text-base" />
                <span className="hidden sm:inline">Hubungi</span>
              </Link>
              <Link to="/masuk" aria-label="Masuk ke portal" className="group inline-flex items-center gap-1.5 rounded-sm bg-[#2563eb] px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#1d4ed8]">
                <span>Masuk</span>
                <Icon name="person" className="text-base text-[#dbeafe] transition-transform duration-200 group-hover:scale-110" />
              </Link>
            </div>
          </div>
        </div>
      </header>

      <main className="pt-20"><Outlet /></main>

      <footer className="bg-[#1e3a8a] text-blue-100">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="flex items-center gap-3">
              <img src="/logo-sekolah.png" alt={`Logo ${SCHOOL_INFO.name}`} className="h-14 w-14 object-contain" />
              <span className="font-display text-lg font-bold text-white">{SCHOOL_INFO.name}</span>
            </div>
            <p className="mt-4 text-sm leading-6 text-blue-200">Website informasi dan pengelolaan data sekolah.</p>
            <p className="mt-2 inline-block rounded bg-white/10 px-2.5 py-1 text-xs font-semibold text-[#ffcf70]">Akreditasi {SCHOOL_INFO.accreditation}</p>
          </div>

          <div>
            <h4 className="font-display font-semibold text-white">Informasi</h4>
            <div className="mt-3 space-y-2.5 text-sm">
              <p className="flex items-start gap-2">
                <Icon name="verified" className="mt-0.5 shrink-0 text-lg text-[#ffcf70]" />
                <span>Akreditasi: <strong className="text-white">{SCHOOL_INFO.accreditation}</strong></span>
              </p>
              <p className="flex items-start gap-2">
                <Icon name="location_on" className="mt-0.5 shrink-0 text-lg text-[#ffcf70]" />
                <span>{SCHOOL_INFO.address}</span>
              </p>
              <p className="flex items-start gap-2">
                <Icon name="schedule" className="mt-0.5 shrink-0 text-lg text-[#ffcf70]" />
                <span>Layanan: {SCHOOL_INFO.serviceHours}</span>
              </p>
            </div>
          </div>

          <div>
            <h4 className="font-display font-semibold text-white">Navigasi</h4>
            <div className="mt-3 space-y-2 text-sm">
              {navLinks.map((link) => (
                <Link className="block hover:text-[#ffcf70]" key={link.to} to={link.to}>
                  {link.label}
                </Link>
              ))}
            </div>
          </div>

          <div>
            <h4 className="font-display font-semibold text-white">Kontak Resmi</h4>
            <div className="mt-3 space-y-3 text-sm">
              <a href={whatsappLink(contact.phone) || `tel:${contact.phone}`} target="_blank" rel="noopener noreferrer" aria-label="Chat WhatsApp sekolah" className="flex items-center gap-2.5 hover:text-[#ffcf70]">
                <Icon name="chat" className="shrink-0 text-lg text-[#ffcf70]" />
                <span>WhatsApp {formatPhoneDisplay(contact.phone)}</span>
              </a>
              <EmailLink email={contact.email} tone="dark" className="flex items-center gap-2.5 break-all hover:text-[#ffcf70]">
                <EmailSvgIcon className="h-[18px] w-[18px] shrink-0 text-[#ffcf70]" />
                <span>{contact.email}</span>
              </EmailLink>
              <a href={SCHOOL_INFO.instagramUrl} target="_blank" rel="noreferrer" className="flex items-center gap-2.5 hover:text-[#ffcf70]">
                <InstagramSvgIcon className="h-[18px] w-[18px] shrink-0 text-[#ffcf70]" />
                <span>{SCHOOL_INFO.instagramHandle}</span>
              </a>
            </div>
          </div>
        </div>

        <div className="border-t border-white/10 px-4 py-4 text-xs text-blue-200 sm:px-6">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 text-center sm:flex-row">
            <span>© {new Date().getFullYear()} {SCHOOL_INFO.name}. Hak Cipta Dilindungi.</span>
            <div className="flex flex-wrap items-center justify-center gap-4">
              <EmailLink email={contact.email} tone="dark" className="inline-flex items-center gap-1.5 hover:text-[#ffcf70]">
                <EmailSvgIcon className="h-3.5 w-3.5 text-[#ffcf70]" />
                <span>{contact.email}</span>
              </EmailLink>
              <a href={SCHOOL_INFO.instagramUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 hover:text-[#ffcf70]">
                <InstagramSvgIcon className="h-3.5 w-3.5 text-[#ffcf70]" />
                <span>{SCHOOL_INFO.instagramHandle}</span>
              </a>
              <span className="inline-flex items-center gap-1.5">
                <Icon name="schedule" className="text-sm text-[#ffcf70]" />
                <span>Layanan: {SCHOOL_INFO.serviceHours}</span>
              </span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
