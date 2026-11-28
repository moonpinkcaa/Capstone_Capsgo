import { useEffect, useState } from 'react';
import api from '../../lib/api';

type Profile = { schoolName?: string; shortDescription?: string; history?: string; vision?: string; mission?: string; address?: string };
type Staff = { id: number; fullName: string; position?: string; photoPath?: string; publicBio?: string };
type OrgPerson = { role: string; name?: string; photoPath?: string };

const staffPhotoFallbacks = ['/logo-sekolah.png'];

const leadership: OrgPerson[] = [
  { role: 'Kepala Sekolah', name: 'Adin Sarfani, S.Pd', photoPath: '/karyawan/foto/kepala-sekolah.jpeg' },
  { role: 'Dewan / Komite Sekolah', photoPath: '/karyawan/komite.png' },
  { role: 'Unit Perpustakaan', name: 'Binda Harya Pusyanti', photoPath: '/karyawan/perpustakaan.png' },
  { role: 'Tata Usaha', name: 'Selpia Herry Khadi Abdul Gani, A.M.P', photoPath: '/karyawan/foto/tata-usaha.jpeg' },
];

const classTeachers = [
  { title: 'Guru Kelas I', people: [{ role: 'I A', name: 'Muhamad Dhafa Qilano Fardilla, S.Pd' }, { role: 'I B', name: 'Siti Komariah, S.Pd', photoPath: '/karyawan/foto/guru-kelas-i-b.jpeg' }] },
  { title: 'Guru Kelas II', people: [{ role: 'II A', name: 'Dwiky Candra Kusuma, S.Pd' }, { role: 'II B', name: 'Heldawati, S.Pd', photoPath: '/karyawan/foto/guru-kelas-ii-b.jpeg' }] },
  { title: 'Guru Kelas III', people: [{ role: 'III A', name: 'Ismi Hidayah, S.Pd', photoPath: '/karyawan/foto/guru-kelas-iii-a.jpeg' }, { role: 'III B', name: 'Siti Hafiyah, S.Pd', photoPath: '/karyawan/foto/guru-kelas-iii-b.jpeg' }, { role: 'III C', name: 'Henryanti, S.Pd', photoPath: '/karyawan/foto/guru-kelas-iii-c.jpeg' }] },
  { title: 'Guru Kelas IV', people: [{ role: 'IV A', name: 'Wiedyana Mujiyono, S.Pd', photoPath: '/karyawan/foto/guru-kelas-iv-a.jpeg' }, { role: 'IV B', name: 'Siti Suraedah, S.Pd', photoPath: '/karyawan/foto/guru-kelas-iv-b.jpeg' }, { role: 'IV C', name: 'Irma Yusardi, S.Pd', photoPath: '/karyawan/foto/guru-kelas-iv-c.jpeg' }] },
  { title: 'Guru Kelas V', people: [{ role: 'V A', name: 'Isnawati, S.Pd', photoPath: '/karyawan/foto/guru-kelas-v-a.jpeg' }, { role: 'V B', name: 'Herlina, S.Pd., SD', photoPath: '/karyawan/foto/guru-kelas-v-b.jpeg' }] },
  { title: 'Guru Kelas VI', people: [{ role: 'VI A', name: 'Siswanto, S.Pd., SD', photoPath: '/karyawan/foto/guru-kelas-vi-a.jpeg' }, { role: 'VI B', name: 'Armianty Syam, S.Pd', photoPath: '/karyawan/foto/guru-kelas-vi-b.jpeg' }, { role: 'VI C', name: 'Linsa Arni Sumarni', photoPath: '/karyawan/foto/guru-kelas-vi-c.jpeg' }] },
];

const subjectTeachers: OrgPerson[] = [
  { role: 'Guru Penjaskes', name: 'Ibnu Amrullah, S.Pd', photoPath: '/karyawan/foto/guru-penjaskes.jpeg' },
  { role: 'Guru Penjaskes', name: 'Resky Pangestu, S.Or', photoPath: '/karyawan/foto/guru-penjaskes.jpeg' },
  { role: 'Guru Agama Islam', name: 'M. Haris Marian, S.Ag', photoPath: '/karyawan/foto/guru-agama.jpeg' },
  { role: 'Guru Agama Islam', name: 'Ramida Hayatunnisa, S.Pd' },
  { role: 'Guru Bahasa Inggris', name: 'Eva Widyawati, S.P' },
];

const schoolStaff: Staff[] = [
  { id: -1, fullName: leadership[0].name!, position: leadership[0].role, photoPath: leadership[0].photoPath },
  ...classTeachers.flatMap((group) => group.people.filter((person) => person.photoPath).map((person, index) => ({ id: -(10 + group.title.length * 10 + index), fullName: person.name!, position: `${group.title} ${person.role}`, photoPath: person.photoPath }))),
  ...subjectTeachers.filter((person) => person.photoPath).map((person, index) => ({ id: -(100 + index), fullName: person.name!, position: person.role, photoPath: person.photoPath })),
  { id: -200, fullName: leadership[3].name!, position: leadership[3].role, photoPath: leadership[3].photoPath },
  { id: -201, fullName: 'S.A. Aboudin', position: 'Penjaga sekolah', photoPath: '/karyawan/foto/satpam.jpeg' },
];

function Icon({ name, className = '' }: { name: string; className?: string }) {
  return <span className={`material-symbols-outlined ${className}`}>{name}</span>;
}

function SafeImage({ src, alt, className, fallback = '/logo-sekolah.png' }: { src: string; alt: string; className: string; fallback?: string }) {
  return <img src={src} alt={alt} className={className} onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = fallback; }} />;
}

function OrgPersonBox({ person, photoPath, accent = 'rose' }: { person: OrgPerson; photoPath?: string; accent?: 'rose' | 'green' | 'gold' }) {
  const accents = { rose: 'bg-[#bd3159]', green: 'bg-[#126b5b]', gold: 'bg-[#e4b52d]' };
  return <div className="flex min-h-[80px] overflow-hidden border border-[#9aa39c] bg-white shadow-sm"><SafeImage src={person.photoPath || photoPath || '/karyawan/guru-1.png'} alt={person.name || person.role} className="aspect-[3/4] w-[60px] shrink-0 self-center object-cover object-top" /><div className="min-w-0 flex-1 self-center"><div className={`${accents[accent]} px-2 py-1 text-center text-[10px] font-extrabold uppercase leading-4 text-white`}>{person.role}</div><p className="px-2 py-1 text-center text-[10px] font-semibold leading-4 text-[#36443c]">{person.name || 'Belum diisi'}</p></div></div>;
}

function SchoolOrgChart() {
  return <div className="w-full border border-[#d8d2bd] bg-[#eee9d9] p-2 shadow-sm sm:p-5"><div className="w-full bg-[#faf8ef] p-3 sm:p-6">
    <h3 className="text-center font-display text-lg font-extrabold tracking-wide text-[#304b55] sm:text-2xl">STRUKTUR ORGANISASI SEKOLAH</h3>

    <div className="mx-auto mt-6 grid max-w-4xl grid-cols-1 items-center gap-3 sm:grid-cols-3">
      <div className="hidden sm:block" />
      <OrgPersonBox person={leadership[0]} accent="green" />
      <OrgPersonBox person={leadership[1]} accent="green" />
    </div>
    <div className="mx-auto h-6 w-px bg-[#68746b]" />
    <div className="relative mx-auto grid max-w-4xl grid-cols-1 gap-3 border-t border-[#68746b] pt-4 sm:grid-cols-2 sm:gap-8">
      <span className="absolute -top-4 left-1/2 hidden h-4 border-l border-[#68746b] sm:block" />
      <OrgPersonBox person={leadership[2]} accent="green" />
      <OrgPersonBox person={leadership[3]} accent="green" />
    </div>

    <div className="mx-auto h-8 w-px bg-[#68746b]" />
    <div className="border-t border-[#68746b] pt-5">
      <h4 className="text-center font-display text-sm font-extrabold uppercase tracking-wide text-[#173d32]">Guru kelas</h4>
      <div className="relative mt-4 pt-8">
        <svg className="pointer-events-none absolute inset-x-0 top-0 hidden h-8 w-full lg:block" viewBox="0 0 1200 32" preserveAspectRatio="none" aria-hidden="true"><path d="M600 0 V8 H100 V32 M600 8 H1100 V32 M300 8 V32 M500 8 V32 M700 8 V32 M900 8 V32" fill="none" stroke="#68746b" strokeWidth="1.5" /></svg>
        <svg className="pointer-events-none absolute inset-x-0 top-0 hidden h-8 w-full sm:block lg:hidden" viewBox="0 0 600 32" preserveAspectRatio="none" aria-hidden="true"><path d="M300 0 V8 H100 V32 M300 8 H500 V32" fill="none" stroke="#68746b" strokeWidth="1.5" /></svg>
        <svg className="pointer-events-none absolute inset-x-0 top-0 h-8 w-full sm:hidden" viewBox="0 0 400 32" preserveAspectRatio="none" aria-hidden="true"><path d="M200 0 V8 H100 V32 M200 8 H300 V32" fill="none" stroke="#68746b" strokeWidth="1.5" /></svg>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-6">{classTeachers.map((group) => <div key={group.title} className="min-w-0 border border-[#b9b4a6] bg-[#f1eee4] p-1.5 sm:p-2"><h5 className="mb-2 bg-[#bd3159] px-1 py-1.5 text-center text-[9px] font-extrabold uppercase text-white sm:text-[11px]">{group.title}</h5><div className="space-y-2">{group.people.map((person) => <OrgPersonBox key={`${person.role}-${person.name}`} person={person} />)}</div></div>)}</div>
      </div>
    </div>

    <div className="mt-7 border-t border-[#68746b] pt-5"><h4 className="mb-3 text-center font-display text-sm font-extrabold uppercase tracking-wide text-[#173d32]">Guru mata pelajaran</h4><div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">{subjectTeachers.map((person) => <OrgPersonBox key={`${person.role}-${person.name}`} person={person} />)}</div></div>
    <div className="mt-6 grid grid-cols-1 gap-2 border-t border-[#68746b] pt-5 sm:grid-cols-3"><div className="bg-[#2ca5bd] px-3 py-3 text-center font-display text-sm font-extrabold text-[#102e36]">SISWA</div><div className="bg-[#2ca5bd] px-3 py-3 text-center font-display text-sm font-extrabold text-[#102e36]">MASYARAKAT SEKITAR</div><OrgPersonBox person={{ role: 'Penjaga', name: 'S.A. Aboudin' }} photoPath="/karyawan/penjaga.png" accent="gold" /></div>
  </div></div>;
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

  const schoolName = profile?.schoolName || 'SDN 003 Samarinda';

  return (
    <div className="min-h-screen bg-[#fbfaf6] text-[#17201d]">
      <section className="bg-[#173d32] px-5 py-16 text-white sm:px-8 sm:py-20"><div className="mx-auto max-w-6xl"><span className="text-xs font-bold uppercase tracking-[.2em] text-[#ffcf70]">Profil sekolah</span><h1 className="mt-3 max-w-3xl font-display text-4xl font-extrabold leading-tight sm:text-5xl">{schoolName}</h1>{profile?.shortDescription && <p className="mt-4 max-w-2xl text-sm leading-7 text-[#c9d8ce]">{profile.shortDescription.replace(/Sekolah Dasar/gi, '').replace(/\s{2,}/g, ' ').trim()}</p>}</div></section>

      <main className="mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
        <section className="max-w-4xl space-y-7">
          {profile?.vision && <div><span className="text-xs font-bold uppercase tracking-[.18em] text-[#a66b05]">Arah sekolah</span><h2 className="mt-2 font-display text-2xl font-bold text-[#173d32]">Visi</h2><p className="mt-3 text-sm leading-7 text-[#68736d]">{profile.vision}</p></div>}
          {profile?.mission && <div><h2 className="font-display text-2xl font-bold text-[#173d32]">Misi</h2><p className="mt-3 whitespace-pre-line text-sm leading-7 text-[#68736d]">{profile.mission}</p></div>}
          {profile?.history && <div><h2 className="font-display text-2xl font-bold text-[#173d32]">Sejarah singkat</h2><p className="mt-3 whitespace-pre-line text-sm leading-7 text-[#68736d]">{profile.history}</p></div>}
        </section>

                <section className="mt-20">
          <div className="mb-8"><span className="text-xs font-bold uppercase tracking-[.18em] text-[#a66b05]">Struktur organisasi</span><h2 className="mt-2 font-display text-3xl font-bold text-[#173d32]">Susunan pengelola sekolah</h2><p className="mt-3 max-w-2xl text-sm leading-7 text-[#68736d]">Struktur organisasi sekolah berdasarkan dokumentasi yang tersedia.</p></div>
          <SchoolOrgChart />
        </section>

        <section className="mt-20"><div className="mb-8"><span className="text-xs font-bold uppercase tracking-[.18em] text-[#a66b05]">Keluarga sekolah</span><h2 className="mt-2 font-display text-3xl font-bold text-[#173d32]">Guru dan tenaga kependidikan</h2><p className="mt-3 max-w-2xl text-sm leading-7 text-[#68736d]">Kenali para pendidik dan tenaga kependidikan yang mendampingi setiap proses belajar di sekolah.</p></div><div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">{staff.map((person) => <article key={person.id} className="group overflow-hidden border border-[#dfe6df] bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg"><div className="relative aspect-[4/5] overflow-hidden bg-[#e8eee8]"><SafeImage src={person.photoPath || staffPhotoFallbacks[0]} alt={person.fullName} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" /><div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/65 to-transparent p-4 pt-16"><Icon name="person" className="text-2xl text-[#ffcf70]" /></div></div><div className="p-5"><h3 className="font-display text-lg font-bold text-[#173d32]">{person.fullName}</h3><p className="mt-2 text-sm font-semibold text-[#a66b05]">{person.position || 'Tenaga pendidik'}</p>{person.publicBio && <p className="mt-3 text-sm leading-6 text-[#68736d]">{person.publicBio}</p>}</div></article>)}</div></section>

        {profile?.address && <section className="mt-20 border-t border-[#dfe6df] pt-8"><span className="text-xs font-bold uppercase tracking-[.18em] text-[#a66b05]">Lokasi</span><h2 className="mt-2 font-display text-2xl font-bold text-[#173d32]">Alamat sekolah</h2><p className="mt-3 flex items-start gap-2 text-sm leading-7 text-[#68736d]"><Icon name="location_on" className="text-xl text-[#173d32]" />{profile.address}</p></section>}
      </main>
    </div>
  );
}
