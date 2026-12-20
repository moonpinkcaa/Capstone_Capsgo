import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { WEEK_DAYS, formatTeacherType, type TeacherType, type WeekDay } from '../../lib/teacherRole';

type SchedulePerson = { id: number; name: string; username: string; teacherType?: TeacherType };
type ScheduleItem = {
  id: number;
  scheduleType: 'teaching' | 'meeting';
  dayOfWeek: WeekDay;
  scheduleDate?: string | null;
  startTime: string;
  endTime: string;
  title: string;
  room?: string | null;
  schoolClass?: { id: number; className: string; academicYear: string } | null;
  subject?: { id: number; name: string } | null;
  teacherUserId?: number | null;
  teacher?: SchedulePerson | null;
  targetAllTeachers: boolean;
  isTeacherAbsent: boolean;
  substituteTeacherUserId?: number | null;
  substituteTeacher?: SchedulePerson | null;
  substitutionNote?: string | null;
  notes?: string | null;
};

function currentWeekDay(): WeekDay {
  const jsDay = new Date().getDay();
  const map: Record<number, WeekDay> = {
    1: 'Senin',
    2: 'Selasa',
    3: 'Rabu',
    4: 'Kamis',
    5: 'Jumat',
    6: 'Sabtu',
  };
  return map[jsDay] || 'Senin';
}

export default function GuruSchedule() {
  const { user } = useAuth();
  const [selectedDay, setSelectedDay] = useState<WeekDay>(currentWeekDay);
  const [schedules, setSchedules] = useState<ScheduleItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadSchedules = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const response = await api.get('/guru/schedules');
      setSchedules(response.data);
    } catch {
      if (!silent) setError('Jadwal gagal dimuat. Periksa koneksi backend.');
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSchedules();
    const onFocus = () => void loadSchedules(true);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') void loadSchedules(true);
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);
    const interval = window.setInterval(() => void loadSchedules(true), 15000);
    return () => {
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibility);
      window.clearInterval(interval);
    };
  }, [loadSchedules]);

  const countsByDay = useMemo(() => {
    const counts: Record<WeekDay, number> = { Senin: 0, Selasa: 0, Rabu: 0, Kamis: 0, Jumat: 0, Sabtu: 0 };
    for (const item of schedules) {
      counts[item.dayOfWeek] += 1;
    }
    return counts;
  }, [schedules]);

  const daySchedules = useMemo(
    () => schedules.filter((item) => item.dayOfWeek === selectedDay).sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [schedules, selectedDay],
  );

  const substituteCount = useMemo(
    () => schedules.filter((item) => item.isTeacherAbsent && item.substituteTeacherUserId === user?.id).length,
    [schedules, user?.id],
  );

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm text-[#64748b]">
            Informasi jadwal mengajar harian, jadwal rapat guru, dan penugasan guru pengganti dari Operator.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded border border-blue-200 bg-[#eff6ff] px-3 py-1.5 text-xs font-bold text-[#1d4ed8]">
            <span className="material-symbols-outlined text-base">badge</span>
            {formatTeacherType(user?.teacherType)}
          </span>
          <button
            type="button"
            onClick={() => void loadSchedules()}
            className="inline-flex items-center gap-1.5 border border-[#cbd5e1] bg-white px-3 py-1.5 text-xs font-bold text-[#334155] transition hover:bg-[#f8fafc]"
          >
            <span className="material-symbols-outlined text-base">refresh</span>
            Muat ulang
          </button>
        </div>
      </header>

      {substituteCount > 0 && (
        <div className="flex items-start gap-3 border border-blue-300 bg-[#eff6ff] p-4 text-sm text-[#1e3a8a]">
          <span className="material-symbols-outlined mt-0.5 text-[#2563eb]">swap_horiz</span>
          <div>
            <strong className="block">Ada {substituteCount} jadwal penggantian guru untuk Anda</strong>
            <p className="mt-0.5 text-xs text-[#475569]">
              Operator menugaskan Anda sebagai guru pengganti pada jadwal yang ditandai di bawah ini.
            </p>
          </div>
        </div>
      )}

      <section className="border border-[#cbd5e1] bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-3 border-b border-[#e2e8f0] p-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display font-bold text-[#1e3a8a]">Jadwal mingguan & rapat</h2>
            <p className="mt-1 text-xs text-[#64748b]">Pilih hari untuk melihat jadwal mengajar dan agenda rapat guru.</p>
          </div>
          <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#64748b]">
            <span className="material-symbols-outlined text-lg text-[#a66b05]">calendar_today</span>
            Diperbarui langsung oleh Operator sekolah
          </span>
        </div>

        <div className="flex gap-2 overflow-x-auto border-b border-[#e2e8f0] px-4 py-3">
          {WEEK_DAYS.map((day) => (
            <button
              key={day}
              type="button"
              onClick={() => setSelectedDay(day)}
              className={`inline-flex shrink-0 items-center gap-2 px-4 py-2 text-sm font-semibold transition ${selectedDay === day ? 'bg-[#2563eb] text-white' : 'bg-[#f1f5f9] text-[#64748b] hover:bg-[#dbeafe] hover:text-[#1e3a8a]'}`}
            >
              <span>{day}</span>
              {countsByDay[day] > 0 && (
                <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${selectedDay === day ? 'bg-white/20 text-white' : 'bg-white text-[#2563eb]'}`}>
                  {countsByDay[day]}
                </span>
              )}
            </button>
          ))}
        </div>

        <div className="p-5 sm:p-6">
          {loading ? (
            <div className="py-12 text-center text-sm text-[#64748b]">Memuat jadwal...</div>
          ) : error ? (
            <div role="alert" className="border border-rose-200 bg-rose-50 p-6 text-center text-sm text-rose-800">
              {error}{' '}
              <button type="button" onClick={() => void loadSchedules()} className="font-bold underline">Coba lagi</button>
            </div>
          ) : daySchedules.length === 0 ? (
            <div className="border border-dashed border-[#cbd5e1] bg-[#f8fafc] px-5 py-12 text-center">
              <span className="material-symbols-outlined text-4xl text-[#94a3b8]">event_busy</span>
              <h3 className="mt-3 font-display font-bold text-[#1e3a8a]">Belum ada jadwal pada hari {selectedDay}</h3>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#64748b]">
                Jadwal mengajar dan rapat untuk hari {selectedDay} akan langsung muncul di sini setelah diatur oleh Operator sekolah.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {daySchedules.map((item) => {
                const isMeeting = item.scheduleType === 'meeting';
                const isSubstituteForMe = !isMeeting && item.isTeacherAbsent && item.substituteTeacherUserId === user?.id;
                const isMyAbsentClass = !isMeeting && item.isTeacherAbsent && item.teacherUserId === user?.id;
                // Sama dengan aturan backend: pengajar utama, atau pengganti saat guru utama berhalangan.
                const canTakeAttendance = !isMeeting && Boolean(item.schoolClass) && (item.teacherUserId === user?.id || isSubstituteForMe);

                return (
                  <article
                    key={item.id}
                    className={`border p-5 transition ${
                      isSubstituteForMe
                        ? 'border-blue-400 bg-[#eff6ff]/70 shadow-xs'
                        : isMeeting
                          ? 'border-[#eadfbd] bg-[#fffdf5]'
                          : 'border-[#cbd5e1] bg-white'
                    }`}
                  >
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="bg-[#1e3a8a] px-3 py-1 text-xs font-bold text-white">
                            {item.startTime} – {item.endTime}
                          </span>
                          <span className={`px-2.5 py-1 text-[11px] font-bold ${isMeeting ? 'bg-[#fff1d6] text-[#9b6500]' : 'bg-[#dbeafe] text-[#1d4ed8]'}`}>
                            {isMeeting ? 'Rapat Guru' : 'Jadwal Mengajar'}
                          </span>
                          {isSubstituteForMe && (
                            <span className="inline-flex items-center gap-1 bg-[#2563eb] px-2.5 py-1 text-[11px] font-bold text-white">
                              <span className="material-symbols-outlined text-sm">swap_horiz</span>
                              Anda sebagai Guru Pengganti
                            </span>
                          )}
                          {isMyAbsentClass && (
                            <span className="inline-flex items-center gap-1 bg-amber-100 px-2.5 py-1 text-[11px] font-bold text-amber-900">
                              <span className="material-symbols-outlined text-sm">info</span>
                              {item.substituteTeacher
                                ? `Digantikan oleh ${item.substituteTeacher.name}`
                                : 'Ditandai tidak hadir'}
                            </span>
                          )}
                          {item.schoolClass && (
                            <span className="border border-[#cbd5e1] bg-white px-2.5 py-0.5 text-xs font-semibold text-[#334155]">
                              {item.schoolClass.className}
                            </span>
                          )}
                        </div>

                        <h3 className="font-display text-lg font-bold text-[#1e3a8a]">{item.title}</h3>
                        {item.subject && item.subject.name !== item.title && <p className="text-xs font-semibold text-[#2563eb]">Mata pelajaran: {item.subject.name}</p>}

                        <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-[#475569]">
                          {item.room && (
                            <span className="inline-flex items-center gap-1">
                              <span className="material-symbols-outlined text-base text-[#2563eb]">location_on</span>
                              Ruang/Lokasi: <strong>{item.room}</strong>
                            </span>
                          )}
                          {item.scheduleDate && (
                            <span className="inline-flex items-center gap-1">
                              <span className="material-symbols-outlined text-base text-[#a66b05]">event</span>
                              Tanggal: <strong>{new Intl.DateTimeFormat('id-ID', { dateStyle: 'long' }).format(new Date(item.scheduleDate))}</strong>
                            </span>
                          )}
                          {isMeeting ? (
                            <span className="inline-flex items-center gap-1">
                              <span className="material-symbols-outlined text-base text-[#a66b05]">groups</span>
                              {item.targetAllTeachers ? 'Seluruh Guru' : item.teacher?.name || 'Guru terpilih'}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1">
                              <span className="material-symbols-outlined text-base text-[#2563eb]">person</span>
                              {isSubstituteForMe
                                ? <>Menggantikan: <strong>{item.teacher?.name || 'Guru utama'}</strong></>
                                : <>Pengajar: <strong>{item.teacher?.name || '—'}</strong></>}
                            </span>
                          )}
                        </div>

                        {item.substitutionNote && item.isTeacherAbsent && (
                          <p className="text-xs font-medium text-amber-800">
                            Keterangan penggantian: {item.substitutionNote}
                          </p>
                        )}
                        {item.notes && <p className="text-xs leading-5 text-[#64748b]">{item.notes}</p>}
                      </div>
                      {canTakeAttendance && (
                        <Link
                          to={`/guru/absensi?scheduleId=${item.id}`}
                          className="inline-flex shrink-0 items-center justify-center gap-1.5 bg-[#2563eb] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#1d4ed8]"
                        >
                          <span className="material-symbols-outlined text-base">fact_check</span>
                          Isi absensi mapel
                        </Link>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <div className="flex gap-3 border border-[#cbd5e1] bg-white p-4">
        <span className="material-symbols-outlined text-[#a66b05]">info</span>
        <p className="text-xs leading-5 text-[#64748b]">
          Jadwal mengajar, jadwal rapat guru, serta pergantian guru jika berhalangan hadir diatur oleh Operator sekolah dan langsung diperbarui otomatis di halaman ini.
        </p>
      </div>
    </div>
  );
}
