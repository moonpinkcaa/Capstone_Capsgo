import { useEffect, useState } from 'react';
import api from '../../lib/api';
import { SCHOOL_INFO, resolveSchoolAddress, resolveSchoolName } from '../../lib/schoolInfo';

function Icon({ name, className = '' }: { name: string; className?: string }) {
  return <span className={`material-symbols-outlined ${className}`}>{name}</span>;
}

function EmailSvgIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect width="20" height="16" x="2" y="4" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  );
}

function InstagramSvgIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

export default function Contact() {
  const [profile, setProfile] = useState<any>(null);
  useEffect(() => {
    api.get('/public/school-profile').then((r) => setProfile(r.data)).catch(() => setProfile({}));
  }, []);

  const schoolName = resolveSchoolName(profile?.schoolName);
  const address = resolveSchoolAddress(profile?.address);
  const phone = profile?.publicPhone || SCHOOL_INFO.phone;
  const email = profile?.publicEmail || SCHOOL_INFO.email;
  const mapQuery = address === SCHOOL_INFO.address ? SCHOOL_INFO.mapQuery : address;

  return (
    <div className="min-h-screen bg-[#fbfaf6] text-[#0f172a]">
      <section className="bg-[#1e40af] px-5 py-16 text-white sm:px-8 sm:py-20">
        <div className="mx-auto max-w-6xl">
          <span className="text-xs font-bold uppercase tracking-[.2em] text-[#ffcf70]">Hubungi kami</span>
          <h1 className="mt-3 font-display text-4xl font-extrabold sm:text-5xl">Kontak {schoolName}</h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-blue-100">
            Informasi alamat dan saluran resmi sekolah untuk keperluan komunikasi, layanan, dan informasi akademik.
          </p>
        </div>
      </section>

      <main className="mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
        <div className="grid gap-8 lg:grid-cols-2">
          <section className="border border-[#cbd5e1] bg-white p-6 shadow-sm sm:p-8">
            <span className="text-xs font-bold uppercase tracking-[.18em] text-[#a66b05]">Informasi & Kontak Sekolah</span>
            <h2 className="mt-2 font-display text-2xl font-bold text-[#1e3a8a]">{schoolName}</h2>
            <p className="mt-2 inline-flex items-center gap-1.5 rounded bg-[#eff6ff] px-3 py-1 text-xs font-bold text-[#1d4ed8]">
              <Icon name="verified" className="text-base" /> Akreditasi: {SCHOOL_INFO.accreditation}
            </p>

            <div className="mt-6 space-y-5 border-t border-[#e2e8f0] pt-6">
              <div className="flex items-start gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center bg-[#eff6ff] text-[#2563eb]">
                  <Icon name="location_on" className="text-xl" />
                </span>
                <div>
                  <span className="block text-xs font-bold uppercase tracking-wide text-[#64748b]">Alamat Sekolah</span>
                  <p className="mt-1 text-sm leading-6 text-[#0f172a]">{address}</p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center bg-[#eff6ff] text-[#2563eb]">
                  <Icon name="schedule" className="text-xl" />
                </span>
                <div>
                  <span className="block text-xs font-bold uppercase tracking-wide text-[#64748b]">Jam Layanan</span>
                  <p className="mt-1 text-sm font-medium text-[#0f172a]">{SCHOOL_INFO.serviceHours}</p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center bg-[#eff6ff] text-[#2563eb]">
                  <Icon name="call" className="text-xl" />
                </span>
                <div>
                  <span className="block text-xs font-bold uppercase tracking-wide text-[#64748b]">Nomor Handphone / Telepon</span>
                  <a href={`tel:${phone}`} className="mt-1 inline-block text-sm font-semibold text-[#1e3a8a] hover:text-[#2563eb] hover:underline">
                    {phone}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center bg-[#eff6ff] text-[#2563eb]">
                  <EmailSvgIcon className="h-5 w-5" />
                </span>
                <div>
                  <span className="block text-xs font-bold uppercase tracking-wide text-[#64748b]">Email</span>
                  <a href={`mailto:${email}`} className="mt-1 inline-block text-sm font-semibold text-[#1e3a8a] hover:text-[#2563eb] hover:underline">
                    {email}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center bg-[#eff6ff] text-[#2563eb]">
                  <InstagramSvgIcon className="h-5 w-5" />
                </span>
                <div>
                  <span className="block text-xs font-bold uppercase tracking-wide text-[#64748b]">Instagram</span>
                  <a href={SCHOOL_INFO.instagramUrl} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-sm font-semibold text-[#2563eb] hover:underline">
                    {SCHOOL_INFO.instagramHandle}
                    <Icon name="arrow_outward" className="text-base" />
                  </a>
                </div>
              </div>
            </div>
          </section>

          <section className="overflow-hidden border border-[#cbd5e1] bg-white shadow-sm">
            <iframe
              title={`Peta Lokasi ${schoolName}`}
              src={`https://www.google.com/maps?q=${encodeURIComponent(mapQuery)}&output=embed`}
              className="h-80 w-full border-0 lg:h-[calc(100%-3.5rem)]"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
            <div className="flex items-center justify-between gap-4 border-t border-[#e2e8f0] px-5 py-3.5">
              <span className="text-xs text-[#64748b]">Lokasi {schoolName}</span>
              <a
                href={`https://maps.google.com/?q=${encodeURIComponent(mapQuery)}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-sm font-bold text-[#2563eb] hover:underline"
              >
                Buka Google Maps <Icon name="arrow_forward" className="text-base" />
              </a>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
