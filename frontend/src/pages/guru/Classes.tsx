import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../lib/api';

type SchoolClass = { id: number; className: string; gradeLevel?: number | null; academicYear: string; students: { id: number; fullName: string; studentNumber?: string | null }[] };

export default function GuruClasses() {
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    api.get('/guru/classes').then((response) => setClasses(response.data)).catch(() => setFailed(true)).finally(() => setLoading(false));
  }, []);

  return <div className="mx-auto max-w-7xl space-y-6">
    <header><p className="text-sm text-[#68736d]">Daftar kelas dan siswa yang berada dalam tanggung jawab Anda.</p></header>
    {loading ? <div className="border border-[#dfe6df] bg-white p-10 text-center text-sm text-[#68736d]">Memuat kelas...</div> : failed ? <div role="alert" className="border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800">Kelas gagal dimuat. Muat ulang halaman atau hubungi Operator.</div> : classes.length === 0 ? <section className="border border-[#dfe6df] bg-white p-8 shadow-sm sm:p-12"><div className="mx-auto max-w-lg text-center"><span className="material-symbols-outlined text-5xl text-[#aab4ac]">group_off</span><h2 className="mt-3 font-display font-bold text-[#173d32]">Belum ada kelas yang ditugaskan</h2><p className="mt-2 text-sm leading-6 text-[#68736d]">Daftar kelas hanya muncul setelah Operator menetapkan kelas ke akun Anda. Data siswa kelas lain tidak dapat dibuka.</p><p className="mt-3 text-xs text-[#87918b]">Minta Operator membuka menu Kelas & Siswa dan mengatur penugasan Guru.</p></div></section> : <div className="grid gap-5 lg:grid-cols-2">{classes.map((schoolClass) => <section key={schoolClass.id} className="overflow-hidden border border-[#dfe6df] bg-white shadow-sm"><header className="flex items-center justify-between border-b border-[#edf0ed] bg-[#fbfcfa] p-5"><div><h2 className="font-display text-lg font-bold text-[#173d32]">{schoolClass.className}</h2><p className="mt-1 text-xs text-[#68736d]">{schoolClass.gradeLevel ? `Tingkat ${schoolClass.gradeLevel} · ` : ''}Tahun ajaran {schoolClass.academicYear}</p></div><span className="flex h-11 w-11 items-center justify-center bg-[#e5f3e8] text-[#2d7040]"><span className="material-symbols-outlined">groups</span></span></header><div className="p-5"><div className="flex items-center justify-between"><h3 className="text-sm font-bold text-[#36443c]">Daftar siswa</h3><span className="bg-[#edf2ed] px-2.5 py-1 text-xs font-bold text-[#526158]">{schoolClass.students.length} siswa</span></div><div className="mt-3 max-h-72 divide-y divide-[#edf0ed] overflow-y-auto">{schoolClass.students.map((student, index) => <div key={student.id} className="flex items-center gap-3 py-2.5"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#f0f4ef] text-xs font-bold text-[#526158]">{index + 1}</span><span className="min-w-0 flex-1 truncate text-sm text-[#36443c]">{student.fullName}</span><span className="text-xs text-[#87918b]">{student.studentNumber || ''}</span></div>)}</div><Link to={`/guru/absensi?classId=${schoolClass.id}`} className="mt-5 inline-flex w-full items-center justify-center gap-2 bg-[#173d32] px-4 py-3 text-sm font-bold text-white hover:bg-[#0d2c25]">Buka absensi kelas <span className="material-symbols-outlined text-lg">fact_check</span></Link></div></section>)}</div>}
    <div className="flex gap-3 border border-[#eadfbd] bg-[#fff9e9] p-4"><span className="material-symbols-outlined text-[#a66b05]">privacy_tip</span><p className="text-xs leading-5 text-[#786744]">Data siswa bersifat internal. Anda hanya dapat melihat kelas yang telah ditugaskan kepada akun ini.</p></div>
  </div>;
}
