import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { WEEK_DAYS, formatTeacherType, type TeacherType, type WeekDay } from '../../lib/teacherRole';

type TeacherProfile = { fullName: string; position?: string | null };
type DashboardAccount = { name: string; email: string; teacherType?: TeacherType; teacherProfile?: TeacherProfile | null };
type AssignedClass = { id: number; className: string; gradeLevel?: number | null; academicYear: string; students: { id: number }[]; teachingAssignments: { assignmentRole?: TeacherType; subjectName?: string | null }[] };
type SchedulePreview = {
  id: number;
  scheduleType: 'teaching' | 'meeting';
  dayOfWeek: WeekDay;
  startTime: string;
  endTime: string;
  title: string;
  room?: string | null;
  schoolClass?: { className: string } | null;
  isTeacherAbsent: boolean;
  substituteTeacherUserId?: number | null;
  teacher?: { name: string } | null;
  substituteTeacher?: { name: string } | null;
};

const quickLinks = [
  { to: '/guru/jadwal', title: 'Jadwal mengajar & rapat', description: 'Lihat jadwal harian, rapat guru, dan penggantian.', icon: 'calendar_month', tone: 'bg-[#e8efff] text-[#2563eb]' },
  { to: '/guru/kelas', title: 'Kelas saya', description: 'Buka kelas yang ditugaskan kepada Anda.', icon: 'groups', tone: 'bg-[#dbeafe] text-[#1d4ed8]' },
  { to: '/guru/absensi', title: 'Absensi & rekap', description: 'Catat kehadiran dan evaluasi persentasenya.', icon: 'fact_check', tone: 'bg-[#fff1d6] text-[#9b6500]' },
];

export default function GuruDashboard() {
  const { user } = useAuth();
  const [account, setAccount] = useState<DashboardAccount | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [assignedClasses, setAssignedClasses] = useState<AssignedClass[]>([]);
  const [classesLoading, setClassesLoading] = useState(true);
  const [classesError, setClassesError] = useState(false);
  const [schedules, setSchedules] = useState<SchedulePreview[]>([]);
  const [schedulesLoading, setSchedulesLoading] = useState(true);

  useEffect(() => {
    api.get('/guru/dashboard').then((response) => setAccount(response.data.user)).catch(() => setLoadError(true));
    api.get('/guru/classes').then((response) => setAssignedClasses(response.data)).catch(() => setClassesError(true)).finally(() => setClassesLoading(false));
    api.get('/guru/schedules').then((response) => setSchedules(response.data)).catch(() => undefined).finally(() => setSchedulesLoading(false));
  }, []);

  const name = account?.teacherProfile?.fullName || account?.name || user?.name || 'Guru';
  const roleLabel = formatTeacherType(account?.teacherType || user?.teacherType);
  const sortedSchedules = [...schedules]
    .sort((a, b) => {
      const diff = WEEK_DAYS.indexOf(a.dayOfWeek) - WEEK_DAYS.indexOf(b.dayOfWeek);
      return diff !== 0 ? diff : a.startTime.localeCompare(b.startTime);
    })
    .slice(0, 4);

  return <div className="mx-auto max-w-7xl space-y-7">
    <section className="relative overflow-hidden bg-[#1e40af] p-6 text-white sm:p-8"><div className="relative z-10 max-w-2xl"><p className="text-xs font-bold uppercase tracking-[.18em] text-[#ffcf70]">Selamat datang di portal Guru</p><h2 className="mt-3 font-display text-2xl font-bold sm:text-3xl">Halo, {name}</h2><p className="mt-3 text-sm leading-6 text-blue-100/90">Akses jadwal mengajar, jadwal rapat guru, dan informasi kelas yang menjadi tanggung jawab Anda.</p><div className="mt-4 flex flex-wrap gap-2"><span className="inline-flex bg-white/15 px-3 py-1.5 text-xs font-bold text-[#ffcf70]">{roleLabel}</span>{account?.teacherProfile?.position && <span className="inline-flex bg-white/15 px-3 py-1.5 text-xs font-semibold">{account.teacherProfile.position}</span>}</div></div><span className="material-symbols-outlined absolute -bottom-10 -right-3 text-[180px] text-white/[.08] sm:-right-2">school</span></section>

    {loadError && <div role="status" className="border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">Informasi akun belum dapat dimuat. Beberapa data portal mungkin belum tersedia.</div>}

    <section><div className="mb-4 flex items-end justify-between"><div><h2 className="font-display text-lg font-bold text-[#1e3a8a]">Akses cepat</h2><p className="mt-1 text-sm text-[#64748b]">Menu yang tersedia untuk kegiatan mengajar Anda.</p></div></div><div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{quickLinks.map((item) => <Link key={item.to} to={item.to} className="group flex items-center gap-4 border border-[#cbd5e1] bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"><span className={`flex h-12 w-12 shrink-0 items-center justify-center ${item.tone}`}><span className="material-symbols-outlined text-2xl">{item.icon}</span></span><span className="min-w-0 flex-1"><strong className="font-display text-base text-[#1e3a8a]">{item.title}</strong><span className="mt-1 block text-sm text-[#64748b]">{item.description}</span></span><span className="material-symbols-outlined text-xl text-[#94a3b8] transition group-hover:translate-x-1 group-hover:text-[#2563eb]">arrow_forward</span></Link>)}</div></section>

    <section className="grid gap-4 lg:grid-cols-2">
      <div className="border border-[#cbd5e1] bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <div><h2 className="font-display font-bold text-[#1e3a8a]">Jadwal terdekat & rapat</h2><p className="mt-1 text-xs text-[#64748b]">{schedules.length} agenda terjadwal oleh Operator</p></div>
          <span className="material-symbols-outlined text-2xl text-[#a66b05]">schedule</span>
        </div>
        {schedulesLoading ? (
          <div className="mt-5 border border-dashed border-[#cbd5e1] bg-[#f8fafc] px-4 py-8 text-center text-sm text-[#64748b]">Memuat jadwal...</div>
        ) : sortedSchedules.length === 0 ? (
          <div className="mt-5 border border-dashed border-[#cbd5e1] bg-[#f8fafc] px-4 py-6 text-center"><span className="material-symbols-outlined text-3xl text-[#94a3b8]">event_busy</span><p className="mt-2 text-sm font-semibold text-[#334155]">Belum ada jadwal yang tersedia</p><p className="mt-1 text-xs text-[#64748b]">Jadwal akan muncul setelah penugasan diatur oleh Operator.</p><Link to="/guru/jadwal" className="mt-3 inline-flex text-xs font-bold text-[#2563eb]">Buka jadwal <span className="material-symbols-outlined ml-1 text-sm">arrow_forward</span></Link></div>
        ) : (
          <div className="mt-4 space-y-2">
            {sortedSchedules.map((item) => {
              const isMeeting = item.scheduleType === 'meeting';
              const isSubForMe = !isMeeting && item.isTeacherAbsent && item.substituteTeacherUserId === user?.id;
              return (
                <Link key={item.id} to="/guru/jadwal" className="flex items-center gap-3 border border-[#e2e8f0] p-3 transition hover:border-blue-300 hover:bg-[#f8fafc]">
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center ${isMeeting ? 'bg-[#fff1d6] text-[#9b6500]' : 'bg-[#dbeafe] text-[#2563eb]'}`}>
                    <span className="material-symbols-outlined">{isMeeting ? 'groups' : 'menu_book'}</span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-1.5">
                      <strong className="truncate text-sm text-[#1e3a8a]">{item.title}</strong>
                      {isSubForMe && <span className="bg-[#2563eb] px-1.5 py-0.5 text-[10px] font-bold text-white">Pengganti</span>}
                      {isMeeting && <span className="bg-[#fff1d6] px-1.5 py-0.5 text-[10px] font-bold text-[#9b6500]">Rapat</span>}
                    </span>
                    <span className="mt-1 block text-xs text-[#64748b]">
                      {item.dayOfWeek} · {item.startTime}–{item.endTime}
                      {item.schoolClass ? ` · ${item.schoolClass.className}` : ''}
                      {item.room ? ` · ${item.room}` : ''}
                    </span>
                  </span>
                  <span className="material-symbols-outlined text-lg text-[#94a3b8]">arrow_forward</span>
                </Link>
              );
            })}
            <Link to="/guru/jadwal" className="inline-flex pt-1 text-xs font-bold text-[#2563eb]">Lihat semua jadwal <span className="material-symbols-outlined ml-1 text-sm">arrow_forward</span></Link>
          </div>
        )}
      </div>
      <div className="border border-[#cbd5e1] bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><div><h2 className="font-display font-bold text-[#1e3a8a]">Kelas yang diampu</h2><p className="mt-1 text-xs text-[#64748b]">{assignedClasses.length} kelas sesuai penugasan akun Anda</p></div><span className="material-symbols-outlined text-2xl text-[#a66b05]">diversity_3</span></div>
        {classesLoading ? <div className="mt-5 border border-dashed border-[#cbd5e1] bg-[#f8fafc] px-4 py-8 text-center text-sm text-[#64748b]">Memuat kelas yang diampu...</div> : classesError ? <div role="alert" className="mt-5 border border-rose-200 bg-rose-50 px-4 py-5 text-center text-sm text-rose-800">Daftar kelas belum dapat dimuat. <button onClick={() => { setClassesLoading(true); setClassesError(false); api.get('/guru/classes').then((response) => setAssignedClasses(response.data)).catch(() => setClassesError(true)).finally(() => setClassesLoading(false)); }} className="font-bold underline">Coba lagi</button></div> : assignedClasses.length === 0 ? <div className="mt-5 border border-dashed border-[#cbd5e1] bg-[#f8fafc] px-4 py-6 text-center"><span className="material-symbols-outlined text-3xl text-[#94a3b8]">group_off</span><p className="mt-2 text-sm font-semibold text-[#334155]">Belum ada kelas yang ditugaskan</p><p className="mt-1 text-xs text-[#64748b]">Hubungi Operator jika penugasan kelas Anda belum tercatat.</p><Link to="/guru/kelas" className="mt-3 inline-flex text-xs font-bold text-[#2563eb]">Lihat kelas saya <span className="material-symbols-outlined ml-1 text-sm">arrow_forward</span></Link></div> : <div className="mt-4 space-y-2">{assignedClasses.map((schoolClass) => <Link key={schoolClass.id} to={`/guru/absensi?classId=${schoolClass.id}`} className="group flex items-center gap-3 border border-[#e2e8f0] p-3 transition hover:border-blue-300 hover:bg-[#f8fafc]"><span className="flex h-10 w-10 shrink-0 items-center justify-center bg-[#dbeafe] text-[#2563eb]"><span className="material-symbols-outlined">groups</span></span><span className="min-w-0 flex-1"><strong className="block truncate text-sm text-[#1e3a8a]">{schoolClass.className}</strong><span className="mt-1 block text-xs text-[#64748b]">{schoolClass.gradeLevel ? `Tingkat ${schoolClass.gradeLevel} · ` : ''}{schoolClass.academicYear} · {schoolClass.students.length} siswa</span>{schoolClass.teachingAssignments.length > 0 && <span className="mt-1 flex flex-wrap gap-1">{schoolClass.teachingAssignments.map((assignment, idx) => <span key={`role-${idx}`} className="bg-[#eff6ff] px-1.5 py-0.5 text-[10px] font-bold text-[#1d4ed8]">{formatTeacherType(assignment.assignmentRole)}</span>)}{schoolClass.teachingAssignments.flatMap((assignment) => String(assignment.subjectName ?? '').split(',').map((subject) => subject.trim()).filter(Boolean)).map((subject) => <span key={subject} className="bg-[#dbeafe] px-1.5 py-0.5 text-[10px] font-bold text-[#1d4ed8]">{subject}</span>)}</span>}</span><span className="material-symbols-outlined text-lg text-[#94a3b8] group-hover:text-[#2563eb]">arrow_forward</span></Link>)}<Link to="/guru/kelas" className="inline-flex pt-1 text-xs font-bold text-[#2563eb]">Lihat semua kelas <span className="material-symbols-outlined ml-1 text-sm">arrow_forward</span></Link></div>}
      </div></section>

    <section className="flex gap-3 border border-[#eadfbd] bg-[#fff9e9] p-4"><span className="material-symbols-outlined mt-0.5 text-[#a66b05]">info</span><div><h2 className="text-sm font-bold text-[#614b1d]">Informasi portal</h2><p className="mt-1 text-xs leading-5 text-[#786744]">Absensi kini dapat digunakan pada kelas yang ditugaskan Operator. Jadwal mengajar, rapat guru, dan penggantian guru otomatis tampil saat diperbarui oleh Operator.</p></div></section>
  </div>;
}
