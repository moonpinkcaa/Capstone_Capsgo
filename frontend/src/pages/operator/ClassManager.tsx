import { useCallback, useEffect, useState } from 'react';
import api from '../../lib/api';
import { Toast } from '../../components/operator/Toast';
import type { ToastMessage } from '../../components/operator/Toast';
import { formatTeacherType, teacherTypeBadgeClass, type TeacherType } from '../../lib/teacherRole';

type Student = { id: number; fullName: string; studentNumber?: string | null; isActive: boolean };
type Teacher = { id: number; name: string; username: string; teacherType?: TeacherType };
type AssignmentEntry = { assignmentRole: TeacherType; subjectName: string };
type SchoolClass = {
  id: number;
  className: string;
  gradeLevel?: number | null;
  academicYear: string;
  isActive: boolean;
  students: Student[];
  teachingAssignments: { teacherUserId: number; assignmentRole?: TeacherType; subjectName?: string | null; teacher: Teacher }[];
};

export default function ClassManager() {
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [assignments, setAssignments] = useState<Record<number, Record<number, AssignmentEntry>>>({});
  const [classForm, setClassForm] = useState({ className: '', gradeLevel: '', academicYear: '2026/2027' });
  const [studentForms, setStudentForms] = useState<Record<number, { fullName: string; studentNumber: string }>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const notify = (title: string, message: string, type: ToastMessage['type'] = 'success') => setToast({ id: Date.now(), title, message, type });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [classResponse, teacherResponse] = await Promise.all([api.get('/operator/classes'), api.get('/operator/users')]);
      setClasses(classResponse.data);
      setTeachers(teacherResponse.data.filter((teacher: any) => teacher.isActive));
      setAssignments(
        Object.fromEntries(
          (classResponse.data as SchoolClass[]).map((item) => [
            item.id,
            Object.fromEntries(
              item.teachingAssignments.map((a) => [
                a.teacherUserId,
                {
                  assignmentRole: a.assignmentRole || a.teacher?.teacherType || 'wali_kelas',
                  subjectName: a.subjectName || '',
                },
              ]),
            ),
          ]),
        ),
      );
    } catch {
      notify('Gagal memuat data', 'Pastikan backend sudah diperbarui dan coba lagi.', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function createClass(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    try {
      await api.post('/operator/classes', { ...classForm, gradeLevel: classForm.gradeLevel ? Number(classForm.gradeLevel) : null });
      setClassForm({ className: '', gradeLevel: '', academicYear: '2026/2027' });
      notify('Kelas ditambahkan', 'Kelas baru berhasil dibuat.');
      await load();
    } catch (error: any) {
      notify('Gagal menambah kelas', error.response?.data?.error || 'Periksa kembali data kelas.', 'error');
    } finally { setSaving(false); }
  }

  async function addStudent(event: React.FormEvent<HTMLFormElement>, schoolClass: SchoolClass) {
    event.preventDefault();
    const studentForm = studentForms[schoolClass.id] || { fullName: '', studentNumber: '' };
    try {
      await api.post(`/operator/classes/${schoolClass.id}/students`, studentForm);
      setStudentForms((current) => ({ ...current, [schoolClass.id]: { fullName: '', studentNumber: '' } }));
      notify('Siswa ditambahkan', `${studentForm.fullName} masuk ke ${schoolClass.className}.`);
      await load();
    } catch (error: any) {
      notify('Gagal menambah siswa', error.response?.data?.error || 'Periksa kembali data siswa.', 'error');
    }
  }

  async function saveAssignments(schoolClass: SchoolClass) {
    try {
      const classMap = assignments[schoolClass.id] || {};
      const payload = Object.entries(classMap).map(([teacherId, info]) => ({
        userId: Number(teacherId),
        assignmentRole: info.assignmentRole,
        subjectName: info.subjectName.trim() || null,
      }));
      await api.put(`/operator/classes/${schoolClass.id}/teachers`, { assignments: payload });
      notify('Penugasan disimpan', `Akses ${schoolClass.className} diperbarui untuk Guru terpilih.`);
      await load();
    } catch (error: any) {
      notify('Gagal menyimpan penugasan', error.response?.data?.error || 'Periksa status akun Guru.', 'error');
    }
  }

  return <div className="mx-auto max-w-7xl space-y-6">
    <Toast toast={toast} onClose={() => setToast(null)} />
    <header><p className="text-xs font-bold uppercase tracking-[.18em] text-[#a66b05]">Pengaturan data internal</p><h1 className="mt-2 font-display text-3xl font-bold text-[#1e3a8a]">Kelas & Siswa</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-[#64748b]">Atur daftar siswa serta penugasan Wali Kelas dan Guru Mata Pelajaran. Guru hanya dapat mengisi absensi pada kelas yang ditugaskan di sini.</p></header>

    <form onSubmit={createClass} className="grid gap-4 border border-[#cbd5e1] bg-white p-5 shadow-sm sm:grid-cols-2 lg:grid-cols-4 lg:items-end"><label className="text-sm font-semibold text-[#334155] lg:col-span-2">Nama kelas<input required maxLength={100} value={classForm.className} onChange={(event) => setClassForm({ ...classForm, className: event.target.value })} placeholder="Contoh: Kelas 4A" className="mt-1.5 w-full border border-[#cbd5e1] px-3 py-2.5 text-sm font-normal outline-none focus:border-[#2563eb]" /></label><label className="text-sm font-semibold text-[#334155]">Tingkat kelas<input type="number" min="1" max="12" value={classForm.gradeLevel} onChange={(event) => setClassForm({ ...classForm, gradeLevel: event.target.value })} placeholder="1–6" className="mt-1.5 w-full border border-[#cbd5e1] px-3 py-2.5 text-sm font-normal outline-none focus:border-[#2563eb]" /></label><label className="text-sm font-semibold text-[#334155]">Tahun ajaran<input required value={classForm.academicYear} onChange={(event) => setClassForm({ ...classForm, academicYear: event.target.value })} placeholder="2026/2027" className="mt-1.5 w-full border border-[#cbd5e1] px-3 py-2.5 text-sm font-normal outline-none focus:border-[#2563eb]" /></label><div className="flex justify-end sm:col-span-2 lg:col-span-4"><button disabled={saving} className="bg-[#2563eb] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#1d4ed8] disabled:opacity-60">{saving ? 'Menyimpan...' : 'Tambah kelas'}</button></div></form>

    {loading ? <div className="border border-[#cbd5e1] bg-white p-10 text-center text-sm text-[#64748b]">Memuat kelas..</div> : classes.length === 0 ? <div className="border border-dashed border-[#cbd5e1] bg-white p-12 text-center"><span className="material-symbols-outlined text-4xl text-[#94a3b8]">meeting_room</span><h2 className="mt-3 font-display font-bold text-[#1e3a8a]">Belum ada kelas</h2><p className="mt-1 text-sm text-[#64748b]">Buat kelas terlebih dahulu untuk menyiapkan absensi Guru.</p></div> : <div className="space-y-5">{classes.map((schoolClass) => <section key={schoolClass.id} className="overflow-hidden border border-[#cbd5e1] bg-white shadow-sm"><header className="flex flex-col justify-between gap-3 border-b border-[#e2e8f0] bg-[#f8fafc] p-5 sm:flex-row sm:items-center"><div><div className="flex flex-wrap items-center gap-2"><h2 className="font-display text-lg font-bold text-[#1e3a8a]">{schoolClass.className}</h2>{schoolClass.className.includes('(Demo Absensi)') && <span className="bg-amber-100 px-2 py-1 text-[10px] font-bold uppercase text-amber-800">Data demo</span>}</div><p className="mt-1 text-xs text-[#64748b]">{schoolClass.gradeLevel ? `Kelas ${schoolClass.gradeLevel} · ` : ''}Tahun ajaran {schoolClass.academicYear} · {schoolClass.students.filter((student) => student.isActive).length} siswa aktif</p></div><span className="material-symbols-outlined text-2xl text-[#a66b05]">class</span></header>
      <div className="grid gap-6 p-5 lg:grid-cols-2">
        <div><h3 className="font-display font-bold text-[#1e3a8a]">Daftar siswa</h3><form onSubmit={(event) => void addStudent(event, schoolClass)} className="mt-3 flex flex-col gap-2 sm:flex-row"><input required value={studentForms[schoolClass.id]?.fullName || ''} onChange={(event) => setStudentForms((current) => ({ ...current, [schoolClass.id]: { ...(current[schoolClass.id] || { fullName: '', studentNumber: '' }), fullName: event.target.value } }))} placeholder="Nama siswa" className="min-w-0 flex-1 border border-[#cbd5e1] px-3 py-2 text-sm outline-none focus:border-[#2563eb]" /><input value={studentForms[schoolClass.id]?.studentNumber || ''} onChange={(event) => setStudentForms((current) => ({ ...current, [schoolClass.id]: { ...(current[schoolClass.id] || { fullName: '', studentNumber: '' }), studentNumber: event.target.value } }))} placeholder="NIS (opsional)" className="w-full border border-[#cbd5e1] px-3 py-2 text-sm outline-none focus:border-[#2563eb] sm:w-36" /><button className="bg-[#2563eb] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#1d4ed8]">Tambah</button></form><div className="mt-3 max-h-72 divide-y divide-[#e2e8f0] overflow-y-auto">{schoolClass.students.filter((student) => student.isActive).map((student, index) => <div key={student.id} className="flex items-center gap-3 py-2"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#eff6ff] text-[10px] font-bold text-[#2563eb]">{index + 1}</span><span className="flex-1 text-sm text-[#334155]">{student.fullName}</span><span className="text-xs text-[#64748b]">{student.studentNumber || '—'}</span></div>)}{schoolClass.students.filter((student) => student.isActive).length === 0 && <p className="py-4 text-sm text-[#64748b]">Belum ada siswa.</p>}</div></div>
        <div><div className="flex items-center justify-between gap-2"><div><h3 className="font-display font-bold text-[#1e3a8a]">Penugasan Guru</h3><p className="mt-1 text-xs text-[#64748b]">Tandai peran Wali Kelas atau Guru Mata Pelajaran untuk kelas ini.</p></div><button onClick={() => void saveAssignments(schoolClass)} className="shrink-0 bg-[#2563eb] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#1d4ed8]">Simpan</button></div><div className="mt-3 max-h-72 space-y-2 overflow-y-auto border border-[#e2e8f0] p-2">{teachers.map((teacher) => {
          const entry = assignments[schoolClass.id]?.[teacher.id];
          const checked = Boolean(entry);
          return (
            <div key={teacher.id} className={`border p-2.5 transition ${checked ? 'border-blue-200 bg-[#eff6ff]/50' : 'border-transparent hover:bg-[#f8fafc]'}`}>
              <label className="flex cursor-pointer items-center gap-3">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(event) => {
                    const isChecked = event.target.checked;
                    setAssignments((current) => {
                      const nextClass = { ...(current[schoolClass.id] || {}) };
                      if (isChecked) {
                        nextClass[teacher.id] = {
                          assignmentRole: teacher.teacherType || 'wali_kelas',
                          subjectName: '',
                        };
                      } else {
                        delete nextClass[teacher.id];
                      }
                      return { ...current, [schoolClass.id]: nextClass };
                    });
                  }}
                  className="h-4 w-4 accent-[#2563eb]"
                />
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="truncate text-sm font-semibold text-[#334155]">{teacher.name}</span>
                    <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${teacherTypeBadgeClass(teacher.teacherType)}`}>
                      {formatTeacherType(teacher.teacherType)}
                    </span>
                  </span>
                  <span className="block text-xs text-[#64748b]">@{teacher.username}</span>
                </span>
              </label>
              {checked && entry && (
                <div className="mt-2 grid gap-2 pl-7 sm:grid-cols-2">
                  <select
                    aria-label={`Peran ${teacher.name} di ${schoolClass.className}`}
                    value={entry.assignmentRole}
                    onChange={(event) => {
                      const role = event.target.value as TeacherType;
                      setAssignments((current) => ({
                        ...current,
                        [schoolClass.id]: {
                          ...current[schoolClass.id],
                          [teacher.id]: { ...entry, assignmentRole: role },
                        },
                      }));
                    }}
                    className="border border-[#cbd5e1] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#1e3a8a] outline-none focus:border-[#2563eb]"
                  >
                    <option value="wali_kelas">Wali Kelas</option>
                    <option value="guru_mapel">Guru Mata Pelajaran</option>
                  </select>
                  <input
                    value={entry.subjectName}
                    onChange={(event) => {
                      const subjectName = event.target.value;
                      setAssignments((current) => ({
                        ...current,
                        [schoolClass.id]: {
                          ...current[schoolClass.id],
                          [teacher.id]: { ...entry, subjectName },
                        },
                      }));
                    }}
                    placeholder={entry.assignmentRole === 'wali_kelas' ? 'Keterangan (mis. Wali Kelas)' : 'Mata pelajaran (mis. PJOK)'}
                    className="border border-[#cbd5e1] bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#2563eb]"
                  />
                </div>
              )}
            </div>
          );
        })}{teachers.length === 0 && <p className="p-3 text-sm text-[#64748b]">Belum ada akun Guru aktif.</p>}</div></div>
      </div></section>)}</div>}
  </div>;
}
