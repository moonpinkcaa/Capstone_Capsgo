import { useEffect, useState } from 'react';
import api from '../../lib/api';
import { SCHOOL_INFO, resolveSchoolAddress, resolveSchoolName } from '../../lib/schoolInfo';
import EmailLink from '../../components/EmailLink';

type Profile = { schoolName?: string; shortDescription?: string; history?: string; vision?: string; mission?: string; address?: string; publicEmail?: string | null };
type Staff = { id: number; fullName: string; position?: string; photoPath?: string; publicBio?: string };
type OrgPerson = { role: string; name?: string; photoPath?: string };

const staffPhotoFallbacks = ['/logo-sekolah.png'];

const leadership: OrgPerson[] = [
  { role: 'Kepala Sekolah', name: 'Adin Sarfani, S.Pd', photoPath: '/karyawan/foto/kepala-sekolah-adin.jpg' },
  { role: 'Unit Perpustakaan', name: 'Birda Hayya Risyanti', photoPath: '/karyawan/foto/birda-perpustakaan.jpg' },
  { role: 'Tata Usaha', name: 'Selpia Herry Khadi Abdul Gani, A.M.P', photoPath: '/karyawan/foto/selpia-tata-usaha.jpg' },
];

const classTeachers = [
  { title: 'Guru Kelas I', people: [{ role: 'I A', name: 'Muhamad Dhafa Qilano Fardilla, S.Pd', photoPath: '/karyawan/foto/dhafa-i-a.jpg' }, { role: 'I B', name: 'Siti Komariah, S.Pd', photoPath: '/karyawan/foto/siti-komariah-i-b.jpg' }] },
  { title: 'Guru Kelas II', people: [{ role: 'II A', name: 'Dwiky Candra Kusuma, S.Pd', photoPath: '/karyawan/foto/dwiky-ii-a.jpg' }, { role: 'II B', name: 'Heldawati, S.Pd', photoPath: '/karyawan/foto/heldawati-ii-b.jpg' }] },
  { title: 'Guru Kelas III', people: [{ role: 'III A', name: 'Ismi Hidayah, S.Pd', photoPath: '/karyawan/foto/ismi-hidayah-iii-a.jpg' }, { role: 'III B', name: 'Siti Hafiyah, S.Pd', photoPath: '/karyawan/foto/siti-hafiyah-iii-b.jpg' }, { role: 'III C', name: 'Henryanti, S.Pd', photoPath: '/karyawan/foto/henryanti-iii-c.jpg' }] },
  { title: 'Guru Kelas IV', people: [{ role: 'IV A', name: 'Wiedyana Mujiyono, S.Pd', photoPath: '/karyawan/foto/wiedyana-iv-a.jpg' }, { role: 'IV B', name: 'Siti Suraedah, S.Pd', photoPath: '/karyawan/foto/siti-suraedah-iv-b.jpg' }, { role: 'IV C', name: 'Irma Yusardi, S.Pd', photoPath: '/karyawan/foto/irma-yusardi-iv-c.jpg' }] },
  { title: 'Guru Kelas V', people: [{ role: 'V A', name: 'Isnawati, S.Pd', photoPath: '/karyawan/foto/isnawati-v-a.jpg' }, { role: 'V B', name: 'Herlina, S.Pd., SD', photoPath: '/karyawan/foto/herlina-v-b.jpg' }] },
  { title: 'Guru Kelas VI', people: [{ role: 'VI A', name: 'Siswanto, S.Pd., SD', photoPath: '/karyawan/foto/siswanto-vi-a.jpg' }, { role: 'VI B', name: 'Armianty Syam, S.Pd', photoPath: '/karyawan/foto/armianty-vi-b.jpg' }, { role: 'VI C', name: 'Linsa Arni Sumarni', photoPath: '/karyawan/foto/linsa-vi-c.jpg' }] },
];

const subjectTeachers: OrgPerson[] = [
  { role: 'Guru Penjaskes', name: 'Ibnu Amrullah, S.Pd', photoPath: '/karyawan/foto/ibnu-amrullah-penjaskes.jpg' },
  { role: 'Guru Penjaskes', name: 'Resky Pangestu, S.Or', photoPath: '/karyawan/foto/resky-pangestu-penjaskes.jpg' },
  { role: 'Guru Agama Islam', name: 'M. Haris Marian, S.Ag', photoPath: '/karyawan/foto/haris-marian-agama.jpg' },
  { role: 'Guru Agama Islam', name: 'Ramida Hayatunnisa, S.Pd', photoPath: '/karyawan/foto/ramida-agama.jpg' },
  { role: 'Guru Bahasa Inggris', name: 'Eva Widyawati, S.P', photoPath: '/karyawan/foto/eva-bahasa-inggris.jpg' },
];

const schoolStaff: Staff[] = [
  { id: -1, fullName: leadership[0].name!, position: leadership[0].role, photoPath: leadership[0].photoPath },
  { id: -2, fullName: leadership[1].name!, position: leadership[1].role, photoPath: leadership[1].photoPath },
  ...classTeachers.flatMap((group) => group.people.filter((person) => person.photoPath).map((person, index) => ({ id: -(10 + group.title.length * 10 + index), fullName: person.name!, position: `${group.title} ${person.role}`, photoPath: person.photoPath }))),
  ...subjectTeachers.filter((person) => person.photoPath).map((person, index) => ({ id: -(100 + index), fullName: person.name!, position: person.role, photoPath: person.photoPath })),
  { id: -200, fullName: leadership[2].name!, position: leadership[2].role, photoPath: leadership[2].photoPath },
  { id: -201, fullName: 'S.A. Aboudin', position: 'Penjaga sekolah', photoPath: '/karyawan/foto/satpam-aboudin.jpg' },
];

function Icon({ name, className = '' }: { name: string; className?: string }) {
  return <span className={`material-symbols-outlined ${className}`}>{name}</span>;
}

function EmailSvgIcon({ className = 'h-[18px] w-[18px]' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect width="20" height="16" x="2" y="4" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  );
}

function InstagramSvgIcon({ className = 'h-[18px] w-[18px]' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

function SafeImage({ src, alt, className, fallback = '/logo-sekolah.png' }: { src: string; alt: string; className: string; fallback?: string }) {
  return <img src={src} alt={alt} className={className} onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = fallback; }} />;
}

function OrgPersonBox({
  person,
  photoPath,
  tone = 'blue',
}: {
  person: OrgPerson;
  photoPath?: string;
  tone?: 'navy' | 'blue' | 'sky' | 'slate';
}) {
  const tones = {
    navy: 'bg-[#1e3a8a]',
    blue: 'bg-[#2563eb]',
    sky: 'bg-[#0284c7]',
    slate: 'bg-[#334155]',
  };
  return (
    <div className="flex items-stretch overflow-hidden rounded-md border border-[#cbd5e1] bg-white shadow-xs transition hover:border-blue-400 hover:shadow-md">
      <div className="h-[88px] w-[66px] shrink-0 overflow-hidden bg-[#eff6ff]">
        <SafeImage
          src={person.photoPath || photoPath || '/logo-sekolah.png'}
          alt={person.name || person.role}
          className="h-full w-full object-cover object-top"
        />
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className={`${tones[tone]} px-2.5 py-1.5 text-center text-[10px] font-extrabold uppercase tracking-wider text-white`}>
          {person.role}
        </div>
        <div className="flex flex-1 items-center justify-center px-2.5 py-2">
          <p className="text-center text-xs font-semibold leading-snug text-[#1e293b]">
            {person.name || 'Belum diisi'}
          </p>
        </div>
      </div>
    </div>
  );
}

function SchoolOrgChart() {
  return (
    <div className="w-full rounded-md border border-[#cbd5e1] bg-[#f8fafc] p-3 shadow-sm sm:p-7">
      <div className="w-full rounded-md border border-[#e2e8f0] bg-white p-4 sm:p-8">
        <div className="text-center">
          <span className="text-[11px] font-bold uppercase tracking-[.2em] text-[#2563eb]">Bagan Resmi</span>
          <h3 className="mt-1 font-display text-lg font-extrabold tracking-wide text-[#1e3a8a] sm:text-2xl">
            STRUKTUR ORGANISASI SEKOLAH
          </h3>
          <div className="mx-auto mt-3 h-1 w-20 rounded-full bg-[#2563eb]" />
        </div>

        {/* Tier 1: Kepala Sekolah (tengah) */}
        <div className="mx-auto mt-8 max-w-xs">
          <OrgPersonBox person={leadership[0]} tone="navy" />
        </div>

        {/* Connector trunk */}
        <div className="mx-auto h-7 w-0.5 bg-[#94a3b8]" />

        {/* Tier 2: Unit Perpustakaan & Tata Usaha */}
        <div className="relative mx-auto grid max-w-2xl grid-cols-1 gap-4 border-t-2 border-[#94a3b8] pt-5 sm:grid-cols-2 sm:gap-8">
          <span className="absolute -top-5 left-1/2 hidden h-5 w-0.5 -translate-x-1/2 bg-[#94a3b8] sm:block" />
          <OrgPersonBox person={leadership[1]} tone="blue" />
          <OrgPersonBox person={leadership[2]} tone="blue" />
        </div>

        {/* Connector to Guru Kelas */}
        <div className="mx-auto h-8 w-0.5 bg-[#94a3b8]" />

        {/* Tier 3: Guru Kelas (3 kolom per baris agar lapang & foto rapi) */}
        <div className="border-t-2 border-[#94a3b8] pt-6">
          <h4 className="text-center font-display text-sm font-extrabold uppercase tracking-wider text-[#1e3a8a]">
            Guru Kelas
          </h4>
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {classTeachers.map((group) => (
              <div key={group.title} className="min-w-0 rounded-md border border-[#cbd5e1] bg-[#eff6ff]/70 p-3">
                <h5 className="mb-3 rounded-sm bg-[#1e40af] px-2.5 py-2 text-center text-xs font-extrabold uppercase tracking-wide text-white">
                  {group.title}
                </h5>
                <div className="space-y-2.5">
                  {group.people.map((person) => (
                    <OrgPersonBox key={`${person.role}-${person.name}`} person={person} tone="blue" />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Tier 4: Guru Mata Pelajaran */}
        <div className="mt-8 border-t border-[#e2e8f0] pt-6">
          <h4 className="mb-4 text-center font-display text-sm font-extrabold uppercase tracking-wider text-[#1e3a8a]">
            Guru Mata Pelajaran
          </h4>
          <div className="flex flex-wrap justify-center gap-4">
            {subjectTeachers.map((person) => (
              <div key={`${person.role}-${person.name}`} className="w-full sm:w-[calc(50%-0.5rem)] lg:w-[calc(33.333%-0.7rem)]">
                <OrgPersonBox person={person} tone="sky" />
              </div>
            ))}
          </div>
        </div>

        {/* Tier 5: Penjaga Sekolah */}
        <div className="mt-8 flex flex-col items-center border-t border-[#e2e8f0] pt-6">
          <div className="w-full max-w-xs">
            <OrgPersonBox person={{ role: 'Penjaga Sekolah', name: 'S.A. Aboudin' }} photoPath="/karyawan/foto/satpam-aboudin.jpg" tone="slate" />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function SchoolProfile() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [staff, setStaff] = useState<Staff[]>(schoolStaff);

  useEffect(() => {
    api.get('/public/school-profile').then((response) => setProfile(response.data)).catch(() => setProfile({}));
    api.get('/public/teachers').then((response) => {
      if (!response.data.length) return;
      const localByName = new Map(schoolStaff.map((person) => [person.fullName.toLocaleLowerCase(), person]));
      const databaseStaff: Staff[] = response.data.map((person: Staff) => {
        const local = localByName.get(person.fullName.toLocaleLowerCase());
        return { ...local, ...person, photoPath: person.photoPath || local?.photoPath };
      });
      const databaseNames = new Set(databaseStaff.map((person) => person.fullName.toLocaleLowerCase()));
      setStaff([...databaseStaff, ...schoolStaff.filter((person) => !databaseNames.has(person.fullName.toLocaleLowerCase()))]);
    }).catch(() => undefined);
  }, []);

  const schoolName = resolveSchoolName(profile?.schoolName);
  const address = resolveSchoolAddress(profile?.address);
  const vision = profile?.vision || SCHOOL_INFO.vision;
  const mission = profile?.mission || SCHOOL_INFO.mission;
  const mapQuery = address === SCHOOL_INFO.address ? SCHOOL_INFO.mapQuery : address;

  return (
    <div className="min-h-screen bg-[#fbfaf6] text-[#0f172a]">
      <section className="bg-[#1e40af] px-5 py-16 text-white sm:px-8 sm:py-20"><div className="mx-auto max-w-6xl"><span className="text-xs font-bold uppercase tracking-[.2em] text-[#ffcf70]">Profil sekolah</span><h1 className="mt-3 max-w-3xl font-display text-4xl font-extrabold leading-tight sm:text-5xl">{schoolName}</h1><p className="mt-3 inline-block rounded bg-white/15 px-3 py-1 text-xs font-bold text-[#ffcf70]">Akreditasi {SCHOOL_INFO.accreditation}</p>{profile?.shortDescription && <p className="mt-4 max-w-2xl text-sm leading-7 text-blue-100">{profile.shortDescription.replace(/Sekolah Dasar/gi, '').replace(/\s{2,}/g, ' ').trim()}</p>}</div></section>

      <main className="mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
        <section className="max-w-4xl space-y-7">
          <div><span className="text-xs font-bold uppercase tracking-[.18em] text-[#a66b05]">Arah sekolah</span><h2 className="mt-2 font-display text-2xl font-bold text-[#1e3a8a]">Visi</h2><p className="mt-3 text-sm leading-7 text-[#64748b]">{vision}</p></div>
          <div><h2 className="font-display text-2xl font-bold text-[#1e3a8a]">Misi</h2><p className="mt-3 whitespace-pre-line text-sm leading-7 text-[#64748b]">{mission}</p></div>
          {profile?.history && <div><h2 className="font-display text-2xl font-bold text-[#1e3a8a]">Sejarah singkat</h2><p className="mt-3 whitespace-pre-line text-sm leading-7 text-[#64748b]">{profile.history}</p></div>}
        </section>

        <section className="mt-20">
          <div className="mb-8"><span className="text-xs font-bold uppercase tracking-[.18em] text-[#a66b05]">Struktur organisasi</span><h2 className="mt-2 font-display text-3xl font-bold text-[#1e3a8a]">Susunan pengelola sekolah</h2><p className="mt-3 max-w-2xl text-sm leading-7 text-[#64748b]">Struktur organisasi sekolah berdasarkan dokumentasi yang tersedia.</p></div>
          <SchoolOrgChart />
        </section>

        <section className="mt-20"><div className="mb-8"><span className="text-xs font-bold uppercase tracking-[.18em] text-[#a66b05]">Keluarga sekolah</span><h2 className="mt-2 font-display text-3xl font-bold text-[#1e3a8a]">Guru dan tenaga kependidikan</h2><p className="mt-3 max-w-2xl text-sm leading-7 text-[#64748b]">Kenali para pendidik dan tenaga kependidikan yang mendampingi setiap proses belajar di sekolah.</p></div><div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">{staff.map((person) => <article key={person.id} className="group overflow-hidden rounded-sm border border-[#cbd5e1] bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg"><div className="relative aspect-[3/4] overflow-hidden bg-[#dbeafe]"><SafeImage src={person.photoPath || staffPhotoFallbacks[0]} alt={person.fullName} className="h-full w-full object-cover object-top transition duration-500 group-hover:scale-105" /><div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/65 to-transparent p-4 pt-16"><Icon name="person" className="text-2xl text-[#ffcf70]" /></div></div><div className="p-5"><h3 className="font-display text-lg font-bold text-[#1e3a8a]">{person.fullName}</h3><p className="mt-2 text-sm font-semibold text-[#a66b05]">{person.position || 'Tenaga pendidik'}</p>{person.publicBio && <p className="mt-3 text-sm leading-6 text-[#64748b]">{person.publicBio}</p>}</div></article>)}</div></section>

        <section className="mt-20 border-t border-[#cbd5e1] pt-10">
          <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
            <div>
              <span className="text-xs font-bold uppercase tracking-[.18em] text-[#a66b05]">Lokasi</span>
              <h2 className="mt-2 font-display text-2xl font-bold text-[#1e3a8a]">Alamat sekolah</h2>
              <p className="mt-3 flex items-start gap-2 text-sm leading-7 text-[#64748b]">
                <Icon name="location_on" className="mt-0.5 shrink-0 text-xl text-[#2563eb]" />
                <span>{address}</span>
              </p>
              <div className="mt-4 space-y-2 text-sm text-[#64748b]">
                <p className="flex items-center gap-2"><Icon name="verified" className="text-lg text-[#2563eb]" /><span>Akreditasi: <strong className="text-[#1e3a8a]">{SCHOOL_INFO.accreditation}</strong></span></p>
                <p className="flex items-center gap-2"><Icon name="schedule" className="text-lg text-[#2563eb]" /><span>Layanan: {SCHOOL_INFO.serviceHours}</span></p>
                <p className="flex items-center gap-2"><EmailSvgIcon className="h-[18px] w-[18px] shrink-0 text-[#2563eb]" /><EmailLink email={profile?.publicEmail || SCHOOL_INFO.email} className="break-all hover:text-[#2563eb]" /></p>
                <p className="flex items-center gap-2"><InstagramSvgIcon className="h-[18px] w-[18px] shrink-0 text-[#2563eb]" /><a href={SCHOOL_INFO.instagramUrl} target="_blank" rel="noreferrer" className="text-[#2563eb] hover:underline">{SCHOOL_INFO.instagramHandle}</a></p>
              </div>
            </div>
            <div className="overflow-hidden border border-[#cbd5e1] bg-white shadow-sm">
              <iframe title={`Lokasi ${schoolName}`} src={`https://www.google.com/maps?q=${encodeURIComponent(mapQuery)}&output=embed`} className="h-64 w-full border-0 sm:h-72" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
              <div className="flex items-center justify-between gap-4 p-3.5">
                <span className="text-xs text-[#64748b]">Lihat lokasi sekolah</span>
                <a href={`https://maps.google.com/?q=${encodeURIComponent(mapQuery)}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm font-bold text-[#2563eb] hover:underline">Buka Maps <Icon name="arrow_forward" className="text-base" /></a>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
