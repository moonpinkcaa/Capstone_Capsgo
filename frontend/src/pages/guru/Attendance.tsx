import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../../lib/api';
import { Toast } from '../../components/operator/Toast';
import type { ToastMessage } from '../../components/operator/Toast';
import { downloadXlsx } from '../../lib/xlsxExport';

type AttendanceStatus = 'present' | 'permission' | 'sick' | 'absent';
type Student = { id: number; fullName: string; studentNumber?: string | null; classId?: number; className?: string };
type SchoolClass = { id: number; className: string; academicYear: string; students: Student[]; teachingAssignments: { subjectName?: string | null }[] };
type ReportSession = { id: number; classId: number; attendanceDate: string; sessionLabel: string; schoolClass: { id?: number; className: string }; records: { status: AttendanceStatus; student: Student }[] };
type Period = 'daily' | 'weekly' | 'monthly';
type StudentSummary = Student & { className: string; counts: Record<AttendanceStatus, number>; history: { classId: number; date: string; className: string; sessionLabel: string; status: AttendanceStatus }[]; total: number };

const statuses: { key: AttendanceStatus; label: string; short: string; color: string; soft: string }[] = [
  { key: 'present', label: 'Hadir', short: 'H', color: '#2563eb', soft: '#dbeafe' },
  { key: 'permission', label: 'Izin', short: 'I', color: '#9b6500', soft: '#fff1d6' },
  { key: 'sick', label: 'Sakit', short: 'S', color: '#6d28d9', soft: '#ede9fe' },
  { key: 'absent', label: 'Alpa / Bolos', short: 'A', color: '#a44242', soft: '#ffeded' },
];
const statusLabels: Record<AttendanceStatus, string> = { present: 'Hadir', permission: 'Izin', sick: 'Sakit', absent: 'Alpa / Bolos' };

function todayString() {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
}

function dateKey(date: string | Date) {
  return typeof date === 'string' ? date.slice(0, 10) : date.toISOString().slice(0, 10);
}

function dateLabel(date: string, options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }) {
  return new Intl.DateTimeFormat('id-ID', options).format(new Date(`${date}T00:00:00.000Z`));
}

export default function GuruAttendance() {
  const [searchParams] = useSearchParams();
  const editorRef = useRef<HTMLElement>(null);
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [selectedClassId, setSelectedClassId] = useState('');
  const [attendanceDate, setAttendanceDate] = useState(todayString());
  const [sessionLabel, setSessionLabel] = useState('Harian');
  const [existingSessionId, setExistingSessionId] = useState<number | null>(null);
  const [attendance, setAttendance] = useState<Record<number, AttendanceStatus | ''>>({});
  const [loadingClasses, setLoadingClasses] = useState(true);
  const [loadingAttendance, setLoadingAttendance] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmAttendance, setConfirmAttendance] = useState(false);
  const [unmarkedPopup, setUnmarkedPopup] = useState<Student[]>([]);
  const [period, setPeriod] = useState<Period>('monthly');
  const [reportDate, setReportDate] = useState(todayString());
  const [reportClassId, setReportClassId] = useState('all');
  const [reportRefreshKey, setReportRefreshKey] = useState(0);
  const [reportSessions, setReportSessions] = useState<ReportSession[]>([]);
  const [reportStudents, setReportStudents] = useState<Student[]>([]);
  const [studentSearch, setStudentSearch] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState<number | null>(null);
  const [loadingReport, setLoadingReport] = useState(false);
  const [reportError, setReportError] = useState('');
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const notify = (title: string, message: string, type: ToastMessage['type'] = 'success') => setToast({ id: Date.now(), title, message, type });

  useEffect(() => {
    api.get('/guru/classes').then((response) => {
      const loaded: SchoolClass[] = response.data;
      setClasses(loaded);
      const requestedId = Number(searchParams.get('classId'));
      const initial = loaded.some((item) => item.id === requestedId) ? requestedId : loaded[0]?.id;
      if (initial) setSelectedClassId(String(initial));
    }).catch((error: any) => notify('Kelas gagal dimuat', error.response?.data?.error || 'Muat ulang halaman atau hubungi Operator.', 'error')).finally(() => setLoadingClasses(false));
  }, [searchParams]);

  const selectedClass = classes.find((item) => String(item.id) === selectedClassId);

  useEffect(() => {
    if (!selectedClassId || !attendanceDate) return;
    let cancelled = false;
    setLoadingAttendance(true);
    api.get('/guru/attendance/class', { params: { classId: selectedClassId, date: attendanceDate, sessionLabel } }).then((response) => {
      if (cancelled) return;
      setExistingSessionId(response.data.sessionId ?? null);
      setAttendance(Object.fromEntries(response.data.students.map((student: Student & { attendance?: { status: AttendanceStatus } | null }) => [student.id, student.attendance?.status || ''])));
    }).catch((error: any) => {
      if (!cancelled) notify('Absensi gagal dimuat', error.response?.data?.error || 'Silakan coba lagi.', 'error');
    }).finally(() => { if (!cancelled) setLoadingAttendance(false); });
    return () => { cancelled = true; };
  }, [selectedClassId, attendanceDate, sessionLabel]);

  useEffect(() => {
    let cancelled = false;
    setLoadingReport(true);
    setReportError('');
    api.get('/guru/attendance/report', { params: { period, date: reportDate, classId: reportClassId } }).then((response) => {
      if (!cancelled) {
        setReportSessions(response.data.sessions);
        setReportStudents(response.data.students);
      }
    }).catch((error: any) => {
      if (!cancelled) setReportError(error.response?.data?.error || 'Rekap gagal dimuat.');
    }).finally(() => { if (!cancelled) setLoadingReport(false); });
    return () => { cancelled = true; };
  }, [period, reportDate, reportClassId, reportRefreshKey]);

  const summary = useMemo(() => {
    const counts: Record<AttendanceStatus, number> = { present: 0, permission: 0, sick: 0, absent: 0 };
    for (const session of reportSessions) for (const record of session.records) counts[record.status] += 1;
    const total = Object.values(counts).reduce((sum, count) => sum + count, 0);
    return { counts, total };
  }, [reportSessions]);

  const studentSummaries = useMemo(() => {
    const byId = new Map<number, StudentSummary>();
    for (const student of reportStudents) {
      byId.set(student.id, { ...student, className: student.className || '—', counts: { present: 0, permission: 0, sick: 0, absent: 0 }, history: [], total: 0 });
    }
    for (const session of reportSessions) {
      for (const record of session.records) {
        const student = byId.get(record.student.id);
        if (!student) continue;
        student.counts[record.status] += 1;
        student.total += 1;
        student.history.push({
          classId: session.classId || session.schoolClass.id || 0,
          date: dateKey(session.attendanceDate),
          className: session.schoolClass.className,
          sessionLabel: session.sessionLabel,
          status: record.status,
        });
      }
    }
    return [...byId.values()].sort((a, b) => a.fullName.localeCompare(b.fullName, 'id'));
  }, [reportStudents, reportSessions]);

  const flaggedStudents = studentSummaries.filter((student) => student.counts.absent >= 4).sort((a, b) => b.counts.absent - a.counts.absent);
  const visibleStudents = studentSummaries.filter((student) => `${student.fullName} ${student.studentNumber || ''} ${student.className}`.toLocaleLowerCase().includes(studentSearch.toLocaleLowerCase()));
  const selectedStudent = studentSummaries.find((student) => student.id === selectedStudentId) || null;

  const chartRows = useMemo(() => {
    const from = new Date(`${reportDate}T00:00:00.000Z`);
    let first = new Date(from);
    let last = new Date(from);
    if (period === 'weekly') {
      first.setUTCDate(first.getUTCDate() - ((first.getUTCDay() + 6) % 7));
      last = new Date(first);
      last.setUTCDate(last.getUTCDate() + 7);
    } else if (period === 'monthly') {
      first = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), 1));
      last = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth() + 1, 1));
    } else {
      last.setUTCDate(last.getUTCDate() + 1);
    }
    const grouped = new Map<string, Record<AttendanceStatus, number>>();
    for (const session of reportSessions) {
      const key = dateKey(session.attendanceDate);
      const counts = grouped.get(key) || { present: 0, permission: 0, sick: 0, absent: 0 };
      for (const record of session.records) counts[record.status] += 1;
      grouped.set(key, counts);
    }
    const rows: { date: string; counts: Record<AttendanceStatus, number>; total: number }[] = [];
    for (const cursor = new Date(first); cursor < last; cursor.setUTCDate(cursor.getUTCDate() + 1)) {
      const date = cursor.toISOString().slice(0, 10);
      const counts = grouped.get(date) || { present: 0, permission: 0, sick: 0, absent: 0 };
      rows.push({ date, counts, total: Object.values(counts).reduce((sum, count) => sum + count, 0) });
    }
    return rows;
  }, [period, reportDate, reportSessions]);

  function openSessionForEdit(classId: number, date: string, label: string) {
    if (classId) setSelectedClassId(String(classId));
    setAttendanceDate(date);
    setSessionLabel(label || 'Harian');
    setSelectedStudentId(null);
    editorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    notify('Mode perbaikan dibuka', `Silakan ubah status siswa untuk tanggal ${dateLabel(date, { day: 'numeric', month: 'long', year: 'numeric' })} lalu simpan perubahan.`, 'info');
  }

  function requestAttendanceConfirmation() {
    if (!selectedClass || !attendanceDate) return;
    const unmarked = selectedClass.students.filter((student) => !attendance[student.id]);
    if (unmarked.length) {
      setUnmarkedPopup(unmarked);
      return;
    }
    setConfirmAttendance(true);
  }

  function markUnmarkedAndContinue() {
    if (!selectedClass) return;
    setAttendance((current) => {
      const next = { ...current };
      for (const student of selectedClass.students) if (!next[student.id]) next[student.id] = 'present';
      return next;
    });
    setUnmarkedPopup([]);
    setConfirmAttendance(true);
  }

  async function saveAttendance() {
    if (!selectedClass || !attendanceDate) return;
    const unmarked = selectedClass.students.filter((student) => !attendance[student.id]);
    if (unmarked.length) {
      notify('Absensi belum lengkap', `Masih ada ${unmarked.length} siswa yang belum diberi status.`, 'error');
      return;
    }
    setConfirmAttendance(false);
    setSaving(true);
    try {
      const wasEditing = existingSessionId !== null;
      const response = await api.put('/guru/attendance', {
        classId: selectedClass.id,
        attendanceDate,
        sessionLabel,
        records: selectedClass.students.map((student) => ({ studentId: student.id, status: attendance[student.id] })),
      });
      setExistingSessionId(response.data.sessionId ?? existingSessionId);
      notify(
        wasEditing ? 'Perubahan absensi disimpan' : 'Absensi tersimpan',
        `Absensi ${selectedClass.className} tanggal ${dateLabel(attendanceDate, { day: 'numeric', month: 'long', year: 'numeric' })} berhasil ${wasEditing ? 'diperbarui' : 'disimpan'}.`,
      );
      setReportDate(attendanceDate);
      setReportRefreshKey((k) => k + 1);
    } catch (error: any) {
      notify('Gagal menyimpan absensi', error.response?.data?.error || 'Periksa koneksi lalu coba lagi.', 'error');
    } finally { setSaving(false); }
  }

  function markAllPresent() {
    if (selectedClass) setAttendance(Object.fromEntries(selectedClass.students.map((student) => [student.id, 'present'])));
  }

  function exportReport() {
    const periodLabel = period === 'daily' ? 'Harian' : period === 'weekly' ? 'Mingguan' : 'Bulanan';
    const reportClass = reportClassId === 'all' ? null : classes.find((item) => String(item.id) === reportClassId);
    const classLabel = reportClass?.className || 'Semua kelas';
    const range = chartRows.length ? `${dateLabel(chartRows[0].date, { day: 'numeric', month: 'long', year: 'numeric' })} - ${dateLabel(chartRows[chartRows.length - 1].date, { day: 'numeric', month: 'long', year: 'numeric' })}` : 'Tidak ada rentang';
    const summaryRows: import('../../lib/xlsxExport').WorkbookCell[][] = [
      [{ value: 'REKAP ABSENSI SISWA', style: 'title' }],
      [{ value: 'Periode', style: 'label' }, periodLabel],
      [{ value: 'Kelas', style: 'label' }, classLabel],
      [{ value: 'Tanggal acuan', style: 'label' }, dateLabel(reportDate, { day: 'numeric', month: 'long', year: 'numeric' })],
      [{ value: 'Rentang rekap', style: 'label' }, range],
      [{ value: 'Jumlah catatan', style: 'label' }, summary.total],
      [],
      ['Status', 'Jumlah catatan', 'Persentase'].map((value) => ({ value, style: 'header' as const })),
      ...statuses.map((status) => [status.label, summary.counts[status.key], summary.total ? `${Math.round((summary.counts[status.key] / summary.total) * 100)}%` : '0%']),
      [],
      [{ value: `Siswa dengan 4 kali atau lebih Alpa/Bolos: ${flaggedStudents.length} orang`, style: 'subheader' }],
      ...(flaggedStudents.length ? [
        ['NIS', 'Nama siswa', 'Kelas', 'Jumlah Alpa/Bolos'].map((value) => ({ value, style: 'header' as const })),
        ...flaggedStudents.map((student): import('../../lib/xlsxExport').WorkbookCell[] => [
          { value: student.studentNumber || '', style: 'dataLeft' },
          { value: student.fullName, style: 'dataLeft' },
          student.className,
          `${student.counts.absent} kali`,
        ]),
      ] : []),
    ];
    const studentHeader = ['NIS', 'Nama siswa', 'Kelas', 'Hadir', 'Izin', 'Sakit', 'Alpa/Bolos', 'Total catatan', 'Persentase hadir'].map((value) => ({ value, style: 'header' as const }));
    const studentRows: import('../../lib/xlsxExport').WorkbookCell[][] = [
      studentHeader,
      ...studentSummaries.map((student): import('../../lib/xlsxExport').WorkbookCell[] => [
        { value: student.studentNumber || '', style: 'dataLeft' },
        { value: student.fullName, style: 'dataLeft' },
        student.className,
        student.counts.present,
        student.counts.permission,
        student.counts.sick,
        student.counts.absent,
        student.total,
        student.total ? `${Math.round((student.counts.present / student.total) * 100)}%` : '—',
      ]),
    ];
    const historyHeader = ['Tanggal', 'Kelas', 'Sesi', 'NIS', 'Nama siswa', 'Status'].map((value) => ({ value, style: 'header' as const }));
    const historyRows: import('../../lib/xlsxExport').WorkbookCell[][] = [
      historyHeader,
      ...reportSessions.flatMap((session) => session.records.map((record): import('../../lib/xlsxExport').WorkbookCell[] => [
        dateLabel(dateKey(session.attendanceDate), { day: 'numeric', month: 'long', year: 'numeric' }),
        session.schoolClass.className,
        session.sessionLabel,
        record.student.studentNumber || '',
        { value: record.student.fullName, style: 'dataLeft' },
        statusLabels[record.status],
      ])),
    ];
    downloadXlsx([
      { name: 'Ringkasan', rows: summaryRows, defaultStyle: 'data', mergeRows: [0, 13] },
      { name: 'Per Siswa', rows: studentRows, defaultStyle: 'data', freezeRows: 1 },
      { name: 'Riwayat', rows: historyRows, defaultStyle: 'data', freezeRows: 1 },
    ], `rekap-absensi-${period}-${reportClassId === 'all' ? 'semua-kelas' : classLabel.toLocaleLowerCase().replace(/[^a-z0-9]+/g, '-')}-${reportDate}.xlsx`);
    notify('Excel berhasil diunduh', `Rekap ${periodLabel.toLocaleLowerCase()} untuk ${classLabel} dan rincian siswa sudah diekspor.`);
  }

  return <div className="mx-auto max-w-7xl space-y-7">
    <Toast toast={toast} onClose={() => setToast(null)} />
    <section ref={editorRef} className="flex flex-col justify-between gap-4 border border-[#cbd5e1] bg-white p-5 shadow-sm sm:flex-row sm:items-center"><div><h2 className="font-display text-lg font-bold text-[#1e3a8a]">Pencatatan & perbaikan kehadiran</h2><p className="mt-1 text-sm text-[#64748b]">Pilih kelas dan tanggal untuk mengisi absen baru atau memperbaiki absen yang sudah pernah diinput.</p></div><span className="inline-flex items-center gap-2 bg-[#dbeafe] px-3 py-2 text-xs font-bold text-[#1d4ed8]"><span className="material-symbols-outlined text-base">verified_user</span>Kelas sesuai penugasan</span></section>

    {loadingClasses ? <div className="border border-[#cbd5e1] bg-white p-10 text-center text-sm text-[#64748b]">Memuat kelas...</div> : classes.length === 0 ? <section className="border border-[#eadfbd] bg-[#fff9e9] p-6"><div className="flex gap-3"><span className="material-symbols-outlined text-[#a66b05]">info</span><div><h2 className="font-display font-bold text-[#614b1d]">Belum ada kelas untuk absensi</h2><p className="mt-1 text-sm leading-6 text-[#786744]">Minta Operator menambahkan siswa dan menugaskan kelas kepada akun Anda di menu Kelas & Siswa. Data kelas lain tidak dapat diakses.</p></div></div></section> : <>
      <section className="overflow-hidden border border-[#cbd5e1] bg-white shadow-sm"><div className="grid gap-4 border-b border-[#e2e8f0] p-5 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_auto] lg:items-end"><label className="text-sm font-semibold text-[#334155]">Kelas<select value={selectedClassId} onChange={(event) => setSelectedClassId(event.target.value)} className="mt-1.5 w-full border border-[#cbd5e1] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#2563eb]">{classes.map((item) => <option key={item.id} value={item.id}>{item.className} · {item.academicYear}{item.teachingAssignments.length && item.teachingAssignments.some((assignment) => assignment.subjectName) ? ` · ${item.teachingAssignments.map((assignment) => assignment.subjectName).filter(Boolean).join(', ')}` : ''}</option>)}</select></label><label className="text-sm font-semibold text-[#334155]">Tanggal<input type="date" value={attendanceDate} onChange={(event) => setAttendanceDate(event.target.value)} className="mt-1.5 w-full border border-[#cbd5e1] px-3 py-2.5 text-sm outline-none focus:border-[#2563eb]" /></label><label className="text-sm font-semibold text-[#334155]">Sesi<input value={sessionLabel} maxLength={100} onChange={(event) => setSessionLabel(event.target.value)} className="mt-1.5 w-full border border-[#cbd5e1] px-3 py-2.5 text-sm outline-none focus:border-[#2563eb]" /></label><button onClick={markAllPresent} className="border border-blue-200 px-3 py-2.5 text-xs font-bold text-[#2563eb] hover:bg-blue-50">Tandai semua hadir</button></div>
        {existingSessionId !== null && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-blue-200 bg-[#eff6ff] px-5 py-3 text-xs text-[#1e3a8a]">
            <span className="flex items-center gap-2 font-semibold">
              <span className="material-symbols-outlined text-base text-[#2563eb]">edit_note</span>
              Mode Perbaikan Absensi — Data untuk tanggal {dateLabel(attendanceDate, { day: 'numeric', month: 'long', year: 'numeric' })} ({sessionLabel}) sudah pernah disimpan. Anda dapat mengubah status yang salah lalu klik &quot;Simpan Perubahan Absensi&quot;.
            </span>
          </div>
        )}
        <div className="flex flex-col justify-between gap-2 border-b border-[#e2e8f0] px-5 py-3 sm:flex-row sm:items-center"><div><h3 className="font-display font-bold text-[#1e3a8a]">Daftar siswa</h3><p className="mt-1 text-xs text-[#64748b]">{selectedClass?.students.length || 0} siswa · pilih satu status per siswa</p></div><div className="flex flex-wrap gap-2">{statuses.map((status) => <span key={status.key} className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#64748b]"><span className="h-2.5 w-2.5" style={{ backgroundColor: status.color }} />{status.label}</span>)}</div></div>
        {loadingAttendance ? <div className="p-10 text-center text-sm text-[#64748b]">Memuat absensi...</div> : !selectedClass?.students.length ? <div className="p-10 text-center text-sm text-[#64748b]">Belum ada siswa aktif di kelas ini.</div> : <><div className="divide-y divide-[#e2e8f0]">{selectedClass.students.map((student, index) => <div key={student.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center"><div className="flex min-w-0 flex-1 items-center gap-3"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#eff6ff] text-xs font-bold text-[#2563eb]">{index + 1}</span><span className="min-w-0"><strong className="block truncate text-sm text-[#334155]">{student.fullName}</strong><span className="text-xs text-[#64748b]">{student.studentNumber || 'Tanpa NIS'}</span></span></div><div className="grid grid-cols-4 gap-1.5 sm:w-[330px]">{statuses.map((status) => <button key={status.key} type="button" aria-pressed={attendance[student.id] === status.key} onClick={() => setAttendance((current) => ({ ...current, [student.id]: status.key }))} className={`border px-2 py-2 text-xs font-bold transition ${attendance[student.id] === status.key ? 'ring-2 ring-offset-1' : 'border-transparent opacity-75 hover:opacity-100'}`} style={{ color: status.color, backgroundColor: status.soft, borderColor: attendance[student.id] === status.key ? status.color : 'transparent' }}>{status.short}<span className="ml-1 hidden sm:inline">{status.label}</span></button>)}</div></div>)}</div><div className="flex flex-col justify-between gap-3 border-t border-[#e2e8f0] bg-[#f8fafc] p-4 sm:flex-row sm:items-center"><p className="text-xs text-[#64748b]">{Object.values(attendance).filter(Boolean).length} dari {selectedClass.students.length} status terisi</p><button disabled={saving || loadingAttendance} onClick={requestAttendanceConfirmation} className="inline-flex items-center justify-center gap-2 bg-[#2563eb] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#1d4ed8] disabled:opacity-50"><span className="material-symbols-outlined text-lg">save</span>{existingSessionId !== null ? 'Simpan Perubahan Absensi' : 'Simpan absensi'}</button></div></>}
      </section>
    </>}

    <section className="overflow-hidden border border-[#cbd5e1] bg-white shadow-sm"><header className="flex flex-col justify-between gap-4 border-b border-[#e2e8f0] p-5 lg:flex-row lg:items-center"><div><h2 className="font-display text-lg font-bold text-[#1e3a8a]">Rekap kehadiran</h2><p className="mt-1 text-sm text-[#64748b]">Persentase status kehadiran untuk kelas yang ditugaskan kepada Anda.</p></div><div className="flex flex-wrap gap-2"><select aria-label="Pilih kelas untuk rekap" value={reportClassId} onChange={(event) => setReportClassId(event.target.value)} className="border border-[#cbd5e1] bg-white px-2 py-2 text-xs text-[#334155]"><option value="all">Semua kelas yang diampu</option>{classes.map((schoolClass) => <option key={schoolClass.id} value={schoolClass.id}>{schoolClass.className}</option>)}</select>{(['daily', 'weekly', 'monthly'] as Period[]).map((item) => <button key={item} onClick={() => setPeriod(item)} className={`px-3 py-2 text-xs font-bold ${period === item ? 'bg-[#2563eb] text-white' : 'bg-[#f1f5f9] text-[#475569] hover:bg-[#dbeafe]'}`}>{item === 'daily' ? 'Harian' : item === 'weekly' ? 'Mingguan' : 'Bulanan'}</button>)}<input aria-label="Tanggal acuan rekap" type="date" value={reportDate} onChange={(event) => setReportDate(event.target.value)} className="border border-[#cbd5e1] px-2 py-2 text-xs text-[#334155]" /><button onClick={exportReport} disabled={loadingReport} className="inline-flex items-center justify-center gap-1.5 bg-[#2563eb] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#1d4ed8] disabled:opacity-50"><span className="material-symbols-outlined text-base">download</span>Unduh Excel</button></div></header>
      {reportError ? <p role="alert" className="p-6 text-sm text-rose-700">{reportError}</p> : <div className="space-y-5 p-5">{loadingReport && <p className="text-xs text-[#64748b]">Memuat rekap...</p>}<div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{statuses.map((status) => { const count = summary.counts[status.key]; const percentage = summary.total ? Math.round((count / summary.total) * 100) : 0; return <div key={status.key} className="border border-[#e2e8f0] p-4"><div className="flex items-center justify-between gap-2"><span className="text-xs font-semibold text-[#64748b]">{status.label}</span><span className="h-2.5 w-2.5" style={{ backgroundColor: status.color }} /></div><div className="mt-2 flex items-baseline gap-2"><strong className="font-display text-2xl font-bold text-[#1e3a8a]">{percentage}%</strong><span className="text-xs text-[#64748b]">{count} siswa</span></div><div className="mt-3 h-1.5 bg-[#f1f5f9]"><div className="h-full" style={{ width: `${percentage}%`, backgroundColor: status.color }} /></div></div>; })}</div>
        <div className="border border-[#e2e8f0] p-4"><div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-center"><div><h3 className="text-sm font-bold text-[#334155]">Grafik persentase kehadiran</h3><p className="mt-1 text-xs text-[#64748b]">Setiap batang menunjukkan proporsi status pada tanggal tersebut.</p></div><span className="text-xs font-semibold text-[#64748b]">Total tercatat: {summary.total}</span></div><div className="mt-5 overflow-x-auto"><div className="flex h-56 min-w-max items-end gap-3 px-2 pb-1">{chartRows.map((row) => <div key={row.date} className="flex h-full w-9 shrink-0 flex-col items-center justify-end gap-2"><div className="flex h-40 w-7 flex-col-reverse overflow-hidden rounded-t-sm bg-[#f1f5f9]">{row.total > 0 && statuses.map((status) => row.counts[status.key] > 0 ? <div key={status.key} title={`${status.label}: ${Math.round((row.counts[status.key] / row.total) * 100)}%`} style={{ height: `${(row.counts[status.key] / row.total) * 100}%`, backgroundColor: status.color }} /> : null)}</div><span className="text-[10px] text-[#64748b]">{dateLabel(row.date)}</span></div>)}</div></div><div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 border-t border-[#e2e8f0] pt-3">{statuses.map((status) => <span key={status.key} className="inline-flex items-center gap-1.5 text-xs text-[#64748b]"><span className="h-2.5 w-2.5" style={{ backgroundColor: status.color }} />{status.label}</span>)}</div>{summary.total === 0 && <p className="mt-3 text-center text-xs text-[#64748b]">Belum ada data pada periode ini.</p>}</div>

        {/* Daftar Sesi Tersimpan agar mudah memperbaiki absen salah input */}
        <div className="border border-[#e2e8f0] p-4">
          <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-center">
            <div>
              <h3 className="text-sm font-bold text-[#1e3a8a]">Daftar sesi absensi tersimpan (perbaiki jika salah input)</h3>
              <p className="mt-1 text-xs text-[#64748b]">Klik &quot;Perbaiki Absen&quot; pada tanggal yang keliru untuk langsung membuka dan mengubah data siswa.</p>
            </div>
            <span className="text-xs font-semibold text-[#64748b]">{reportSessions.length} sesi</span>
          </div>
          {reportSessions.length === 0 ? (
            <p className="mt-3 text-xs text-[#64748b]">Belum ada sesi absensi pada periode ini.</p>
          ) : (
            <div className="mt-3 max-h-64 divide-y divide-[#e2e8f0] overflow-y-auto border border-[#e2e8f0]">
              {[...reportSessions]
                .sort((a, b) => dateKey(b.attendanceDate).localeCompare(dateKey(a.attendanceDate)))
                .map((session) => {
                  const counts = { present: 0, permission: 0, sick: 0, absent: 0 };
                  for (const r of session.records) counts[r.status] += 1;
                  const sDate = dateKey(session.attendanceDate);
                  return (
                    <div key={session.id} className="flex flex-col justify-between gap-2 px-4 py-3 hover:bg-[#f8fafc] sm:flex-row sm:items-center">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <strong className="text-sm text-[#1e3a8a]">
                            {dateLabel(sDate, { day: 'numeric', month: 'long', year: 'numeric' })}
                          </strong>
                          <span className="bg-[#eff6ff] px-2 py-0.5 text-[11px] font-bold text-[#1d4ed8]">
                            {session.schoolClass.className} · {session.sessionLabel}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#64748b]">
                          Hadir: {counts.present} · Izin: {counts.permission} · Sakit: {counts.sick} · Alpa: {counts.absent}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => openSessionForEdit(session.classId || session.schoolClass.id || Number(selectedClassId), sDate, session.sessionLabel)}
                        className="inline-flex shrink-0 items-center gap-1 border border-blue-200 bg-[#eff6ff] px-3 py-1.5 text-xs font-bold text-[#1d4ed8] transition hover:bg-[#dbeafe]"
                      >
                        <span className="material-symbols-outlined text-sm">edit</span>
                        Perbaiki Absen
                      </button>
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      </div>}
    </section>

    <section className="overflow-hidden border border-[#cbd5e1] bg-white shadow-sm"><header className="flex flex-col justify-between gap-3 border-b border-[#e2e8f0] p-5 sm:flex-row sm:items-center"><div><h2 className="font-display text-lg font-bold text-[#1e3a8a]">Rekap per siswa</h2><p className="mt-1 text-sm text-[#64748b]">Lihat total status kehadiran siswa pada periode terpilih.</p></div><label className="relative block sm:w-72"><span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-lg text-[#64748b]">search</span><input value={studentSearch} onChange={(event) => setStudentSearch(event.target.value)} placeholder="Cari nama, NIS, atau kelas..." className="w-full border border-[#cbd5e1] py-2.5 pl-10 pr-3 text-sm outline-none focus:border-[#2563eb]" /></label></header>
      <div className="space-y-5 p-5">{flaggedStudents.length > 0 ? <div className="border border-rose-200 bg-rose-50 p-4"><div className="flex items-start gap-3"><span className="material-symbols-outlined text-rose-700">notification_important</span><div className="min-w-0 flex-1"><h3 className="font-bold text-rose-900">Perlu perhatian: 4 kali atau lebih Alpa/Bolos</h3><p className="mt-1 text-xs text-rose-800">Daftar ini dihitung dari periode rekap yang sedang dipilih ({period === 'daily' ? 'harian' : period === 'weekly' ? 'mingguan' : 'bulanan'}).</p><div className="mt-3 flex flex-wrap gap-2">{flaggedStudents.map((student) => <button key={student.id} onClick={() => setSelectedStudentId(student.id)} className="inline-flex items-center gap-2 border border-rose-200 bg-white px-3 py-2 text-xs font-semibold text-rose-900 hover:bg-rose-100">{student.fullName}<span className="bg-rose-100 px-1.5 py-0.5 font-bold">{student.counts.absent}x</span></button>)}</div></div></div></div> : <div className="flex items-center gap-2 border border-blue-200 bg-blue-50 px-4 py-3 text-xs text-blue-800"><span className="material-symbols-outlined text-lg">check_circle</span>Tidak ada siswa dengan 4 kali atau lebih Alpa/Bolos pada periode ini.</div>}
        {visibleStudents.length === 0 ? <div className="py-8 text-center text-sm text-[#64748b]">{studentSearch ? 'Tidak ada siswa yang cocok dengan pencarian.' : 'Belum ada daftar siswa untuk rekap ini.'}</div> : <div className="overflow-x-auto"><table className="w-full min-w-[820px] text-left text-sm"><thead className="bg-[#f8fafc] text-xs uppercase tracking-wide text-[#64748b]"><tr><th className="px-4 py-3">Nama siswa</th><th className="px-4 py-3">Kelas</th><th className="px-4 py-3">Hadir</th><th className="px-4 py-3">Izin</th><th className="px-4 py-3">Sakit</th><th className="px-4 py-3">Alpa/Bolos</th><th className="px-4 py-3">% hadir</th><th className="px-4 py-3 text-right">Rincian</th></tr></thead><tbody className="divide-y divide-[#e2e8f0]">{visibleStudents.map((student) => <tr key={student.id} className="hover:bg-[#f8fafc]"><td className="px-4 py-3"><strong className="block text-[#1e3a8a]">{student.fullName}</strong><span className="text-xs text-[#64748b]">{student.studentNumber || 'Tanpa NIS'}</span></td><td className="px-4 py-3 text-[#475569]">{student.className}</td><td className="px-4 py-3 font-semibold text-[#2563eb]">{student.counts.present}</td><td className="px-4 py-3 text-[#9b6500]">{student.counts.permission}</td><td className="px-4 py-3 text-[#6d28d9]">{student.counts.sick}</td><td className={`px-4 py-3 font-semibold ${student.counts.absent >= 4 ? 'text-rose-700' : 'text-[#475569]'}`}>{student.counts.absent}</td><td className="px-4 py-3 text-[#475569]">{student.total ? `${Math.round((student.counts.present / student.total) * 100)}%` : '—'}</td><td className="px-4 py-3 text-right"><button onClick={() => setSelectedStudentId(student.id)} className="text-xs font-bold text-[#2563eb] hover:underline">Lihat riwayat</button></td></tr>)}</tbody></table></div>}
      </div>
    </section>

    {unmarkedPopup.length > 0 && selectedClass && <div className="fixed inset-0 z-[195] flex items-center justify-center bg-[#0f172a]/55 p-4 backdrop-blur-[2px]" onMouseDown={(event) => { if (event.target === event.currentTarget) setUnmarkedPopup([]); }}><section role="dialog" aria-modal="true" aria-labelledby="unmarked-title" className="w-full max-w-md bg-white p-6 shadow-2xl"><div className="flex h-12 w-12 items-center justify-center bg-[#ffeded] text-[#a44242]"><span className="material-symbols-outlined text-2xl">person_off</span></div><h2 id="unmarked-title" className="mt-4 font-display text-xl font-bold text-[#1e3a8a]">Siswa belum diabsen</h2><p className="mt-2 text-sm leading-6 text-[#64748b]">Masih ada <strong>{unmarkedPopup.length} siswa</strong> yang belum diberi status pada absensi <strong>{selectedClass.className}</strong> tanggal <strong>{dateLabel(attendanceDate, { day: 'numeric', month: 'long', year: 'numeric' })}</strong>:</p><ul className="mt-4 max-h-64 divide-y divide-[#e2e8f0] overflow-y-auto border border-[#e2e8f0]">{unmarkedPopup.map((student, index) => <li key={student.id} className="flex items-center gap-3 px-4 py-2.5"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#ffeded] text-xs font-bold text-[#a44242]">{index + 1}</span><span className="min-w-0 flex-1"><strong className="block truncate text-sm text-[#334155]">{student.fullName}</strong><span className="text-xs text-[#64748b]">{student.studentNumber || 'Tanpa NIS'}</span></span></li>)}</ul><div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><button type="button" onClick={() => setUnmarkedPopup([])} className="border border-[#cbd5e1] px-4 py-2.5 text-sm font-bold text-[#475569] hover:bg-[#f8fafc]">Kembali isi</button><button type="button" onClick={() => void markUnmarkedAndContinue()} className="inline-flex items-center justify-center gap-2 bg-[#2563eb] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#1d4ed8]"><span className="material-symbols-outlined text-lg">how_to_reg</span>Tandai hadir lalu lanjut</button></div></section></div>}

    {confirmAttendance && selectedClass && <div className="fixed inset-0 z-[190] flex items-center justify-center bg-[#0f172a]/55 p-4 backdrop-blur-[2px]" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) setConfirmAttendance(false); }}><section role="dialog" aria-modal="true" aria-labelledby="confirm-attendance-title" className="w-full max-w-md bg-white p-6 shadow-2xl"><div className="flex h-12 w-12 items-center justify-center bg-[#dbeafe] text-[#2563eb]"><span className="material-symbols-outlined text-2xl">fact_check</span></div><h2 id="confirm-attendance-title" className="mt-4 font-display text-xl font-bold text-[#1e3a8a]">{existingSessionId !== null ? 'Simpan perubahan absensi?' : 'Input absensi?'}</h2><p className="mt-2 text-sm leading-6 text-[#64748b]">Absensi <strong>{selectedClass.className}</strong> untuk tanggal <strong>{dateLabel(attendanceDate, { day: 'numeric', month: 'long', year: 'numeric' })}</strong> akan {existingSessionId !== null ? 'diperbarui' : 'diunggah'} untuk {selectedClass.students.length} siswa.</p><div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><button type="button" disabled={saving} onClick={() => setConfirmAttendance(false)} className="border border-[#cbd5e1] px-4 py-2.5 text-sm font-bold text-[#475569] hover:bg-[#f8fafc] disabled:opacity-50">Batal</button><button type="button" disabled={saving} onClick={() => void saveAttendance()} className="inline-flex items-center justify-center gap-2 bg-[#2563eb] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#1d4ed8] disabled:opacity-60"><span className="material-symbols-outlined text-lg">upload</span>{saving ? 'Menyimpan...' : existingSessionId !== null ? 'Perbarui' : 'Upload'}</button></div></section></div>}

    {selectedStudent && <div className="fixed inset-0 z-[180] flex items-end justify-center bg-[#0f172a]/55 p-0 backdrop-blur-[2px] sm:items-center sm:p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedStudentId(null); }}><section role="dialog" aria-modal="true" aria-labelledby="student-attendance-title" className="max-h-[90vh] w-full max-w-2xl overflow-y-auto bg-white shadow-2xl"><header className="sticky top-0 flex items-center justify-between border-b border-[#e2e8f0] bg-white p-5"><div><p className="text-xs font-bold uppercase tracking-wide text-[#a66b05]">Riwayat kehadiran</p><h2 id="student-attendance-title" className="mt-1 font-display text-xl font-bold text-[#1e3a8a]">{selectedStudent.fullName}</h2><p className="mt-1 text-xs text-[#64748b]">{selectedStudent.className} · {selectedStudent.studentNumber || 'Tanpa NIS'}</p></div><button onClick={() => setSelectedStudentId(null)} aria-label="Tutup rincian siswa" className="text-2xl text-[#64748b]">×</button></header><div className="grid grid-cols-2 gap-3 p-5 sm:grid-cols-4">{statuses.map((status) => <div key={status.key} className="border border-[#e2e8f0] p-3"><span className="text-xs text-[#64748b]">{status.label}</span><strong className="mt-1 block font-display text-xl text-[#1e3a8a]">{selectedStudent.counts[status.key]}</strong></div>)}</div><div className="px-5 pb-5"><h3 className="font-display font-bold text-[#1e3a8a]">Catatan per tanggal</h3>{selectedStudent.history.length ? <div className="mt-3 divide-y divide-[#e2e8f0] border-y border-[#e2e8f0]">{[...selectedStudent.history].sort((a, b) => b.date.localeCompare(a.date)).map((entry, index) => { const status = statuses.find((item) => item.key === entry.status)!; return <div key={`${entry.date}-${entry.sessionLabel}-${index}`} className="flex items-center gap-3 py-3"><span className="flex h-9 w-9 items-center justify-center text-xs font-bold" style={{ color: status.color, backgroundColor: status.soft }}>{status.short}</span><span className="min-w-0 flex-1"><strong className="block text-sm text-[#334155]">{dateLabel(entry.date, { day: 'numeric', month: 'long', year: 'numeric' })}</strong><span className="text-xs text-[#64748b]">{entry.className} · {entry.sessionLabel}</span></span><span className="text-xs font-bold" style={{ color: status.color }}>{status.label}</span><button type="button" onClick={() => openSessionForEdit(entry.classId, entry.date, entry.sessionLabel)} className="border border-blue-200 bg-[#eff6ff] px-2.5 py-1 text-[11px] font-bold text-[#1d4ed8] hover:bg-[#dbeafe]">Perbaiki</button></div>; })}</div> : <p className="mt-3 border border-dashed border-[#cbd5e1] p-6 text-center text-sm text-[#64748b]">Belum ada riwayat absensi pada periode ini.</p>}</div></section></div>}
  </div>;
}
