import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import api from '../../lib/api';
import ConfirmDialog from '../../components/operator/ConfirmDialog';
import { Toast } from '../../components/operator/Toast';
import type { ToastMessage } from '../../components/operator/Toast';
import {
  WEEK_DAYS,
  formatTeacherType,
  teacherTypeBadgeClass,
  type TeacherType,
  type WeekDay,
} from '../../lib/teacherRole';

type TeacherOption = {
  id: number;
  name: string;
  username: string;
  teacherType?: TeacherType;
  isActive: boolean;
};

type ClassOption = {
  id: number;
  className: string;
  academicYear: string;
};

type SubjectOption = { id: number; name: string; scheduleCount?: number };

type ScheduleRow = {
  id: number;
  subjectId?: number | null;
  subject?: SubjectOption | null;
  scheduleType: 'teaching' | 'meeting';
  dayOfWeek: WeekDay;
  scheduleDate?: string | null;
  startTime: string;
  endTime: string;
  title: string;
  room?: string | null;
  classId?: number | null;
  schoolClass?: ClassOption | null;
  teacherUserId?: number | null;
  teacher?: TeacherOption | null;
  targetAllTeachers: boolean;
  isTeacherAbsent: boolean;
  substituteTeacherUserId?: number | null;
  substituteTeacher?: TeacherOption | null;
  substitutionNote?: string | null;
  notes?: string | null;
};

type ScheduleForm = {
  scheduleType: 'teaching' | 'meeting';
  dayOfWeek: WeekDay;
  scheduleDate: string;
  startTime: string;
  endTime: string;
  title: string;
  subjectId: string;
  room: string;
  classId: string;
  teacherUserId: string;
  targetAllTeachers: boolean;
  isTeacherAbsent: boolean;
  substituteTeacherUserId: string;
  substitutionNote: string;
  notes: string;
};

const emptyForm = (dayOfWeek: WeekDay = 'Senin'): ScheduleForm => ({
  scheduleType: 'teaching',
  dayOfWeek,
  scheduleDate: '',
  startTime: '07:30',
  endTime: '09:00',
  title: '',
  subjectId: '',
  room: '',
  classId: '',
  teacherUserId: '',
  targetAllTeachers: true,
  isTeacherAbsent: false,
  substituteTeacherUserId: '',
  substitutionNote: '',
  notes: '',
});

export default function ScheduleManager() {
  const [schedules, setSchedules] = useState<ScheduleRow[]>([]);
  const [teachers, setTeachers] = useState<TeacherOption[]>([]);
  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [subjects, setSubjects] = useState<SubjectOption[]>([]);
  const [newSubject, setNewSubject] = useState('');
  const [addingSubject, setAddingSubject] = useState(false);
  const [loading, setLoading] = useState(true);
  const [selectedDay, setSelectedDay] = useState<WeekDay | 'Semua'>('Semua');
  const [selectedType, setSelectedType] = useState<'all' | 'teaching' | 'meeting'>('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ScheduleRow | null>(null);
  const [form, setForm] = useState<ScheduleForm>(() => emptyForm('Senin'));
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ScheduleRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [subModalTarget, setSubModalTarget] = useState<ScheduleRow | null>(null);
  const [subForm, setSubForm] = useState({ substituteTeacherUserId: '', substitutionNote: '' });
  const [subSaving, setSubSaving] = useState(false);

  const [toast, setToast] = useState<ToastMessage | null>(null);
  const notify = (title: string, message: string, type: ToastMessage['type'] = 'success') =>
    setToast({ id: Date.now(), title, message, type });

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [scheduleRes, teacherRes, classRes, subjectRes] = await Promise.all([
        api.get('/operator/schedules'),
        api.get('/operator/users'),
        api.get('/operator/classes'),
        api.get('/operator/subjects'),
      ]);
      setSubjects(subjectRes.data);
      setSchedules(scheduleRes.data);
      setTeachers((teacherRes.data as TeacherOption[]).filter((t) => t.isActive));
      setClasses(classRes.data);
    } catch {
      notify('Gagal memuat jadwal', 'Periksa koneksi backend dan coba lagi.', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const filteredSchedules = useMemo(() => {
    return schedules
      .filter((item) => (selectedDay === 'Semua' ? true : item.dayOfWeek === selectedDay))
      .filter((item) => (selectedType === 'all' ? true : item.scheduleType === selectedType))
      .sort((a, b) => {
        const dayDiff = WEEK_DAYS.indexOf(a.dayOfWeek) - WEEK_DAYS.indexOf(b.dayOfWeek);
        if (dayDiff !== 0) return dayDiff;
        return a.startTime.localeCompare(b.startTime);
      });
  }, [schedules, selectedDay, selectedType]);

  function openCreate(type: 'teaching' | 'meeting' = 'teaching') {
    setEditing(null);
    setForm({
      ...emptyForm(selectedDay === 'Semua' ? (type === 'meeting' ? 'Sabtu' : 'Senin') : selectedDay),
      scheduleType: type,
      startTime: type === 'meeting' ? '09:00' : '07:30',
      endTime: type === 'meeting' ? '11:00' : '09:00',
      targetAllTeachers: type === 'meeting',
    });
    setFormOpen(true);
  }

  function openEdit(row: ScheduleRow) {
    setEditing(row);
    setForm({
      scheduleType: row.scheduleType,
      dayOfWeek: row.dayOfWeek,
      scheduleDate: row.scheduleDate ? row.scheduleDate.slice(0, 10) : '',
      startTime: row.startTime,
      endTime: row.endTime,
      title: row.title,
      subjectId: row.subjectId ? String(row.subjectId) : '',
      room: row.room || '',
      classId: row.classId ? String(row.classId) : '',
      teacherUserId: row.teacherUserId ? String(row.teacherUserId) : '',
      targetAllTeachers: row.targetAllTeachers,
      isTeacherAbsent: row.isTeacherAbsent,
      substituteTeacherUserId: row.substituteTeacherUserId ? String(row.substituteTeacherUserId) : '',
      substitutionNote: row.substitutionNote || '',
      notes: row.notes || '',
    });
    setFormOpen(true);
  }

  function selectSubject(subjectId: string) {
    const previous = subjects.find((item) => String(item.id) === form.subjectId);
    const next = subjects.find((item) => String(item.id) === subjectId);
    // Judul mengikuti nama mapel kecuali Operator sudah menuliskan judul/materi khusus.
    const keepTitle = form.title && form.title !== previous?.name;
    setForm({ ...form, subjectId, title: keepTitle ? form.title : next?.name || '' });
  }

  async function addSubject() {
    const name = newSubject.trim();
    if (name.length < 2) return notify('Nama mapel terlalu pendek', 'Isi minimal 2 karakter.', 'error');
    setAddingSubject(true);
    try {
      const response = await api.post('/operator/subjects', { name });
      const created: SubjectOption = response.data;
      setSubjects((current) => (current.some((item) => item.id === created.id) ? current : [...current, created].sort((a, b) => a.name.localeCompare(b.name, 'id'))));
      setForm((current) => ({ ...current, subjectId: String(created.id), title: current.title || created.name }));
      setNewSubject('');
      notify('Mata pelajaran tersedia', `"${created.name}" dipilih untuk jadwal ini.`);
    } catch (error: any) {
      notify('Gagal menambah mapel', error.response?.data?.error || 'Coba lagi.', 'error');
    } finally {
      setAddingSubject(false);
    }
  }

  async function saveSchedule(event: FormEvent) {
    event.preventDefault();
    if (form.scheduleType === 'teaching' && !form.subjectId && !form.title.trim()) {
      notify('Mata pelajaran belum dipilih', 'Pilih mata pelajaran untuk jadwal mengajar.', 'error');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        scheduleType: form.scheduleType,
        dayOfWeek: form.dayOfWeek,
        scheduleDate: form.scheduleDate || null,
        startTime: form.startTime,
        endTime: form.endTime,
        title: form.title,
        subjectId: form.scheduleType === 'teaching' && form.subjectId ? Number(form.subjectId) : null,
        room: form.room || null,
        classId: form.scheduleType === 'teaching' && form.classId ? Number(form.classId) : null,
        teacherUserId:
          form.scheduleType === 'meeting' && form.targetAllTeachers
            ? null
            : form.teacherUserId
              ? Number(form.teacherUserId)
              : null,
        targetAllTeachers: form.scheduleType === 'meeting' ? form.targetAllTeachers : false,
        isTeacherAbsent: form.scheduleType === 'teaching' ? form.isTeacherAbsent : false,
        substituteTeacherUserId:
          form.scheduleType === 'teaching' && form.isTeacherAbsent && form.substituteTeacherUserId
            ? Number(form.substituteTeacherUserId)
            : null,
        substitutionNote:
          form.scheduleType === 'teaching' && form.isTeacherAbsent ? form.substitutionNote || null : null,
        notes: form.notes || null,
      };
      if (editing) {
        await api.put(`/operator/schedules/${editing.id}`, payload);
        notify('Jadwal diperbarui', 'Perubahan langsung tampil di halaman Guru.');
      } else {
        await api.post('/operator/schedules', payload);
        notify('Jadwal ditambahkan', 'Jadwal baru langsung tersedia untuk Guru.');
      }
      setFormOpen(false);
      await loadAll();
    } catch (error: any) {
      notify('Gagal menyimpan jadwal', error.response?.data?.error || 'Periksa kembali data jadwal.', 'error');
    } finally {
      setSaving(false);
    }
  }

  function openSubstituteModal(row: ScheduleRow) {
    setSubModalTarget(row);
    setSubForm({
      substituteTeacherUserId: row.substituteTeacherUserId ? String(row.substituteTeacherUserId) : '',
      substitutionNote: row.substitutionNote || '',
    });
  }

  async function submitSubstitution(event: FormEvent) {
    event.preventDefault();
    if (!subModalTarget) return;
    if (!subForm.substituteTeacherUserId) {
      notify('Pilih guru pengganti', 'Pilih guru lain yang akan menggantikan jam mengajar ini.', 'error');
      return;
    }
    setSubSaving(true);
    try {
      await api.patch(`/operator/schedules/${subModalTarget.id}/substitute`, {
        isTeacherAbsent: true,
        substituteTeacherUserId: Number(subForm.substituteTeacherUserId),
        substitutionNote: subForm.substitutionNote || null,
      });
      notify('Guru pengganti ditetapkan', 'Jadwal baru langsung muncul di portal Guru pengganti.');
      setSubModalTarget(null);
      await loadAll();
    } catch (error: any) {
      notify('Gagal mengganti guru', error.response?.data?.error || 'Silakan coba lagi.', 'error');
    } finally {
      setSubSaving(false);
    }
  }

  async function restoreOriginalTeacher(row: ScheduleRow) {
    try {
      await api.patch(`/operator/schedules/${row.id}/substitute`, {
        isTeacherAbsent: false,
        substituteTeacherUserId: null,
        substitutionNote: null,
      });
      notify('Guru utama dikembalikan', `Jadwal ${row.title} kembali ke guru utama.`);
      await loadAll();
    } catch (error: any) {
      notify('Gagal memperbarui status', error.response?.data?.error || 'Silakan coba lagi.', 'error');
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/operator/schedules/${deleteTarget.id}`);
      notify('Jadwal dihapus', `"${deleteTarget.title}" berhasil dihapus.`);
      setDeleteTarget(null);
      await loadAll();
    } catch {
      notify('Gagal menghapus jadwal', 'Silakan coba lagi.', 'error');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <Toast toast={toast} onClose={() => setToast(null)} />
      {deleteTarget && (
        <ConfirmDialog
          title="Hapus jadwal?"
          message={`Jadwal "${deleteTarget.title}" (${deleteTarget.dayOfWeek}, ${deleteTarget.startTime}–${deleteTarget.endTime}) akan dihapus permanen.`}
          busy={deleting}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => void confirmDelete()}
        />
      )}

      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.18em] text-[#a66b05]">Portal Operator</p>
          <h1 className="mt-2 font-display text-3xl font-bold text-[#1e3a8a]">Jadwal Mengajar & Rapat Guru</h1>
          <p className="mt-2 max-w-2xl text-sm text-[#64748b]">
            Atur jadwal mengajar harian per guru, jadwalkan rapat guru (misal hari Sabtu), serta tetapkan guru pengganti jika ada guru berhalangan hadir.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => openCreate('meeting')}
            className="inline-flex items-center gap-2 border border-[#2563eb] bg-white px-4 py-3 text-sm font-bold text-[#2563eb] transition hover:bg-[#eff6ff]"
          >
            <span className="material-symbols-outlined text-lg">groups</span>
            Jadwal Rapat
          </button>
          <button
            type="button"
            onClick={() => openCreate('teaching')}
            className="inline-flex items-center gap-2 bg-[#2563eb] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#1d4ed8]"
          >
            <span className="material-symbols-outlined text-lg">add</span>
            Tambah Jadwal Mengajar
          </button>
        </div>
      </header>

      {/* Filter bar */}
      <section className="border border-[#cbd5e1] bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-3 border-b border-[#e2e8f0] p-4 lg:flex-row lg:items-center">
          <div className="flex flex-wrap gap-1.5">
            {(['Semua', ...WEEK_DAYS] as const).map((day) => {
              const count = day === 'Semua' ? schedules.length : schedules.filter((s) => s.dayOfWeek === day).length;
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => setSelectedDay(day)}
                  className={`px-3 py-2 text-xs font-bold transition ${selectedDay === day ? 'bg-[#2563eb] text-white' : 'bg-[#f1f5f9] text-[#475569] hover:bg-[#dbeafe] hover:text-[#1e3a8a]'}`}
                >
                  {day} ({count})
                </button>
              );
            })}
          </div>
          <div className="flex gap-1.5">
            {[
              { id: 'all', label: 'Semua' },
              { id: 'teaching', label: 'Mengajar' },
              { id: 'meeting', label: 'Rapat Guru' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedType(item.id as any)}
                className={`px-3 py-2 text-xs font-bold transition ${selectedType === item.id ? 'bg-[#1e3a8a] text-white' : 'bg-[#f8fafc] text-[#64748b] hover:bg-[#eff6ff]'}`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="p-12 text-center text-sm text-[#64748b]">Memuat jadwal...</div>
        ) : filteredSchedules.length === 0 ? (
          <div className="p-12 text-center">
            <span className="material-symbols-outlined text-4xl text-[#94a3b8]">event_note</span>
            <p className="mt-3 font-display font-bold text-[#1e3a8a]">Belum ada jadwal pada filter ini</p>
            <p className="mt-1 text-sm text-[#64748b]">Tambahkan jadwal mengajar atau jadwal rapat guru agar langsung tampil di halaman Guru.</p>
          </div>
        ) : (
          <div className="divide-y divide-[#e2e8f0]">
            {filteredSchedules.map((row) => {
              const isMeeting = row.scheduleType === 'meeting';
              return (
                <article key={row.id} className="flex flex-col justify-between gap-4 p-5 hover:bg-[#f8fafc] lg:flex-row lg:items-center">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="bg-[#1e3a8a] px-2.5 py-1 text-[11px] font-bold text-white">
                        {row.dayOfWeek} · {row.startTime}–{row.endTime}
                      </span>
                      <span className={`px-2.5 py-1 text-[11px] font-bold ${isMeeting ? 'bg-[#fff1d6] text-[#9b6500]' : 'bg-[#dbeafe] text-[#1d4ed8]'}`}>
                        {isMeeting ? 'Rapat Guru' : 'Jadwal Mengajar'}
                      </span>
                      {row.schoolClass && (
                        <span className="border border-[#cbd5e1] bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#334155]">
                          {row.schoolClass.className}
                        </span>
                      )}
                      {row.room && (
                        <span className="inline-flex items-center gap-1 text-xs text-[#64748b]">
                          <span className="material-symbols-outlined text-sm">location_on</span>
                          {row.room}
                        </span>
                      )}
                      {row.scheduleDate && (
                        <span className="text-xs font-medium text-[#64748b]">
                          Tgl: {new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(new Date(row.scheduleDate))}
                        </span>
                      )}
                    </div>

                    <h3 className="font-display text-lg font-bold text-[#1e3a8a]">{row.title}</h3>
                    {!isMeeting && (row.subject
                      ? row.subject.name !== row.title && <p className="text-xs font-semibold text-[#2563eb]">Mata pelajaran: {row.subject.name}</p>
                      : <p className="text-xs font-semibold text-amber-700">Belum ditautkan ke mata pelajaran — edit jadwal untuk memilih mapel.</p>)}

                    <div className="flex flex-wrap items-center gap-3 text-xs text-[#475569]">
                      {isMeeting ? (
                        <span className="inline-flex items-center gap-1.5 font-semibold text-[#334155]">
                          <span className="material-symbols-outlined text-base text-[#a66b05]">groups</span>
                          {row.targetAllTeachers ? 'Peserta: Semua Guru (Wali Kelas & Mapel)' : `Peserta: ${row.teacher?.name || '—'}`}
                        </span>
                      ) : (
                        <>
                          <span className="inline-flex items-center gap-1.5">
                            <span className="material-symbols-outlined text-base text-[#2563eb]">person</span>
                            Guru utama: <strong className="text-[#1e3a8a]">{row.teacher?.name || '—'}</strong>
                            {row.teacher?.teacherType && (
                              <span className={`rounded px-2 py-0.5 text-[10px] font-bold ${teacherTypeBadgeClass(row.teacher.teacherType)}`}>
                                {formatTeacherType(row.teacher.teacherType)}
                              </span>
                            )}
                          </span>

                          {row.isTeacherAbsent && (
                            <span className="inline-flex items-center gap-1.5 rounded border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-900">
                              <span className="material-symbols-outlined text-sm">swap_horiz</span>
                              {row.substituteTeacher
                                ? `Digantikan oleh: ${row.substituteTeacher.name}`
                                : 'Guru utama tidak hadir (belum ada pengganti)'}
                              {row.substitutionNote ? ` (${row.substitutionNote})` : ''}
                            </span>
                          )}
                        </>
                      )}
                    </div>

                    {row.notes && <p className="text-xs text-[#64748b]">Catatan: {row.notes}</p>}
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {!isMeeting && (
                      row.isTeacherAbsent ? (
                        <>
                          <button
                            type="button"
                            onClick={() => openSubstituteModal(row)}
                            className="border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-100"
                          >
                            Ubah Pengganti
                          </button>
                          <button
                            type="button"
                            onClick={() => void restoreOriginalTeacher(row)}
                            className="border border-[#cbd5e1] px-3 py-1.5 text-xs font-bold text-[#334155] hover:bg-[#f1f5f9]"
                          >
                            Kembalikan Guru Utama
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openSubstituteModal(row)}
                          className="border border-blue-200 bg-[#eff6ff] px-3 py-1.5 text-xs font-bold text-[#1d4ed8] hover:bg-[#dbeafe]"
                        >
                          Ganti Guru / Tidak Hadir
                        </button>
                      )
                    )}
                    <button
                      type="button"
                      onClick={() => openEdit(row)}
                      className="px-3 py-1.5 text-xs font-bold text-[#2563eb] hover:bg-[#eff6ff]"
                    >
                      Ubah
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(row)}
                      className="px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-50"
                    >
                      Hapus
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Modal Create / Edit Schedule */}
      {formOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-end justify-center bg-black/45 p-0 sm:items-center sm:p-5"
          onMouseDown={(event) => { if (event.target === event.currentTarget) setFormOpen(false); }}
        >
          <section role="dialog" aria-modal="true" className="max-h-[92vh] w-full max-w-2xl overflow-y-auto bg-white shadow-2xl">
            <header className="sticky top-0 z-10 flex items-center justify-between border-b border-[#e2e8f0] bg-white px-5 py-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-[#a66b05]">Pengaturan Jadwal</p>
                <h2 className="mt-1 font-display text-xl font-bold text-[#1e3a8a]">
                  {editing ? 'Ubah Jadwal' : form.scheduleType === 'meeting' ? 'Tambah Jadwal Rapat Guru' : 'Tambah Jadwal Mengajar'}
                </h2>
              </div>
              <button type="button" onClick={() => setFormOpen(false)} aria-label="Tutup formulir" className="text-2xl text-[#64748b]">×</button>
            </header>

            <form onSubmit={saveSchedule} className="space-y-4 p-5">
              {/* Tipe Jadwal */}
              <div className="grid grid-cols-2 gap-2 bg-[#f1f5f9] p-1">
                <button
                  type="button"
                  onClick={() => setForm({ ...form, scheduleType: 'teaching', targetAllTeachers: false })}
                  className={`py-2.5 text-xs font-bold transition ${form.scheduleType === 'teaching' ? 'bg-white text-[#2563eb] shadow-xs' : 'text-[#64748b]'}`}
                >
                  Jadwal Mengajar
                </button>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, scheduleType: 'meeting', targetAllTeachers: true, isTeacherAbsent: false, substituteTeacherUserId: '' })}
                  className={`py-2.5 text-xs font-bold transition ${form.scheduleType === 'meeting' ? 'bg-white text-[#9b6500] shadow-xs' : 'text-[#64748b]'}`}
                >
                  Rapat Guru / Agenda
                </button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-semibold text-[#334155]">
                  Hari <span className="text-rose-600">*</span>
                  <select
                    value={form.dayOfWeek}
                    onChange={(e) => setForm({ ...form, dayOfWeek: e.target.value as WeekDay })}
                    className="mt-1.5 w-full border border-[#cbd5e1] bg-white px-3 py-2.5 text-sm font-normal outline-none focus:border-[#2563eb]"
                  >
                    {WEEK_DAYS.map((day) => <option key={day} value={day}>{day}</option>)}
                  </select>
                </label>

                <label className="block text-sm font-semibold text-[#334155]">
                  Tanggal spesifik (opsional)
                  <input
                    type="date"
                    value={form.scheduleDate}
                    onChange={(e) => setForm({ ...form, scheduleDate: e.target.value })}
                    className="mt-1.5 w-full border border-[#cbd5e1] px-3 py-2.5 text-sm font-normal outline-none focus:border-[#2563eb]"
                  />
                </label>

                <label className="block text-sm font-semibold text-[#334155]">
                  Jam mulai <span className="text-rose-600">*</span>
                  <input
                    type="time"
                    required
                    value={form.startTime}
                    onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                    className="mt-1.5 w-full border border-[#cbd5e1] px-3 py-2.5 text-sm font-normal outline-none focus:border-[#2563eb]"
                  />
                </label>

                <label className="block text-sm font-semibold text-[#334155]">
                  Jam selesai <span className="text-rose-600">*</span>
                  <input
                    type="time"
                    required
                    value={form.endTime}
                    onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                    className="mt-1.5 w-full border border-[#cbd5e1] px-3 py-2.5 text-sm font-normal outline-none focus:border-[#2563eb]"
                  />
                </label>
              </div>

              {form.scheduleType === 'teaching' && (
                <div className="border border-[#e2e8f0] bg-[#f8fafc] p-3">
                  <label className="block text-sm font-semibold text-[#334155]">
                    Mata pelajaran <span className="text-rose-600">*</span>
                    <select
                      value={form.subjectId}
                      onChange={(e) => selectSubject(e.target.value)}
                      className="mt-1.5 w-full border border-[#cbd5e1] bg-white px-3 py-2.5 text-sm font-normal outline-none focus:border-[#2563eb]"
                    >
                      <option value="">— Pilih mata pelajaran —</option>
                      {subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.name}</option>)}
                    </select>
                  </label>
                  <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                    <input
                      value={newSubject}
                      maxLength={150}
                      onChange={(e) => setNewSubject(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void addSubject(); } }}
                      placeholder="Mapel belum ada? Ketik nama mapel baru"
                      className="min-w-0 flex-1 border border-[#cbd5e1] bg-white px-3 py-2 text-xs outline-none focus:border-[#2563eb]"
                    />
                    <button type="button" disabled={addingSubject} onClick={() => void addSubject()} className="border border-blue-200 bg-white px-3 py-2 text-xs font-bold text-[#2563eb] hover:bg-blue-50 disabled:opacity-50">
                      {addingSubject ? 'Menambah...' : '+ Tambah mapel'}
                    </button>
                  </div>
                  <p className="mt-2 text-xs text-[#64748b]">Guru pengajar dapat mengisi absensi mata pelajaran untuk jadwal ini, terpisah dari absensi harian Wali Kelas.</p>
                </div>
              )}

              <label className="block text-sm font-semibold text-[#334155]">
                {form.scheduleType === 'meeting' ? 'Judul Rapat / Kegiatan' : 'Judul / Materi (opsional)'} {form.scheduleType === 'meeting' && <span className="text-rose-600">*</span>}
                <input
                  required={form.scheduleType === 'meeting'}
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder={form.scheduleType === 'meeting' ? 'Contoh: Rapat Evaluasi Bulanan Guru' : 'Kosongkan untuk memakai nama mata pelajaran'}
                  className="mt-1.5 w-full border border-[#cbd5e1] px-3 py-2.5 text-sm font-normal outline-none focus:border-[#2563eb]"
                />
              </label>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-semibold text-[#334155]">
                  Ruangan / Lokasi
                  <input
                    value={form.room}
                    onChange={(e) => setForm({ ...form, room: e.target.value })}
                    placeholder={form.scheduleType === 'meeting' ? 'Contoh: Ruang Guru / Aula' : 'Contoh: Ruang Kelas 4A'}
                    className="mt-1.5 w-full border border-[#cbd5e1] px-3 py-2.5 text-sm font-normal outline-none focus:border-[#2563eb]"
                  />
                </label>

                {form.scheduleType === 'teaching' && (
                  <label className="block text-sm font-semibold text-[#334155]">
                    Kelas (opsional)
                    <select
                      value={form.classId}
                      onChange={(e) => setForm({ ...form, classId: e.target.value })}
                      className="mt-1.5 w-full border border-[#cbd5e1] bg-white px-3 py-2.5 text-sm font-normal outline-none focus:border-[#2563eb]"
                    >
                      <option value="">-- Pilih Kelas --</option>
                      {classes.map((c) => (
                        <option key={c.id} value={c.id}>{c.className} ({c.academicYear})</option>
                      ))}
                    </select>
                  </label>
                )}
              </div>

              {form.scheduleType === 'meeting' && (
                <label className="flex items-center gap-3 border border-[#e2e8f0] p-3 text-sm font-semibold text-[#334155]">
                  <input
                    type="checkbox"
                    checked={form.targetAllTeachers}
                    onChange={(e) => setForm({ ...form, targetAllTeachers: e.target.checked })}
                    className="h-4 w-4 accent-[#2563eb]"
                  />
                  <span>Tampilkan untuk semua guru (Wali Kelas & Guru Mata Pelajaran)</span>
                </label>
              )}

              {(form.scheduleType === 'teaching' || !form.targetAllTeachers) && (
                <label className="block text-sm font-semibold text-[#334155]">
                  {form.scheduleType === 'meeting' ? 'Guru Peserta' : 'Guru Pengajar Utama'} <span className="text-rose-600">*</span>
                  <select
                    required={form.scheduleType === 'teaching' || !form.targetAllTeachers}
                    value={form.teacherUserId}
                    onChange={(e) => setForm({ ...form, teacherUserId: e.target.value })}
                    className="mt-1.5 w-full border border-[#cbd5e1] bg-white px-3 py-2.5 text-sm font-normal outline-none focus:border-[#2563eb]"
                  >
                    <option value="">-- Pilih Guru --</option>
                    {teachers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({formatTeacherType(t.teacherType)})
                      </option>
                    ))}
                  </select>
                </label>
              )}

              {form.scheduleType === 'teaching' && (
                <div className="space-y-3 border border-[#e2e8f0] bg-[#f8fafc] p-4">
                  <label className="flex items-center gap-3 text-sm font-semibold text-[#334155]">
                    <input
                      type="checkbox"
                      checked={form.isTeacherAbsent}
                      onChange={(e) => setForm({ ...form, isTeacherAbsent: e.target.checked })}
                      className="h-4 w-4 accent-[#2563eb]"
                    />
                    <span>Guru utama berhalangan hadir — tugaskan guru pengganti</span>
                  </label>

                  {form.isTeacherAbsent && (
                    <div className="grid gap-3 pt-1 sm:grid-cols-2">
                      <label className="block text-xs font-semibold text-[#334155]">
                        Guru Pengganti
                        <select
                          value={form.substituteTeacherUserId}
                          onChange={(e) => setForm({ ...form, substituteTeacherUserId: e.target.value })}
                          className="mt-1 w-full border border-[#cbd5e1] bg-white px-3 py-2 text-sm font-normal outline-none focus:border-[#2563eb]"
                        >
                          <option value="">-- Pilih Guru Pengganti --</option>
                          {teachers
                            .filter((t) => String(t.id) !== form.teacherUserId)
                            .map((t) => (
                              <option key={t.id} value={t.id}>
                                {t.name} ({formatTeacherType(t.teacherType)})
                              </option>
                            ))}
                        </select>
                      </label>

                      <label className="block text-xs font-semibold text-[#334155]">
                        Alasan / Catatan Penggantian
                        <input
                          value={form.substitutionNote}
                          onChange={(e) => setForm({ ...form, substitutionNote: e.target.value })}
                          placeholder="Contoh: Sakit / Izin dinas"
                          className="mt-1 w-full border border-[#cbd5e1] bg-white px-3 py-2 text-sm font-normal outline-none focus:border-[#2563eb]"
                        />
                      </label>
                    </div>
                  )}
                </div>
              )}

              <label className="block text-sm font-semibold text-[#334155]">
                Catatan tambahan
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Informasi tambahan untuk guru..."
                  className="mt-1.5 w-full border border-[#cbd5e1] px-3 py-2 text-sm font-normal outline-none focus:border-[#2563eb]"
                />
              </label>

              <div className="flex justify-end gap-3 border-t border-[#e2e8f0] pt-4">
                <button type="button" onClick={() => setFormOpen(false)} className="border border-[#cbd5e1] px-4 py-2.5 text-sm font-semibold text-[#475569]">
                  Batal
                </button>
                <button disabled={saving} className="bg-[#2563eb] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#1d4ed8] disabled:opacity-60">
                  {saving ? 'Menyimpan...' : 'Simpan Jadwal'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* Quick Substitute Modal */}
      {subModalTarget && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-[#0f172a]/55 p-4 backdrop-blur-[2px]"
          onMouseDown={(event) => { if (event.target === event.currentTarget) setSubModalTarget(null); }}
        >
          <section role="dialog" aria-modal="true" className="w-full max-w-md bg-white p-6 shadow-2xl">
            <header className="flex items-start justify-between border-b border-[#e2e8f0] pb-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-[#a66b05]">Penggantian Guru</p>
                <h2 className="mt-1 font-display text-lg font-bold text-[#1e3a8a]">{subModalTarget.title}</h2>
                <p className="mt-1 text-xs text-[#64748b]">
                  {subModalTarget.dayOfWeek} · {subModalTarget.startTime}–{subModalTarget.endTime} · Guru utama: {subModalTarget.teacher?.name || '—'}
                </p>
              </div>
              <button type="button" onClick={() => setSubModalTarget(null)} className="text-2xl text-[#64748b]">×</button>
            </header>

            <form onSubmit={submitSubstitution} className="mt-4 space-y-4">
              <label className="block text-sm font-semibold text-[#334155]">
                Pilih Guru Pengganti <span className="text-rose-600">*</span>
                <select
                  required
                  value={subForm.substituteTeacherUserId}
                  onChange={(e) => setSubForm({ ...subForm, substituteTeacherUserId: e.target.value })}
                  className="mt-1.5 w-full border border-[#cbd5e1] bg-white px-3 py-2.5 text-sm font-normal outline-none focus:border-[#2563eb]"
                >
                  <option value="">-- Pilih Guru --</option>
                  {teachers
                    .filter((t) => t.id !== subModalTarget.teacherUserId)
                    .map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({formatTeacherType(t.teacherType)})
                      </option>
                    ))}
                </select>
              </label>

              <label className="block text-sm font-semibold text-[#334155]">
                Alasan ketidakhadiran / catatan
                <input
                  value={subForm.substitutionNote}
                  onChange={(e) => setSubForm({ ...subForm, substitutionNote: e.target.value })}
                  placeholder="Contoh: Guru utama izin sakit"
                  className="mt-1.5 w-full border border-[#cbd5e1] px-3 py-2.5 text-sm font-normal outline-none focus:border-[#2563eb]"
                />
              </label>

              <div className="flex justify-end gap-2 border-t border-[#e2e8f0] pt-4">
                <button type="button" onClick={() => setSubModalTarget(null)} className="border border-[#cbd5e1] px-4 py-2 text-sm font-semibold text-[#475569]">
                  Batal
                </button>
                <button disabled={subSaving} className="bg-[#2563eb] px-4 py-2 text-sm font-bold text-white hover:bg-[#1d4ed8] disabled:opacity-60">
                  {subSaving ? 'Menyimpan...' : 'Tetapkan Pengganti'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
