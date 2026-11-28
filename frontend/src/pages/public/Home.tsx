import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../lib/api';
import { schoolAchievements } from '../../lib/schoolAchievements';
import { schoolExtracurriculars } from '../../lib/schoolExtracurriculars';

type Profile = { schoolName?: string; shortDescription?: string; address?: string; publicPhone?: string; publicEmail?: string; vision?: string; mission?: string };
type Facility = { id: number; name: string; category?: string; description?: string; imagePath?: string };
type Activity = { id: string; name: string; description?: string; category?: string; imagePath: string };
type Achievement = { id: number; title: string; level?: string; category?: string; studentDisplayName?: string; imagePath?: string };
type InstagramPost = { id: string; caption: string; mediaType: string; imageUrl: string; permalink: string; timestamp?: string; username?: string };

const fallbackFacilities: Facility[] = [
  { id: 1, name: 'Ruang Kelas', category: 'Akademik', description: 'Ruang belajar untuk mendukung kegiatan belajar mengajar.', imagePath: '/fasilitas%20sekolah/RUANG%20KELAS.jpg' },
  { id: 2, name: 'Perpustakaan', category: 'Literasi', description: 'Ruang membaca dan menemukan berbagai pengetahuan.', imagePath: '/fasilitas%20sekolah/PERPUSTAKAAN.jpg' },
  { id: 3, name: 'Lapangan Sekolah', category: 'Olahraga', description: 'Area untuk kegiatan olahraga dan aktivitas bersama.', imagePath: '/fasilitas%20sekolah/LAPANGAN_sekolah.jpg' },
  { id: 4, name: 'Aula Sekolah', category: 'Kegiatan', description: 'Ruang untuk kegiatan dan pertemuan sekolah.', imagePath: '/fasilitas%20sekolah/aula_sekolah.jpg' },
];

const fallbackInstagramPosts: InstagramPost[] = [
  { id: 'fallback-1', caption: 'Kegiatan sekolah', mediaType: 'IMAGE', imageUrl: '/post_ig1png.png', permalink: 'https://www.instagram.com/sdn003_lji/' },
  { id: 'fallback-2', caption: 'Suasana belajar', mediaType: 'IMAGE', imageUrl: '/postig_taruhditengah.png', permalink: 'https://www.instagram.com/sdn003_lji/' },
  { id: 'fallback-3', caption: 'Aktivitas siswa', mediaType: 'IMAGE', imageUrl: '/post_ig2.png', permalink: 'https://www.instagram.com/sdn003_lji/' },
];

const heroImages = [
  '/bg_halamanawal/sekolah.jpeg',
  '/bg_halamanawal/guru.jpeg',
  '/bg_halamanawal/siswa.jpeg',
];

function Icon({ name, className = '' }: { name: string; className?: string }) {
  return <span className={`material-symbols-outlined ${className}`}>{name}</span>;
}

function HomeAchievementCard({ achievement, index }: { achievement: Achievement; index: number }) {
  const [isLandscape, setIsLandscape] = useState(false);
  const imageUrl = achievement.imagePath || ['/post_ig1png.png', '/postig_taruhditengah.png', '/post_ig2.png'][index];

  return (
    <article className={`group overflow-hidden border border-[#dfe6df] bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg ${isLandscape ? 'lg:col-span-3' : 'lg:col-span-2'}`}>
      <div className={`relative overflow-hidden bg-[#e8eee8] ${isLandscape ? 'aspect-[4/3]' : 'aspect-[4/5]'}`}>
        <img src={imageUrl} alt={achievement.title} onLoad={(event) => setIsLandscape(event.currentTarget.naturalWidth > event.currentTarget.naturalHeight)} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-4 pt-16"><span className="inline-flex items-center gap-1 text-xs font-bold text-[#ffcf70]"><Icon name={index === 0 ? 'emoji_events' : 'military_tech'} className="text-base" /> {achievement.level || 'Prestasi'}</span></div>
      </div>
      <div className="p-5"><span className="text-[10px] font-bold uppercase tracking-[.16em] text-[#a66b05]">Prestasi / lomba</span><h3 className="mt-2 font-display text-lg font-bold leading-snug text-[#173d32]">{achievement.title}</h3><p className="mt-3 text-sm text-[#68736d]"><span className="font-semibold text-[#173d32]">Nama siswa:</span> {achievement.studentDisplayName || 'Belum diisi'}</p>{achievement.category && <span className="mt-4 inline-block bg-[#edf2ed] px-2.5 py-1 text-[11px] font-semibold text-[#526158]">{achievement.category}</span>}</div>
    </article>
  );
}

export default function Home() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [facilities] = useState(fallbackFacilities);
  const [activities] = useState<Activity[]>(schoolExtracurriculars.slice(0, 3));
  const [achievements] = useState<Achievement[]>(schoolAchievements.slice(0, 3));
  const [instagramPosts, setInstagramPosts] = useState(fallbackInstagramPosts);
  const [teacherCount, setTeacherCount] = useState<number | null>(null);
  const [heroIndex, setHeroIndex] = useState(0);

  useEffect(() => {
    api.get('/public/school-profile').then((response) => setProfile(response.data)).catch(() => undefined);
    api.get('/public/teachers').then((response) => setTeacherCount(response.data.length)).catch(() => undefined);
    api.get('/public/instagram').then((response) => { if (response.data.posts?.length) setInstagramPosts(response.data.posts); }).catch(() => undefined);
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setHeroIndex((current) => (current + 1) % heroImages.length);
    }, 5500);

    return () => window.clearInterval(timer);
  }, []);

  const schoolName = profile?.schoolName || 'SD Negeri 003 Samarinda';
  const address = profile?.address || 'Samarinda, Kalimantan Timur';
  return (
    <div className="bg-[#fbfaf6] text-[#17201d]">
      {/* Hero: foto besar, overlay, dan CTA singkat */}
      <section className="relative h-[calc(100svh-5rem)] min-h-[560px] overflow-hidden bg-[#00236f] text-white">
        <div className="absolute inset-0 flex h-full transition-transform duration-1000 ease-out" style={{ transform: `translateX(-${heroIndex * 100}%)` }}>
          {heroImages.map((image, index) => <div key={image} className="h-full min-w-full"><img src={image} alt={`Suasana sekolah ${index + 1}`} className="h-full w-full object-cover" /></div>)}
        </div>
        <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/55 to-black/15" />
        <div className="relative mx-auto flex h-full max-w-7xl items-center px-5 sm:px-8 lg:px-12">
           <div className="max-w-2xl pt-6">
             <h1 className="font-display text-4xl font-extrabold leading-[1.08] sm:text-6xl"><span className="mb-3 block text-xl font-semibold text-[#ffcf70] sm:text-2xl">{schoolName}</span>Membangun generasi unggul untuk masa depan.</h1>
            <div className="mt-8 flex flex-wrap gap-3"><Link to="/profil-sekolah" className="rounded-sm bg-[#f7b733] px-5 py-3 text-sm font-bold text-[#17201d] transition hover:bg-[#ffcf70]">Tentang sekolah <Icon name="arrow_forward" className="ml-1 align-middle text-lg" /></Link><Link to="/fasilitas" className="rounded-sm border border-white/60 bg-white/10 px-5 py-3 text-sm font-semibold backdrop-blur transition hover:bg-white/20">Jelajahi fasilitas</Link></div>
          </div>
        </div>
        <div className="absolute bottom-7 right-5 flex gap-2 sm:right-8">
          {heroImages.map((image, index) => <button key={image} type="button" aria-label={`Tampilkan foto ${index + 1}`} onClick={() => setHeroIndex(index)} className={`h-2 transition-all ${heroIndex === index ? 'w-7 bg-[#f7b733]' : 'w-2 bg-white/70 hover:bg-white'}`} />)}
        </div>
        <a href="#prestasi-highlight" className="absolute bottom-5 left-1/2 flex -translate-x-1/2 flex-col items-center text-[11px] font-semibold tracking-wide text-white/85 transition hover:text-white">
          <span>Gulir untuk menjelajah</span>
          <Icon name="keyboard_arrow_down" className="mt-0.5 animate-bounce text-xl text-[#ffcf70]" />
        </a>
      </section>

      {/* Highlight prestasi langsung setelah hero */}
      <section id="prestasi-highlight" className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
         <div className="mb-7 flex items-end justify-between gap-4"><div><span className="text-xs font-bold uppercase tracking-[.18em] text-[#a66b05]">Prestasi sekolah</span><h2 className="mt-2 font-display text-3xl font-bold text-[#173d32]">Prestasi terbaru</h2></div><Link to="/prestasi" className="hidden text-sm font-bold text-[#a66b05] sm:block">Lihat semua <Icon name="arrow_forward" className="align-middle text-lg" /></Link></div>
         <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-6">{achievements.slice(0, 3).map((achievement, index) => <HomeAchievementCard key={achievement.id} achievement={achievement} index={index} />)}</div>
        <Link to="/prestasi" className="mt-5 flex items-center justify-center gap-1 text-sm font-bold text-[#a66b05] sm:hidden">Lihat semua prestasi <Icon name="arrow_forward" className="text-lg" /></Link>
      </section>

      {/* Showcase Instagram sekolah, bergaya galeri */}
      <section id="instagram" className="bg-[#f0f4ef] py-16">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><h2 className="mt-2 font-display text-3xl font-bold text-[#173d32]">INSTAGRAM</h2></div><a href="https://www.instagram.com/sdn003_lji/" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm font-bold text-[#a66b05]">@sdn003_lji <Icon name="arrow_outward" className="text-lg" /></a></div>
          <div className="grid grid-cols-1 gap-2 overflow-hidden sm:grid-cols-2 lg:grid-cols-3">{instagramPosts.map((post, index) => <a key={post.id} href={post.permalink} target="_blank" rel="noreferrer" className="group relative aspect-[4/5] overflow-hidden bg-[#dfe6df]"><img src={post.imageUrl} alt={post.caption || `Posting Instagram sekolah ${index + 1}`} className="h-full w-full object-cover grayscale-[15%] transition duration-500 group-hover:scale-110 group-hover:grayscale-0" /><span className="absolute inset-0 flex items-center justify-center bg-[#173d32]/0 text-white transition group-hover:bg-[#173d32]/45"><Icon name="photo_camera" className="scale-75 opacity-0 transition group-hover:scale-100 group-hover:opacity-100" /></span></a>)}</div>
          <p className="mt-5 text-center text-xs text-[#68736d]">Lihat kegiatan dan kabar terbaru SDN 003 Samarinda di Instagram.</p>
        </div>
      </section>

      {/* Tentang sekolah: dua kolom */}
      <section className="mx-auto grid max-w-6xl gap-10 px-5 py-20 sm:px-8 lg:grid-cols-2 lg:items-center">
        <div className="overflow-hidden rounded-sm"><img src="/bg_halamanawal/guru.jpeg" alt="Guru SDN 003 Samarinda" className="h-[330px] w-full object-cover transition duration-500 hover:scale-105" /></div>
        <div><span className="text-xs font-bold uppercase tracking-[.18em] text-[#a66b05]">Tentang sekolah</span><h2 className="mt-2 font-display text-3xl font-bold leading-tight text-[#173d32] sm:text-4xl">Visi dan Misi Sekolah</h2><div className="mt-5 space-y-5"><div><h3 className="font-display font-bold text-[#173d32]">Visi</h3><p className="mt-2 whitespace-pre-line text-sm leading-7 text-[#68736d]">{profile?.vision || 'Visi sekolah belum diisi.'}</p></div><div><h3 className="font-display font-bold text-[#173d32]">Misi</h3><p className="mt-2 whitespace-pre-line text-sm leading-7 text-[#68736d]">{profile?.mission || 'Misi sekolah belum diisi.'}</p></div></div><div className="mt-7 grid grid-cols-2 gap-4 border-y border-[#dfe6df] py-5"><div><strong className="font-display text-2xl font-bold text-[#173d32]">{teacherCount ?? '—'}</strong><span className="mt-1 block text-xs text-[#68736d]">Jumlah guru</span></div><div><strong className="font-display text-2xl font-bold text-[#173d32]">—</strong><span className="mt-1 block text-xs text-[#68736d]">Jumlah siswa</span></div></div><Link to="/profil-sekolah" className="mt-6 inline-flex items-center gap-2 rounded-sm bg-[#173d32] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#0d2c25]">Baca profil sekolah <Icon name="arrow_forward" className="text-lg" /></Link></div>
      </section>

      {/* Akademik: kartu kecil, bukan blok teks panjang */}
      <section className="mx-auto max-w-6xl px-5 pb-20 sm:px-8"><div className="mb-7 flex items-end justify-between"><div><span className="text-xs font-bold uppercase tracking-[.18em] text-[#a66b05]">Pembelajaran</span><h2 className="mt-2 font-display text-3xl font-bold text-[#173d32]">Ruang untuk berkembang</h2></div><Link to="/guru" className="hidden text-sm font-bold text-[#a66b05] sm:block">Kenali guru <Icon name="arrow_forward" className="align-middle text-lg" /></Link></div><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[['menu_book', 'Kurikulum aktif'], ['school', 'Guru pendamping'], ['lightbulb', 'Belajar kreatif'], ['emoji_events', 'Berbasis prestasi']].map(([icon, title]) => <div key={title} className="rounded-sm border border-[#e3e8e3] bg-white p-5 shadow-sm"><Icon name={icon} className="text-3xl text-[#a66b05]" /><h3 className="mt-5 font-display font-bold text-[#173d32]">{title}</h3><p className="mt-2 text-xs leading-5 text-[#68736d]">Mendukung pengalaman belajar yang bermakna.</p></div>)}</div></section>

      {/* Fasilitas */}
      <section id="fasilitas" className="bg-[#f0f4ef] py-20"><div className="mx-auto max-w-6xl px-5 sm:px-8"><div className="mb-8 flex items-end justify-between"><div><span className="text-xs font-bold uppercase tracking-[.18em] text-[#a66b05]">Fasilitas</span><h2 className="mt-2 font-display text-3xl font-bold text-[#173d32]">Ruang belajar yang mendukung</h2></div><Link to="/fasilitas" className="hidden rounded-sm border border-[#173d32] px-4 py-2 text-sm font-bold text-[#173d32] sm:block">Semua fasilitas <Icon name="arrow_forward" className="align-middle text-lg" /></Link></div><div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{facilities.map((facility) => <article key={facility.id} className="group overflow-hidden rounded-sm bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-md"><div className="relative h-40 overflow-hidden"><img src={facility.imagePath || fallbackFacilities[0].imagePath} alt={facility.name} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" /><span className="absolute bottom-3 left-3 rounded-full bg-[#173d32] px-2.5 py-1 text-[11px] font-bold text-white">{facility.category || 'Sekolah'}</span></div><div className="p-4"><h3 className="font-display font-bold text-[#173d32]">{facility.name}</h3><p className="mt-2 text-xs leading-5 text-[#68736d]">{facility.description}</p></div></article>)}</div></div></section>

      {/* Ekstrakurikuler dan prestasi */}
      <section className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
        <div className="mb-8"><span className="text-xs font-bold uppercase tracking-[.18em] text-[#a66b05]">Kehidupan sekolah</span><h2 className="mt-2 font-display text-3xl font-bold text-[#173d32]">Di dalam dan di luar kelas</h2></div>
        <div className="mb-6 flex items-center justify-between"><h3 className="font-display text-xl font-bold text-[#173d32]">Ekstrakurikuler</h3><Link to="/ekstrakurikuler" className="text-xs font-bold text-[#a66b05]">Lihat semua</Link></div>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">{activities.map((activity) => <Link to="/ekstrakurikuler" key={activity.id} className="group min-w-0 overflow-hidden rounded-sm bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-md"><div className="relative aspect-[4/3] overflow-hidden"><img src={activity.imagePath} alt={activity.name} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" /><span className="absolute bottom-3 left-3 bg-[#173d32] px-2.5 py-1 text-[10px] font-bold text-white">{activity.category}</span></div><div className="p-4"><h4 className="font-display font-bold text-[#173d32]">{activity.name}</h4><p className="mt-2 text-xs leading-5 text-[#68736d]">{activity.description}</p></div></Link>)}</div>
      </section>

      {/* Gallery strip dan CTA */}
      <section className="bg-[#f0f4ef] py-16"><div className="mx-auto max-w-6xl px-5 sm:px-8"><div className="mb-6 flex items-end justify-between"><div><span className="text-xs font-bold uppercase tracking-[.18em] text-[#a66b05]">Dokumentasi</span><h2 className="mt-2 font-display text-3xl font-bold text-[#173d32]">Momen sekolah</h2></div><Link to="/kegiatan" className="text-sm font-bold text-[#a66b05]">Lihat galeri <Icon name="arrow_forward" className="align-middle text-lg" /></Link></div><div className="grid h-44 grid-cols-2 gap-3 overflow-hidden sm:grid-cols-5">{['/bg_halamanawal/sekolah.jpeg', 'https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=600&q=80', 'https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=600&q=80', 'https://images.unsplash.com/photo-1529390079861-591de354faf5?auto=format&fit=crop&w=600&q=80', 'https://images.unsplash.com/photo-1560785496-3c9d27877182?auto=format&fit=crop&w=600&q=80'].map((image, index) => <img key={image} src={image} alt={`Dokumentasi sekolah ${index + 1}`} className={`${index > 1 ? 'hidden sm:block' : ''} h-full w-full object-cover transition hover:opacity-80`} />)}</div></div></section>
      <section className="bg-[#173d32] px-5 py-10 text-white sm:px-8"><div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-5 sm:flex-row sm:items-center"><div><span className="text-xs font-bold uppercase tracking-[.18em] text-[#ffcf70]">Portal internal</span><h2 className="mt-2 font-display text-2xl font-bold">Guru dan Operator, siap melayani.</h2></div><Link to="/masuk" className="rounded-sm bg-[#f7b733] px-5 py-3 text-sm font-bold text-[#173d32] hover:bg-[#ffcf70]">Masuk ke portal <Icon name="arrow_forward" className="ml-1 align-middle text-lg" /></Link></div></section>

      <section id="kontak" className="mx-auto max-w-6xl px-5 py-16 sm:px-8"><div className="grid gap-8 lg:grid-cols-2 lg:items-center"><div><span className="text-xs font-bold uppercase tracking-[.18em] text-[#a66b05]">Kontak</span><h2 className="mt-2 font-display text-3xl font-bold text-[#173d32]">Temukan kami</h2><p className="mt-3 text-sm leading-6 text-[#68736d]">{address}</p><div className="mt-6 flex items-start gap-3 border-t border-[#dfe6df] pt-5"><Icon name="location_on" className="text-2xl text-[#173d32]" /><div><strong className="block text-[#173d32]">Alamat sekolah</strong><span className="text-sm text-[#68736d]">{address}</span></div></div></div><div className="overflow-hidden rounded-sm border border-[#dfe6df] bg-white shadow-sm"><iframe title="Lokasi SD Negeri 003 Samarinda" src={`https://www.google.com/maps?q=${encodeURIComponent(address)}&output=embed`} className="h-72 w-full border-0 sm:h-80" loading="lazy" referrerPolicy="no-referrer-when-downgrade" /><div className="flex items-center justify-between gap-4 p-4"><span className="text-xs text-[#68736d]">Lihat lokasi sekolah</span><a href={`https://maps.google.com/?q=${encodeURIComponent(address)}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm font-bold text-[#a66b05]">Buka Maps <Icon name="arrow_forward" className="text-lg" /></a></div></div></div></section>
    </div>
  );
}
