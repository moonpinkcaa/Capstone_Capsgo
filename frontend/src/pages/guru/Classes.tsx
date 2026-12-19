import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import api from '../../lib/api';

import { formatTeacherType, type TeacherType } from '../../lib/teacherRole';

type Student = { id: number; fullName: string; studentNumber?: string | null; createdAt?: string; isActive?: boolean };
type SchoolClass = { id: number; className: string; gradeLevel?: number | null; academicYear: string; students: Student[]; teachingAssignments: { assignmentRole?: TeacherType; subjectName?: string | null }[] };
type StudentForm = { fullName: string; studentNumber: string };

export default function GuruClasses() {
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [studentForms, setStudentForms] = useState<Record<number, StudentForm>>({});
  const [savingClassId, setSavingClassId] = useState<number | null>(null);
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null);
  const [selectedStudent, setSelectedStudent] = useState<{ student: Student; schoolClass: SchoolClass } | null>(null);

  const loadClasses = useCallback(async () => {
    try {
      const response = await api.get('/guru/classes');
      setClasses(response.data);
      setFailed(false);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadClasses(); }, [loadClasses]);

  async function addStudent(event: FormEvent<HTMLFormElement>, schoolClass: SchoolClass) {
    event.preventDefault();
    const form = studentForms[schoolClass.id] || { fullName: '', studentNumber: '' };
    setSavingClassId(schoolClass.id);
    setMessage(null);
    try {
      await api.post(`/guru/classes/${schoolClass.id}/students`, {
        fullName: form.fullName,
        studentNumber: form.studentNumber.trim() || null,
      });
      setStudentForms((current) => ({ ...current, [schoolClass.id]: { fullName: '', studentNumber: '' } }));
      setMessage({ text: `Siswa berhasil ditambahkan ke ${schoolClass.className}.` });
      await loadClasses();
    } catch (error: any) {
      setMessage({ text: error.response?.data?.error || 'Siswa gagal ditambahkan. Silakan coba lagi.', error: true });
    } finally {
      setSavingClassId(null);
    }
  }

  const formatDate = (value?: string) => value
    ? new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(value))
    : '—';

  return <div className="mx-auto max-w-7xl space-y-6">
    <header><p className="text-sm text-[#64748b]">Daftar kelas, mata pelajaran, dan data siswa yang berada dalam tanggung jawab Anda.</p></header>
    {message && <div role={message.error ? 'alert' : 'status'} className={`border px-4 py-3 text-sm ${message.error ? 'border-rose-200 bg-rose-50 text-rose-800' : 'border-blue-200 bg-blue-50 text-blue-800'}`}>{message.text}<button onClick={() => setMessage(null)} className="float-right font-bold" aria-label="Tutup pesan">×</button></div>}
    {loading ? <div className="border border-[#cbd5e1] bg-white p-10 text-center text-sm text-[#64748b]">Memuat kelas...</div> : failed ? <div role="alert" className="border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800">Kelas gagal dimuat. Muat ulang halaman atau hubungi Operator.</div> : classes.length === 0 ? <section className="border border-[#cbd5e1] bg-white p-8 shadow-sm sm:p-12"><div className="mx-auto max-w-lg text-center"><span className="material-symbols-outlined text-5xl text-[#94a3b8]">group_off</span><h2 className="mt-3 font-display font-bold text-[#1e3a8a]">Belum ada kelas yang ditugaskan</h2><p className="mt-2 text-sm leading-6 text-[#64748b]">Daftar kelas hanya muncul setelah Operator menetapkan kelas ke akun Anda. Data siswa kelas lain tidak dapat dibuka.</p><p className="mt-3 text-xs text-[#64748b]">Minta Operator membuka menu Kelas & Siswa dan mengatur penugasan Guru.</p></div></section> : <div className="grid gap-5 lg:grid-cols-2">{classes.map((schoolClass) => {
      const form = studentForms[schoolClass.id] || { fullName: '', studentNumber: '' };
      return <section key={schoolClass.id} className="overflow-hidden border border-[#cbd5e1] bg-white shadow-sm">
        <header className="flex items-center justify-between border-b border-[#e2e8f0] bg-[#f8fafc] p-5"><div><h2 className="font-display text-lg font-bold text-[#1e3a8a]">{schoolClass.className}</h2><p className="mt-1 text-xs text-[#64748b]">{schoolClass.gradeLevel ? `Tingkat ${schoolClass.gradeLevel} · ` : ''}Tahun ajaran {schoolClass.academicYear}</p><div className="mt-2 flex flex-wrap gap-1.5">{schoolClass.teachingAssignments.map((assignment, idx) => <span key={`role-${idx}`} className="bg-[#eff6ff] border border-blue-200 px-2 py-1 text-[10px] font-bold text-[#1d4ed8]">{formatTeacherType(assignment.assignmentRole)}</span>)}{schoolClass.teachingAssignments.flatMap((assignment) => String(assignment.subjectName ?? '').split(',').map((subject) => subject.trim()).filter(Boolean)).map((subject) => <span key={subject} className="bg-[#dbeafe] px-2 py-1 text-[10px] font-bold text-[#1d4ed8]">{subject}</span>)}</div></div><span className="flex h-11 w-11 items-center justify-center bg-[#dbeafe] text-[#2563eb]"><span className="material-symbols-outlined">groups</span></span></header>
        <div className="p-5"><div className="flex items-center justify-between"><h3 className="text-sm font-bold text-[#334155]">Daftar siswa</h3><span className="bg-[#eff6ff] px-2.5 py-1 text-xs font-bold text-[#2563eb]">{schoolClass.students.length} siswa</span></div>
          <div className="mt-3 max-h-72 divide-y divide-[#e2e8f0] overflow-y-auto">{schoolClass.students.map((student, index) => <div key={student.id} className="flex items-center gap-3 py-2"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#eff6ff] text-[10px] font-bold text-[#2563eb]">{index + 1}</span><span className="min-w-0 flex-1"><strong className="block truncate text-sm text-[#334155]">{student.fullName}</strong><span className="text-xs text-[#64748b]">{student.studentNumber || 'Tanpa NIS'}</span></span><button onClick={() => setSelectedStudent({ student, schoolClass })} className="shrink-0 text-xs font-bold text-[#2563eb] hover:underline">Lihat data</button></div>)}{schoolClass.students.length === 0 && <p className="py-4 text-sm text-[#64748b]">Belum ada siswa di kelas ini.</p>}</div>
          <form onSubmit={(event) => void addStudent(event, schoolClass)} className="mt-5 border-t border-[#e2e8f0] pt-4"><h3 className="text-sm font-bold text-[#334155]">Tambah siswa</h3><div className="mt-2 grid gap-2 sm:grid-cols-[1fr_9rem_auto]"><input required maxLength={150} value={form.fullName} onChange={(event) => setStudentForms((current) => ({ ...current, [schoolClass.id]: { ...form, fullName: event.target.value } }))} placeholder="Nama lengkap siswa" className="min-w-0 border border-[#cbd5e1] px-3 py-2 text-sm outline-none focus:border-[#2563eb]" /><input maxLength={50} value={form.studentNumber} onChange={(event) => setStudentForms((current) => ({ ...current, [schoolClass.id]: { ...form, studentNumber: event.target.value } }))} placeholder="NIS (opsional)" className="min-w-0 border border-[#cbd5e1] px-3 py-2 text-sm outline-none focus:border-[#2563eb]" /><button disabled={savingClassId === schoolClass.id} className="bg-[#2563eb] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#1d4ed8] disabled:opacity-50">{savingClassId === schoolClass.id ? 'Menyimpan...' : 'Tambah'}</button></div></form>
          <Link to={`/guru/absensi?classId=${schoolClass.id}`} className="mt-4 inline-flex w-full items-center justify-center gap-2 bg-[#2563eb] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#1d4ed8]">Buka absensi kelas <span className="material-symbols-outlined text-lg">fact_check</span></Link>
        </div>
      </section>;
    })}</div>}
    <div className="flex gap-3 border border-[#eadfbd] bg-[#fff9e9] p-4"><span className="material-symbols-outlined text-[#a66b05]">privacy_tip</span><p className="text-xs leading-5 text-[#786744]">Data siswa bersifat internal. Anda hanya dapat melihat, menambahkan, dan mengakses siswa pada kelas yang telah ditugaskan kepada akun ini.</p></div>

    {selectedStudent && <div className="fixed inset-0 z-[180] flex items-center justify-center bg-[#0f172a]/55 p-4 backdrop-blur-[2px]" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedStudent(null); }}><section role="dialog" aria-modal="true" aria-labelledby="student-data-title" className="w-full max-w-md bg-white shadow-2xl"><header className="flex items-start justify-between border-b border-[#e2e8f0] p-5"><div><p className="text-xs font-bold uppercase tracking-wide text-[#a66b05]">Data siswa</p><h2 id="student-data-title" className="mt-1 font-display text-xl font-bold text-[#1e3a8a]">{selectedStudent.student.fullName}</h2></div><button onClick={() => setSelectedStudent(null)} aria-label="Tutup data siswa" className="text-2xl text-[#64748b]">×</button></header><dl className="space-y-4 p-5"><div><dt className="text-xs font-semibold text-[#64748b]">Nomor induk siswa</dt><dd className="mt-1 text-sm font-medium text-[#334155]">{selectedStudent.student.studentNumber || 'Belum diisi'}</dd></div><div><dt className="text-xs font-semibold text-[#64748b]">Kelas</dt><dd className="mt-1 text-sm font-medium text-[#334155]">{selectedStudent.schoolClass.className}</dd></div><div><dt className="text-xs font-semibold text-[#64748b]">Tahun ajaran</dt><dd className="mt-1 text-sm font-medium text-[#334155]">{selectedStudent.schoolClass.academicYear}</dd></div><div><dt className="text-xs font-semibold text-[#64748b]">Terdaftar sejak</dt><dd className="mt-1 text-sm font-medium text-[#334155]">{formatDate(selectedStudent.student.createdAt)}</dd></div><div><dt className="text-xs font-semibold text-[#64748b]">Status</dt><dd className="mt-1 text-sm font-medium text-[#2563eb]">{selectedStudent.student.isActive === false ? 'Tidak aktif' : 'Aktif'}</dd></div></dl><footer className="flex justify-end border-t border-[#e2e8f0] p-4"><button onClick={() => setSelectedStudent(null)} className="bg-[#2563eb] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#1d4ed8]">Tutup</button></footer></section></div>}
  </div>;
}
