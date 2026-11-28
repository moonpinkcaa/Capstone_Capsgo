import { useCallback, useEffect, useState } from 'react';
import api from '../../lib/api';
import { Toast } from '../../components/operator/Toast';
import type { ToastMessage } from '../../components/operator/Toast';

type Student = { id: number; fullName: string; studentNumber?: string | null; isActive: boolean };
type Teacher = { id: number; name: string; username: string };
type SchoolClass = { id: number; className: string; gradeLevel?: number | null; academicYear: string; isActive: boolean; students: Student[]; teachingAssignments: { teacherUserId: number; teacher: Teacher }[] };

export default function ClassManager() {
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [assignments, setAssignments] = useState<Record<number, number[]>>({});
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
      setAssignments(Object.fromEntries(classResponse.data.map((item: SchoolClass) => [item.id, item.teachingAssignments.map((assignment) => assignment.teacherUserId)])));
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
      await api.put(`/operator/classes/${schoolClass.id}/teachers`, { userIds: assignments[schoolClass.id] || [] });
      notify('Penugasan disimpan', `Akses ${schoolClass.className} diperbarui untuk Guru terpilih.`);
      await load();
    } catch (error: any) {
      notify('Gagal menyimpan penugasan', error.response?.data?.error || 'Periksa status akun Guru.', 'error');
    }
  }

  return <div className="mx-auto max-w-7xl space-y-6">
    <Toast toast={toast} onClose={() => setToast(null)} />
    <header><p className="text-xs font-bold uppercase tracking-[.18em] text-[#a66b05]">Pengaturan data internal</p><h1 className="mt-2 font-display text-3xl font-bold text-[#173d32]">Kelas & Siswa</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-[#68736d]">Atur daftar siswa dan penugasan Guru. Guru hanya dapat mengisi absensi pada kelas yang ditugaskan di sini.</p></header>

    <form onSubmit={createClass} className="grid gap-4 border border-[#dfe6df] bg-white p-5 shadow-sm sm:grid-cols-2 lg:grid-cols-4 lg:items-end"><label className="text-sm font-semibold text-[#36443c] lg:col-span-2">Nama kelas<input required maxLength={100} value={classForm.className} onChange={(event) => setClassForm({ ...classForm, className: event.target.value })} placeholder="Contoh: Kelas 4A" className="mt-1.5 w-full border border-[#dfe6df] px-3 py-2.5 text-sm font-normal outline-none focus:border-[#4169b2]" /></label><label className="text-sm font-semibold text-[#36443c]">Tingkat kelas<input type="number" min="1" max="12" value={classForm.gradeLevel} onChange={(event) => setClassForm({ ...classForm, gradeLevel: event.target.value })} placeholder="1–6" className="mt-1.5 w-full border border-[#dfe6df] px-3 py-2.5 text-sm font-normal outline-none focus:border-[#4169b2]" /></label><label className="text-sm font-semibold text-[#36443c]">Tahun ajaran<input required value={classForm.academicYear} onChange={(event) => setClassForm({ ...classForm, academicYear: event.target.value })} placeholder="2026/2027" className="mt-1.5 w-full border border-[#dfe6df] px-3 py-2.5 text-sm font-normal outline-none focus:border-[#4169b2]" /></label><div className="flex justify-end sm:col-span-2 lg:col-span-4"><button disabled={saving} className="bg-[#173d32] px-5 py-2.5 text-sm font-bold text-white disabled:opacity-60">{saving ? 'Menyimpan...' : 'Tambah kelas'}</button></div></form>

    {loading ? <div className="border border-[#dfe6df] bg-white p-10 text-center text-sm text-[#68736d]">Memuat kelas..</div> : classes.length === 0 ? <div className="border border-dashed border-[#cfd9d0] bg-white p-12 text-center"><span className="material-symbols-outlined text-4xl text-[#aab4ac]">meeting_room</span><h2 className="mt-3 font-display font-bold text-[#173d32]">Belum ada kelas</h2><p className="mt-1 text-sm text-[#68736d]">Buat kelas terlebih dahulu untuk menyiapkan absensi Guru.</p></div> : <div className="space-y-5">{classes.map((schoolClass) => <section key={schoolClass.id} className="overflow-hidden border border-[#dfe6df] bg-white shadow-sm"><header className="flex flex-col justify-between gap-3 border-b border-[#edf0ed] bg-[#fbfcfa] p-5 sm:flex-row sm:items-center"><div><div className="flex flex-wrap items-center gap-2"><h2 className="font-display text-lg font-bold text-[#173d32]">{schoolClass.className}</h2>{schoolClass.className.includes('(Demo Absensi)') && <span className="bg-amber-100 px-2 py-1 text-[10px] font-bold uppercase text-amber-800">Data demo</span>}</div><p className="mt-1 text-xs text-[#68736d]">{schoolClass.gradeLevel ? `Kelas ${schoolClass.gradeLevel} · ` : ''}Tahun ajaran {schoolClass.academicYear} · {schoolClass.students.filter((student) => student.isActive).length} siswa aktif</p></div><span className="material-symbols-outlined text-2xl text-[#a66b05]">class</span></header>
      <div className="grid gap-6 p-5 lg:grid-cols-2">
        <div><h3 className="font-display font-bold text-[#173d32]">Daftar siswa</h3><form onSubmit={(event) => void addStudent(event, schoolClass)} className="mt-3 flex flex-col gap-2 sm:flex-row"><input required value={studentForms[schoolClass.id]?.fullName || ''} onChange={(event) => setStudentForms((current) => ({ ...current, [schoolClass.id]: { ...(current[schoolClass.id] || { fullName: '', studentNumber: '' }), fullName: event.target.value } }))} placeholder="Nama siswa" className="min-w-0 flex-1 border border-[#dfe6df] px-3 py-2 text-sm outline-none focus:border-[#4169b2]" /><input value={studentForms[schoolClass.id]?.studentNumber || ''} onChange={(event) => setStudentForms((current) => ({ ...current, [schoolClass.id]: { ...(current[schoolClass.id] || { fullName: '', studentNumber: '' }), studentNumber: event.target.value } }))} placeholder="NIS (opsional)" className="w-full border border-[#dfe6df] px-3 py-2 text-sm outline-none focus:border-[#4169b2] sm:w-36" /><button className="bg-[#173d32] px-3 py-2 text-xs font-bold text-white">Tambah</button></form><div className="mt-3 max-h-64 divide-y divide-[#edf0ed] overflow-y-auto">{schoolClass.students.filter((student) => student.isActive).map((student, index) => <div key={student.id} className="flex items-center gap-3 py-2"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#edf2ed] text-[10px] font-bold text-[#526158]">{index + 1}</span><span className="flex-1 text-sm text-[#36443c]">{student.fullName}</span><span className="text-xs text-[#87918b]">{student.studentNumber || '—'}</span></div>)}{schoolClass.students.filter((student) => student.isActive).length === 0 && <p className="py-4 text-sm text-[#87918b]">Belum ada siswa.</p>}</div></div>
        <div><div className="flex items-center justify-between gap-2"><div><h3 className="font-display font-bold text-[#173d32]">Penugasan Guru</h3><p className="mt-1 text-xs text-[#68736d]">Guru terpilih dapat melihat kelas dan mengisi absensi.</p></div><button onClick={() => void saveAssignments(schoolClass)} className="shrink-0 bg-[#173d32] px-3 py-2 text-xs font-bold text-white">Simpan</button></div><div className="mt-3 max-h-64 space-y-1 overflow-y-auto border border-[#edf0ed] p-2">{teachers.map((teacher) => { const checked = (assignments[schoolClass.id] || []).includes(teacher.id); return <label key={teacher.id} className="flex cursor-pointer items-center gap-3 p-2 hover:bg-[#f7f8f4]"><input type="checkbox" checked={checked} onChange={(event) => setAssignments((current) => ({ ...current, [schoolClass.id]: event.target.checked ? [...(current[schoolClass.id] || []), teacher.id] : (current[schoolClass.id] || []).filter((id) => id !== teacher.id) }))} className="h-4 w-4 accent-[#173d32]" /><span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-[#36443c]">{teacher.name}</span><span className="block text-xs text-[#87918b]">@{teacher.username}</span></span></label>; })}{teachers.length === 0 && <p className="p-3 text-sm text-[#87918b]">Belum ada akun Guru aktif.</p>}</div></div>
      </div></section>)}</div>}
  </div>;
}
