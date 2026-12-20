import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../lib/api';
import { schoolAchievements } from '../../lib/schoolAchievements';
import { schoolExtracurriculars } from '../../lib/schoolExtracurriculars';
import { fallbackSchoolEvents, type SchoolEventItem } from '../../lib/schoolEvents';
import { SCHOOL_INFO, resolveSchoolAddress, resolveSchoolName } from '../../lib/schoolInfo';
import { formatPhoneDisplay, whatsappLink } from '../../lib/contact';
import EmailLink from '../../components/EmailLink';

type Profile = { schoolName?: string; shortDescription?: string; address?: string; publicPhone?: string; publicEmail?: string; vision?: string; mission?: string };
type Facility = { id: number; name: string; category?: string; description?: string; imagePath?: string };
type Activity = { id: string; name: string; description?: string; category?: string; imagePath: string };
type Achievement = { id: number; title: string; level?: string; category?: string; studentDisplayName?: string; imagePath?: string };

const fallbackFacilities: Facility[] = [
  { id: 1, name: 'Ruang Kelas', category: 'Akademik', description: 'Ruang belajar untuk mendukung kegiatan belajar mengajar.', imagePath: '/fasilitas%20sekolah/RUANG%20KELAS.jpg' },
  { id: 2, name: 'Perpustakaan', category: 'Literasi', description: 'Ruang membaca dan menemukan berbagai pengetahuan.', imagePath: '/fasilitas%20sekolah/PERPUSTAKAAN.jpg' },
  { id: 3, name: 'Lapangan Sekolah', category: 'Olahraga', description: 'Area untuk kegiatan olahraga dan aktivitas bersama.', imagePath: '/fasilitas%20sekolah/LAPANGAN_sekolah.jpg' },
  { id: 4, name: 'Aula Sekolah', category: 'Kegiatan', description: 'Ruang untuk kegiatan dan pertemuan sekolah.', imagePath: '/fasilitas%20sekolah/aula_sekolah.jpg' },
];

const heroImages = [
  '/bg_halamanawal/sekolah.jpeg',
  '/bg_halamanawal/guru.jpeg',
  '/bg_halamanawal/siswa.jpeg',
];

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

function HomeAchievementCard({ achievement, index }: { achievement: Achievement; index: number }) {
  const [isLandscape, setIsLandscape] = useState(false);
  const imageUrl = achievement.imagePath || ['/post_ig1png.png', '/postig_taruhditengah.png', '/post_ig2.png'][index];

  return (
    <article className={`group overflow-hidden border border-[#cbd5e1] bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg ${isLandscape ? 'lg:col-span-3' : 'lg:col-span-2'}`}>
      <div className={`relative overflow-hidden bg-[#dbeafe] ${isLandscape ? 'aspect-[4/3]' : 'aspect-[4/5]'}`}>
        <img src={imageUrl} alt={achievement.title} onLoad={(event) => setIsLandscape(event.currentTarget.naturalWidth > event.currentTarget.naturalHeight)} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-4 pt-16"><span className="inline-flex items-center gap-1 text-xs font-bold text-[#ffcf70]"><Icon name={index === 0 ? 'emoji_events' : 'military_tech'} className="text-base" /> {achievement.level || 'Prestasi'}</span></div>
      </div>
      <div className="p-5"><span className="text-[10px] font-bold uppercase tracking-[.16em] text-[#a66b05]">Prestasi / lomba</span><h3 className="mt-2 font-display text-lg font-bold leading-snug text-[#1e3a8a]">{achievement.title}</h3><p className="mt-3 text-sm text-[#64748b]"><span className="font-semibold text-[#1e3a8a]">Nama siswa:</span> {achievement.studentDisplayName || 'Belum diisi'}</p>{achievement.category && <span className="mt-4 inline-block bg-[#eff6ff] px-2.5 py-1 text-[11px] font-semibold text-[#475569]">{achievement.category}</span>}</div>
    </article>
  );
}

export default function Home() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [facilities] = useState(fallbackFacilities);
  const [activities] = useState<Activity[]>(schoolExtracurriculars.slice(0, 3));
  const [achievements] = useState<Achievement[]>(schoolAchievements.slice(0, 3));
  const [events, setEvents] = useState<SchoolEventItem[]>(fallbackSchoolEvents);
  const [heroIndex, setHeroIndex] = useState(0);

  useEffect(() => {
    api.get('/public/school-profile').then((response) => setProfile(response.data)).catch(() => undefined);
    api.get('/public/events').then((response) => {
      const saved: SchoolEventItem[] = response.data || [];
      if (!saved.length) return;
      const savedTitles = new Set(saved.map((item) => item.title.toLocaleLowerCase()));
      const remaining = fallbackSchoolEvents.filter((item) => !savedTitles.has(item.title.toLocaleLowerCase()));
      setEvents([...saved, ...remaining]);
    }).catch(() => undefined);
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setHeroIndex((current) => (current + 1) % heroImages.length);
    }, 5500);

    return () => window.clearInterval(timer);
  }, []);

  const schoolName = resolveSchoolName(profile?.schoolName);
  const address = resolveSchoolAddress(profile?.address);
  const phone = profile?.publicPhone || SCHOOL_INFO.phone;
  const email = profile?.publicEmail || SCHOOL_INFO.email;
  const mapQuery = address === SCHOOL_INFO.address ? SCHOOL_INFO.mapQuery : address;
  const galleryMoments = events.slice(0, 5);

  return (
    <div className="bg-[#fbfaf6] text-[#0f172a]">
      {/* Hero: foto besar, overlay, dan CTA singkat */}
      <section className="relative h-[calc(100svh-5rem)] min-h-[560px] overflow-hidden bg-[#00236f] text-white">
        <div className="absolute inset-0 flex h-full transition-transform duration-1000 ease-out" style={{ transform: `translateX(-${heroIndex * 100}%)` }}>
          {heroImages.map((image, index) => <div key={image} className="h-full min-w-full"><img src={image} alt={`Suasana sekolah ${index + 1}`} className="h-full w-full object-cover" /></div>)}
        </div>
        <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/55 to-black/15" />
        <div className="relative mx-auto flex h-full max-w-7xl items-center px-5 sm:px-8 lg:px-12">
           <div className="max-w-2xl pt-6">
             <h1 className="font-display text-4xl font-extrabold leading-[1.08] sm:text-6xl"><span className="mb-3 block text-xl font-semibold text-[#ffcf70] sm:text-2xl">{schoolName}</span>Membangun generasi unggul untuk masa depan.</h1>
            <div className="mt-8 flex flex-wrap gap-3"><Link to="/profil-sekolah" className="rounded-sm bg-[#f7b733] px-5 py-3 text-sm font-bold text-[#0f172a] transition hover:bg-[#ffcf70]">Tentang sekolah <Icon name="arrow_forward" className="ml-1 align-middle text-lg" /></Link><Link to="/fasilitas" className="rounded-sm border border-white/60 bg-white/10 px-5 py-3 text-sm font-semibold backdrop-blur transition hover:bg-white/20">Jelajahi fasilitas</Link></div>
          </div>
        </div>
        <div className="absolute bottom-7 right-5 flex gap-2 sm:right-8">
          {heroImages.map((image, index) => <button key={image} type="button" aria-label={`Tampilkan foto ${index + 1}`} onClick={() => setHeroIndex(index)} className={`h-2 transition-all ${heroIndex === index ? 'w-7 bg-[#f7b733]' : 'w-2 bg-white/70 hover:bg-white'}`} />)}
        </div>
        <a href="#tentang-sekolah" className="absolute bottom-5 left-1/2 flex -translate-x-1/2 flex-col items-center text-[11px] font-semibold tracking-wide text-white/85 transition hover:text-white">
          <span>Gulir untuk menjelajah</span>
          <Icon name="keyboard_arrow_down" className="mt-0.5 animate-bounce text-xl text-[#ffcf70]" />
        </a>
      </section>

      {/* Tentang sekolah: Visi & Misi langsung setelah hero */}
      <section id="tentang-sekolah" className="bg-[#fbfaf6] py-20">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 sm:px-8 lg:grid-cols-2 lg:items-center">
          <div className="overflow-hidden rounded-sm"><img src="/bg_halamanawal/guru.jpeg" alt={`Guru ${schoolName}`} className="h-[330px] w-full object-cover transition duration-500 hover:scale-105" /></div>
          <div>
            <span className="text-xs font-bold uppercase tracking-[.18em] text-[#a66b05]">Tentang sekolah</span>
            <h2 className="mt-2 font-display text-3xl font-bold leading-tight text-[#1e3a8a] sm:text-4xl">Visi dan Misi Sekolah</h2>
            <div className="mt-5 space-y-4">
              <div>
                <h3 className="font-display font-bold text-[#1e3a8a]">Visi</h3>
                <p className="mt-1.5 text-sm leading-6 text-[#64748b]">{SCHOOL_INFO.vision}</p>
              </div>
              <div>
                <h3 className="font-display font-bold text-[#1e3a8a]">Misi</h3>
                <ul className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {[
                    'Cerdas, terampil & berprestasi',
                    'Berkarakter, berakhlak & beriman',
                    'Kreatif, inovatif & berdaya saing',
                    'Ramah anak, bersih, sehat & asri',
                  ].map((point) => (
                    <li key={point} className="flex items-center gap-2 rounded-sm border border-[#dbeafe] bg-white px-3 py-2 text-xs font-semibold text-[#1e3a8a] shadow-xs">
                      <Icon name="check_circle" className="shrink-0 text-base text-[#2563eb]" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <div className="mt-7 grid grid-cols-2 gap-4 border-y border-[#cbd5e1] py-5 sm:grid-cols-5">
              <div><strong className="font-display text-2xl font-bold text-[#1e3a8a]">{SCHOOL_INFO.stats.teachers}</strong><span className="mt-1 block text-xs text-[#64748b]">Jumlah guru</span></div>
              <div><strong className="font-display text-2xl font-bold text-[#1e3a8a]">{SCHOOL_INFO.stats.staff}</strong><span className="mt-1 block text-xs text-[#64748b]">Jumlah staf</span></div>
              <div><strong className="font-display text-2xl font-bold text-[#1e3a8a]">{SCHOOL_INFO.stats.students}</strong><span className="mt-1 block text-xs text-[#64748b]">Jumlah siswa</span></div>
              <div><strong className="font-display text-2xl font-bold text-[#1e3a8a]">{SCHOOL_INFO.stats.classes}</strong><span className="mt-1 block text-xs text-[#64748b]">Jumlah kelas</span></div>
              <div><strong className="font-display text-2xl font-bold text-[#1e3a8a]">{SCHOOL_INFO.stats.accreditation}</strong><span className="mt-1 block text-xs text-[#64748b]">Akreditasi</span></div>
            </div>
            <Link to="/profil-sekolah" className="mt-6 inline-flex items-center gap-2 rounded-sm bg-[#2563eb] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#1d4ed8]">Baca profil sekolah <Icon name="arrow_forward" className="text-lg" /></Link>
          </div>
        </div>
      </section>

      {/* Highlight prestasi setelah Visi & Misi */}
      <section id="prestasi-highlight" className="bg-[#eff6ff] py-16">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="mb-7 flex items-end justify-between gap-4"><div><span className="text-xs font-bold uppercase tracking-[.18em] text-[#a66b05]">Prestasi sekolah</span><h2 className="mt-2 font-display text-3xl font-bold text-[#1e3a8a]">Prestasi terbaru</h2></div><Link to="/prestasi" className="hidden text-sm font-bold text-[#a66b05] sm:block">Lihat semua <Icon name="arrow_forward" className="align-middle text-lg" /></Link></div>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-6">{achievements.slice(0, 3).map((achievement, index) => <HomeAchievementCard key={achievement.id} achievement={achievement} index={index} />)}</div>
          <Link to="/prestasi" className="mt-5 flex items-center justify-center gap-1 text-sm font-bold text-[#a66b05] sm:hidden">Lihat semua prestasi <Icon name="arrow_forward" className="text-lg" /></Link>
        </div>
      </section>

      {/* Fasilitas */}
      <section id="fasilitas" className="bg-[#fbfaf6] py-20"><div className="mx-auto max-w-6xl px-5 sm:px-8"><div className="mb-8 flex items-end justify-between"><div><span className="text-xs font-bold uppercase tracking-[.18em] text-[#a66b05]">Fasilitas</span><h2 className="mt-2 font-display text-3xl font-bold text-[#1e3a8a]">Ruang belajar yang mendukung</h2></div><Link to="/fasilitas" className="hidden rounded-sm border border-[#2563eb] px-4 py-2 text-sm font-bold text-[#2563eb] transition hover:bg-[#2563eb] hover:text-white sm:block">Semua fasilitas <Icon name="arrow_forward" className="align-middle text-lg" /></Link></div><div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{facilities.map((facility) => <article key={facility.id} className="group overflow-hidden rounded-sm border border-[#e2e8f0] bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-md"><div className="relative h-40 overflow-hidden"><img src={facility.imagePath || fallbackFacilities[0].imagePath} alt={facility.name} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" /><span className="absolute bottom-3 left-3 rounded-full bg-[#2563eb] px-2.5 py-1 text-[11px] font-bold text-white">{facility.category || 'Sekolah'}</span></div><div className="p-4"><h3 className="font-display font-bold text-[#1e3a8a]">{facility.name}</h3><p className="mt-2 text-xs leading-5 text-[#64748b]">{facility.description}</p></div></article>)}</div></div></section>

      {/* Ekstrakurikuler */}
      <section className="bg-[#eff6ff] py-20">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="mb-8"><span className="text-xs font-bold uppercase tracking-[.18em] text-[#a66b05]">Kehidupan sekolah</span><h2 className="mt-2 font-display text-3xl font-bold text-[#1e3a8a]">Di dalam dan di luar kelas</h2></div>
          <div className="mb-6 flex items-center justify-between"><h3 className="font-display text-xl font-bold text-[#1e3a8a]">Ekstrakurikuler</h3><Link to="/ekstrakurikuler" className="text-xs font-bold text-[#a66b05]">Lihat semua</Link></div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">{activities.map((activity) => <Link to="/ekstrakurikuler" key={activity.id} className="group min-w-0 overflow-hidden rounded-sm bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-md"><div className="relative aspect-[4/3] overflow-hidden"><img src={activity.imagePath} alt={activity.name} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" /><span className="absolute bottom-3 left-3 bg-[#2563eb] px-2.5 py-1 text-[10px] font-bold text-white">{activity.category}</span></div><div className="p-4"><h4 className="font-display font-bold text-[#1e3a8a]">{activity.name}</h4><p className="mt-2 text-xs leading-5 text-[#64748b]">{activity.description}</p></div></Link>)}</div>
        </div>
      </section>

      {/* Dokumentasi momen sekolah otomatis dari kegiatan */}
      <section className="bg-[#fbfaf6] py-16">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="mb-6 flex items-end justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-[.18em] text-[#a66b05]">Dokumentasi</span>
              <h2 className="mt-2 font-display text-3xl font-bold text-[#1e3a8a]">Momen sekolah</h2>
            </div>
            <Link to="/kegiatan" className="text-sm font-bold text-[#2563eb] hover:underline">
              Lihat dokumentasi kegiatan <Icon name="arrow_forward" className="align-middle text-lg" />
            </Link>
          </div>
          <div className="grid h-44 grid-cols-2 gap-3 overflow-hidden sm:grid-cols-5">
            {galleryMoments.map((item, index) => (
              <Link
                key={item.id}
                to="/kegiatan"
                className={`${index > 1 ? 'hidden sm:block' : ''} group relative h-full w-full overflow-hidden bg-[#dbeafe]`}
              >
                <img
                  src={item.imagePath || '/bg_halamanawal/sekolah.jpeg'}
                  alt={item.title}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent p-2.5 text-[11px] font-semibold leading-tight text-white">
                  {item.title}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section id="kontak" className="bg-[#eff6ff] py-16">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
          <div>
            <span className="text-xs font-bold uppercase tracking-[.18em] text-[#a66b05]">Kontak</span>
            <h2 className="mt-2 font-display text-3xl font-bold text-[#1e3a8a]">Temukan kami</h2>
            <p className="mt-3 text-sm leading-6 text-[#64748b]">{schoolName} · Akreditasi {SCHOOL_INFO.accreditation}</p>
            <div className="mt-6 space-y-4 border-t border-[#cbd5e1] pt-5">
              <div className="flex items-start gap-3">
                <Icon name="location_on" className="text-2xl text-[#2563eb]" />
                <div>
                  <strong className="block text-sm text-[#1e3a8a]">Alamat sekolah</strong>
                  <span className="text-sm leading-6 text-[#64748b]">{address}</span>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Icon name="schedule" className="text-2xl text-[#2563eb]" />
                <div>
                  <strong className="block text-sm text-[#1e3a8a]">Layanan</strong>
                  <span className="text-sm text-[#64748b]">{SCHOOL_INFO.serviceHours}</span>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Icon name="call" className="text-2xl text-[#2563eb]" />
                <div>
                  <strong className="block text-sm text-[#1e3a8a]">WhatsApp Sekolah</strong>
                  <a href={whatsappLink(phone) || `tel:${phone}`} target="_blank" rel="noopener noreferrer" aria-label="Chat WhatsApp sekolah" className="text-sm text-[#64748b] hover:text-[#2563eb]">{formatPhoneDisplay(phone)}</a>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <EmailSvgIcon className="mt-0.5 h-6 w-6 shrink-0 text-[#2563eb]" />
                <div>
                  <strong className="block text-sm text-[#1e3a8a]">Email</strong>
                  <EmailLink email={email} className="break-all text-sm text-[#64748b] hover:text-[#2563eb]" />
                </div>
              </div>
              <div className="flex items-start gap-3">
                <InstagramSvgIcon className="mt-0.5 h-6 w-6 shrink-0 text-[#2563eb]" />
                <div>
                  <strong className="block text-sm text-[#1e3a8a]">Instagram</strong>
                  <a href={SCHOOL_INFO.instagramUrl} target="_blank" rel="noreferrer" className="text-sm text-[#2563eb] hover:underline">{SCHOOL_INFO.instagramHandle}</a>
                </div>
              </div>
            </div>
          </div>
          <div className="overflow-hidden rounded-sm border border-[#cbd5e1] bg-white shadow-sm">
            <iframe title={`Lokasi ${schoolName}`} src={`https://www.google.com/maps?q=${encodeURIComponent(mapQuery)}&output=embed`} className="h-72 w-full border-0 sm:h-80" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
            <div className="flex items-center justify-between gap-4 p-4">
              <span className="text-xs text-[#64748b]">Lihat lokasi {schoolName}</span>
              <a href={`https://maps.google.com/?q=${encodeURIComponent(mapQuery)}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm font-bold text-[#a66b05]">Buka Maps <Icon name="arrow_forward" className="text-lg" /></a>
            </div>
          </div>
        </div>
        </div>
      </section>
    </div>
  );
}
