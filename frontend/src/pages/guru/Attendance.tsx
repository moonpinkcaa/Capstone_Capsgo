import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../../lib/api';
import { Toast } from '../../components/operator/Toast';
import type { ToastMessage } from '../../components/operator/Toast';
import { downloadXlsx } from '../../lib/xlsxExport';

type AttendanceStatus = 'present' | 'permission' | 'sick' | 'absent';
type Student = { id: number; fullName: string; studentNumber?: string | null; classId?: number; className?: string; isActive?: boolean };
type MonthSummary = { month: string; sessions: number; records: number };
type Mode = 'daily' | 'subject';
type WeekDay = 'Senin' | 'Selasa' | 'Rabu' | 'Kamis' | 'Jumat' | 'Sabtu';
type HomeroomClass = { id: number; className: string; academicYear: string; studentCount: number };
type TeachingSchedule = { id: number; title: string; dayOfWeek: WeekDay; scheduleDate?: string | null; startTime: string; endTime: string; room?: string | null; role: 'teacher' | 'substitute'; schoolClass: { id: number; className: string; academicYear: string }; subject?: { id: number; name: string } | null };
type ReportSession = { id: number; classId: number; attendanceType: Mode; scheduleId?: number | null; attendanceDate: string; sessionLabel: string; schoolClass: { id?: number; className: string }; subject?: { id: number; name: string } | null; schedule?: { id: number; title: string; startTime: string; endTime: string } | null; recordedBy?: { id: number; name: string } | null; records: { status: AttendanceStatus; student: Student }[] };
type Period = 'daily' | 'weekly' | 'monthly';
type HistoryEntry = { session: ReportSession; date: string; className: string; label: string; status: AttendanceStatus };
type StudentSummary = Student & { className: string; counts: Record<AttendanceStatus, number>; history: HistoryEntry[]; total: number };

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

const monthNames = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

function monthLabel(month: string) {
  const [year, monthIndex] = month.split('-').map(Number);
  return `${monthNames[monthIndex - 1]} ${year}`;
}

function summarizeStudents(students: Student[], sessions: ReportSession[]): StudentSummary[] {
  const byId = new Map<number, StudentSummary>();
  for (const student of students) {
    byId.set(student.id, { ...student, className: student.className || '—', counts: { present: 0, permission: 0, sick: 0, absent: 0 }, history: [], total: 0 });
  }
  for (const session of sessions) {
    for (const record of session.records) {
      const student = byId.get(record.student.id);
      if (!student) continue;
      student.counts[record.status] += 1;
      student.total += 1;
      student.history.push({
        session,
        date: dateKey(session.attendanceDate),
        className: session.schoolClass.className,
        label: sessionDisplayLabel(session),
        status: record.status,
      });
    }
  }
  return [...byId.values()].sort((a, b) => a.fullName.localeCompare(b.fullName, 'id'));
}

function countStatuses(sessions: ReportSession[]) {
  const counts: Record<AttendanceStatus, number> = { present: 0, permission: 0, sick: 0, absent: 0 };
  for (const session of sessions) for (const record of session.records) counts[record.status] += 1;
  return { counts, total: counts.present + counts.permission + counts.sick + counts.absent };
}

function percent(part: number, total: number) {
  return total ? `${Math.round((part / total) * 100)}%` : '—';
}

function shiftMonth(month: string, delta: number) {
  const [year, monthIndex] = month.split('-').map(Number);
  const date = new Date(Date.UTC(year, monthIndex - 1 + delta, 1));
  return date.toISOString().slice(0, 7);
}

const JS_DAY_TO_WEEKDAY: (WeekDay | null)[] = [null, 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

function weekdayOf(date: string) {
  return JS_DAY_TO_WEEKDAY[new Date(`${date}T00:00:00.000Z`).getUTCDay()];
}

/** Tanggal terakhir (<= hari ini) yang jatuh pada hari jadwal. */
function latestDateForSchedule(schedule: TeachingSchedule) {
  if (schedule.scheduleDate) return schedule.scheduleDate.slice(0, 10);
  const cursor = new Date(`${todayString()}T00:00:00.000Z`);
  for (let i = 0; i < 7; i += 1) {
    if (JS_DAY_TO_WEEKDAY[cursor.getUTCDay()] === schedule.dayOfWeek) break;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return cursor.toISOString().slice(0, 10);
}

function subjectName(schedule?: { title: string; subject?: { name: string } | null } | null) {
  return schedule?.subject?.name || schedule?.title || 'Mata pelajaran';
}

function scheduleLabel(schedule: TeachingSchedule) {
  return `${subjectName(schedule)} · ${schedule.schoolClass.className} · ${schedule.dayOfWeek} ${schedule.startTime}–${schedule.endTime}${schedule.role === 'substitute' ? ' (pengganti)' : ''}`;
}

function sessionDisplayLabel(session: ReportSession) {
  if (session.attendanceType !== 'subject') return session.sessionLabel;
  const name = session.subject?.name || session.schedule?.title || session.sessionLabel.replace(/ #\d+$/, '');
  return session.schedule ? `${name} (${session.schedule.startTime}–${session.schedule.endTime})` : name;
}

function dateLabel(date: string, options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }) {
  return new Intl.DateTimeFormat('id-ID', options).format(new Date(`${date}T00:00:00.000Z`));
}

export default function GuruAttendance() {
  const [searchParams] = useSearchParams();
  const editorRef = useRef<HTMLElement>(null);
  const [mode, setMode] = useState<Mode>('daily');
  const [homeroomClasses, setHomeroomClasses] = useState<HomeroomClass[]>([]);
  const [schedules, setSchedules] = useState<TeachingSchedule[]>([]);
  const [selectedClassId, setSelectedClassId] = useState('');
  const [selectedScheduleId, setSelectedScheduleId] = useState('');
  const [roster, setRoster] = useState<Student[]>([]);
  const [dayMismatch, setDayMismatch] = useState<string | null>(null);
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
  const [reportScheduleId, setReportScheduleId] = useState('all');
  const [reportRefreshKey, setReportRefreshKey] = useState(0);
  const [reportSessions, setReportSessions] = useState<ReportSession[]>([]);
  const [reportStudents, setReportStudents] = useState<Student[]>([]);
  const [studentSearch, setStudentSearch] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState<number | null>(null);
  const [loadingReport, setLoadingReport] = useState(false);
  const [reportError, setReportError] = useState('');
  const [availableMonths, setAvailableMonths] = useState<MonthSummary[]>([]);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [exportingAll, setExportingAll] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const notify = (title: string, message: string, type: ToastMessage['type'] = 'success') => setToast({ id: Date.now(), title, message, type });

  // Ruang lingkup absensi: kelas perwalian (harian) & jadwal mengajar (mapel) milik guru ini.
  useEffect(() => {
    api.get('/guru/attendance/scope').then((response) => {
      const homeroom: HomeroomClass[] = response.data.homeroomClasses;
      const teaching: TeachingSchedule[] = response.data.schedules;
      setHomeroomClasses(homeroom);
      setSchedules(teaching);
      const requestedSchedule = teaching.find((item) => item.id === Number(searchParams.get('scheduleId')));
      const requestedClassId = Number(searchParams.get('classId'));
      const requestedHomeroom = homeroom.find((item) => item.id === requestedClassId);
      const scheduleOfClass = teaching.find((item) => item.schoolClass.id === requestedClassId);
      const initialSchedule = requestedSchedule || scheduleOfClass || teaching[0];
      if (homeroom.length) setSelectedClassId(String((requestedHomeroom || homeroom[0]).id));
      if (initialSchedule) {
        setSelectedScheduleId(String(initialSchedule.id));
      }
      const initialMode: Mode = requestedSchedule || (!requestedHomeroom && scheduleOfClass) || !homeroom.length ? 'subject' : 'daily';
      setMode(teaching.length ? initialMode : 'daily');
      if (initialMode === 'subject' && initialSchedule) setAttendanceDate(latestDateForSchedule(initialSchedule));
    }).catch((error: any) => notify('Data absensi gagal dimuat', error.response?.data?.error || 'Muat ulang halaman atau hubungi Operator.', 'error')).finally(() => setLoadingClasses(false));
  }, [searchParams]);

  const selectedClass = homeroomClasses.find((item) => String(item.id) === selectedClassId);
  const selectedSchedule = schedules.find((item) => String(item.id) === selectedScheduleId);
  const targetName = mode === 'daily' ? selectedClass?.className || '' : selectedSchedule ? `${subjectName(selectedSchedule)} · ${selectedSchedule.schoolClass.className}` : '';
  const hasTarget = mode === 'daily' ? Boolean(selectedClass) : Boolean(selectedSchedule);

  useEffect(() => {
    if (!attendanceDate || (mode === 'daily' ? !selectedClassId : !selectedScheduleId)) {
      setRoster([]);
      return;
    }
    let cancelled = false;
    setLoadingAttendance(true);
    const request = mode === 'daily'
      ? api.get('/guru/attendance/class', { params: { classId: selectedClassId, date: attendanceDate, sessionLabel } })
      : api.get('/guru/attendance/subject', { params: { scheduleId: selectedScheduleId, date: attendanceDate } });
    request.then((response) => {
      if (cancelled) return;
      const students: (Student & { attendance?: { status: AttendanceStatus } | null })[] = response.data.students;
      setRoster(students);
      setDayMismatch(response.data.dayMismatch ?? null);
      setExistingSessionId(response.data.sessionId ?? null);
      setAttendance(Object.fromEntries(students.map((student) => [student.id, student.attendance?.status || ''])));
    }).catch((error: any) => {
      if (cancelled) return;
      setRoster([]);
      notify('Absensi gagal dimuat', error.response?.data?.error || 'Silakan coba lagi.', 'error');
    }).finally(() => { if (!cancelled) setLoadingAttendance(false); });
    return () => { cancelled = true; };
  }, [mode, selectedClassId, selectedScheduleId, attendanceDate, sessionLabel]);

  function switchMode(next: Mode) {
    if (next === mode) return;
    setMode(next);
    setSelectedStudentId(null);
    setExistingSessionId(null);
    if (next === 'subject' && selectedSchedule && weekdayOf(attendanceDate) !== selectedSchedule.dayOfWeek) setAttendanceDate(latestDateForSchedule(selectedSchedule));
  }

  function selectSchedule(id: string) {
    setSelectedScheduleId(id);
    const schedule = schedules.find((item) => String(item.id) === id);
    if (schedule && (schedule.scheduleDate ? schedule.scheduleDate.slice(0, 10) !== attendanceDate : weekdayOf(attendanceDate) !== schedule.dayOfWeek)) {
      setAttendanceDate(latestDateForSchedule(schedule));
    }
  }

  useEffect(() => {
    let cancelled = false;
    setLoadingReport(true);
    setReportError('');
    const filter = mode === 'daily' ? { type: mode, classId: reportClassId } : { type: mode, scheduleId: reportScheduleId };
    const params = period === 'monthly' ? { period, month: reportDate.slice(0, 7), ...filter } : { period, date: reportDate, ...filter };
    api.get('/guru/attendance/report', { params }).then((response) => {
      if (!cancelled) {
        setReportSessions(response.data.sessions);
        setReportStudents(response.data.students);
      }
    }).catch((error: any) => {
      if (!cancelled) setReportError(error.response?.data?.error || 'Rekap gagal dimuat.');
    }).finally(() => { if (!cancelled) setLoadingReport(false); });
    return () => { cancelled = true; };
  }, [mode, period, reportDate, reportClassId, reportScheduleId, reportRefreshKey]);

  useEffect(() => {
    let cancelled = false;
    api.get('/guru/attendance/months', { params: mode === 'daily' ? { type: mode, classId: reportClassId } : { type: mode, scheduleId: reportScheduleId } })
      .then((response) => { if (!cancelled) setAvailableMonths(response.data); })
      .catch(() => { if (!cancelled) setAvailableMonths([]); });
    return () => { cancelled = true; };
  }, [mode, reportClassId, reportScheduleId, reportRefreshKey]);

  const reportMonth = reportDate.slice(0, 7);
  const currentMonth = todayString().slice(0, 7);
  const yearOptions = useMemo(() => {
    const years = new Set<number>([Number(currentMonth.slice(0, 4)), Number(currentMonth.slice(0, 4)) - 1, Number(reportMonth.slice(0, 4))]);
    for (const item of availableMonths) years.add(Number(item.month.slice(0, 4)));
    return [...years].sort((a, b) => b - a);
  }, [availableMonths, currentMonth, reportMonth]);

  function selectReportMonth(month: string) {
    if (month > currentMonth) return;
    setPeriod('monthly');
    setReportDate(`${month}-01`);
  }

  const summary = useMemo(() => {
    const counts: Record<AttendanceStatus, number> = { present: 0, permission: 0, sick: 0, absent: 0 };
    for (const session of reportSessions) for (const record of session.records) counts[record.status] += 1;
    const total = Object.values(counts).reduce((sum, count) => sum + count, 0);
    return { counts, total };
  }, [reportSessions]);

  const studentSummaries = useMemo(() => summarizeStudents(reportStudents, reportSessions), [reportStudents, reportSessions]);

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

  function openSessionForEdit(session: ReportSession) {
    const date = dateKey(session.attendanceDate);
    if (session.attendanceType === 'subject') {
      if (!session.scheduleId || !schedules.some((item) => item.id === session.scheduleId)) {
        notify('Tidak dapat diperbaiki', 'Jadwal untuk pertemuan ini sudah dihapus Operator, sehingga datanya hanya dapat dilihat.', 'error');
        return;
      }
      setMode('subject');
      setSelectedScheduleId(String(session.scheduleId));
    } else {
      setMode('daily');
      setSelectedClassId(String(session.classId || session.schoolClass.id));
      setSessionLabel(session.sessionLabel || 'Harian');
    }
    setAttendanceDate(date);
    setSelectedStudentId(null);
    editorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    notify('Mode perbaikan dibuka', `Silakan ubah status siswa untuk tanggal ${dateLabel(date, { day: 'numeric', month: 'long', year: 'numeric' })} lalu simpan perubahan.`, 'info');
  }

  function requestAttendanceConfirmation() {
    if (!hasTarget || !attendanceDate) return;
    if (dayMismatch) {
      notify('Tanggal tidak sesuai jadwal', dayMismatch, 'error');
      return;
    }
    const unmarked = roster.filter((student) => !attendance[student.id]);
    if (unmarked.length) {
      setUnmarkedPopup(unmarked);
      return;
    }
    setConfirmAttendance(true);
  }

  function markUnmarkedAndContinue() {
    setAttendance((current) => {
      const next = { ...current };
      for (const student of roster) if (!next[student.id]) next[student.id] = 'present';
      return next;
    });
    setUnmarkedPopup([]);
    setConfirmAttendance(true);
  }

  async function saveAttendance() {
    if (!hasTarget || !attendanceDate) return;
    const unmarked = roster.filter((student) => !attendance[student.id]);
    if (unmarked.length) {
      notify('Absensi belum lengkap', `Masih ada ${unmarked.length} siswa yang belum diberi status.`, 'error');
      return;
    }
    setConfirmAttendance(false);
    setSaving(true);
    try {
      const wasEditing = existingSessionId !== null;
      const records = roster.map((student) => ({ studentId: student.id, status: attendance[student.id] }));
      const response = mode === 'daily'
        ? await api.put('/guru/attendance', { classId: Number(selectedClassId), attendanceDate, sessionLabel, records })
        : await api.put('/guru/attendance/subject', { scheduleId: Number(selectedScheduleId), attendanceDate, records });
      setExistingSessionId(response.data.sessionId ?? existingSessionId);
      notify(
        wasEditing ? 'Perubahan absensi disimpan' : 'Absensi tersimpan',
        `Absensi ${mode === 'daily' ? 'harian' : 'mapel'} ${targetName} tanggal ${dateLabel(attendanceDate, { day: 'numeric', month: 'long', year: 'numeric' })} berhasil ${wasEditing ? 'diperbarui' : 'disimpan'}.`,
      );
      setReportDate(attendanceDate);
      setReportRefreshKey((k) => k + 1);
    } catch (error: any) {
      notify('Gagal menyimpan absensi', error.response?.data?.error || 'Periksa koneksi lalu coba lagi.', 'error');
    } finally { setSaving(false); }
  }

  function markAllPresent() {
    setAttendance(Object.fromEntries(roster.map((student) => [student.id, 'present'])));
  }

  function exportReport() {
    const periodLabel = period === 'daily' ? 'Harian' : period === 'weekly' ? 'Mingguan' : 'Bulanan';
    const reportSchedule = schedules.find((item) => String(item.id) === reportScheduleId);
    const classLabel = mode === 'daily'
      ? homeroomClasses.find((item) => String(item.id) === reportClassId)?.className || 'Semua kelas perwalian'
      : reportSchedule ? scheduleLabel(reportSchedule) : 'Semua jadwal mengajar';
    const range = chartRows.length ? `${dateLabel(chartRows[0].date, { day: 'numeric', month: 'long', year: 'numeric' })} - ${dateLabel(chartRows[chartRows.length - 1].date, { day: 'numeric', month: 'long', year: 'numeric' })}` : 'Tidak ada rentang';
    const summaryRows: import('../../lib/xlsxExport').WorkbookCell[][] = [
      [{ value: mode === 'daily' ? 'REKAP ABSENSI HARIAN SISWA (WALI KELAS)' : 'REKAP ABSENSI MATA PELAJARAN', style: 'title' }],
      [{ value: 'Jenis absensi', style: 'label' }, mode === 'daily' ? 'Harian (Wali Kelas)' : 'Mata pelajaran (berdasarkan jadwal)'],
      [{ value: 'Periode', style: 'label' }, periodLabel],
      [{ value: mode === 'daily' ? 'Kelas' : 'Jadwal', style: 'label' }, classLabel],
      period === 'monthly' ? [{ value: 'Bulan', style: 'label' }, monthLabel(reportMonth)] : [{ value: 'Tanggal acuan', style: 'label' }, dateLabel(reportDate, { day: 'numeric', month: 'long', year: 'numeric' })],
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
    const historyHeader = ['Tanggal', 'Kelas', mode === 'daily' ? 'Sesi' : 'Mata pelajaran', 'NIS', 'Nama siswa', 'Status'].map((value) => ({ value, style: 'header' as const }));
    const historyRows: import('../../lib/xlsxExport').WorkbookCell[][] = [
      historyHeader,
      ...reportSessions.flatMap((session) => session.records.map((record): import('../../lib/xlsxExport').WorkbookCell[] => [
        dateLabel(dateKey(session.attendanceDate), { day: 'numeric', month: 'long', year: 'numeric' }),
        session.schoolClass.className,
        sessionDisplayLabel(session),
        record.student.studentNumber || '',
        { value: record.student.fullName, style: 'dataLeft' },
        statusLabels[record.status],
      ])),
    ];
    downloadXlsx([
      { name: 'Ringkasan', rows: summaryRows, defaultStyle: 'data', mergeRows: [0, 14] },
      { name: 'Per Siswa', rows: studentRows, defaultStyle: 'data', freezeRows: 1 },
      { name: 'Riwayat', rows: historyRows, defaultStyle: 'data', freezeRows: 1 },
    ], `rekap-absensi-${mode === 'daily' ? 'harian' : 'mapel'}-${period}-${classLabel.toLocaleLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 60)}-${reportDate}.xlsx`);
    notify('Excel berhasil diunduh', `Rekap ${periodLabel.toLocaleLowerCase()} untuk ${classLabel} dan rincian siswa sudah diekspor.`);
  }

  // Satu file Excel berisi semua bulan yang punya data: sheet ringkasan, total per siswa, lalu satu sheet per bulan.
  async function exportAllMonths() {
    const months = [...availableMonths].map((item) => item.month).sort();
    if (!months.length) {
      notify('Belum ada data', `Belum ada absensi ${mode === 'daily' ? 'harian' : 'mata pelajaran'} yang tersimpan untuk diekspor.`, 'error');
      return;
    }
    setExportingAll(true);
    try {
      const filter = mode === 'daily' ? { type: mode, classId: reportClassId } : { type: mode, scheduleId: reportScheduleId };
      const reports = await Promise.all(months.map(async (month) => {
        const response = await api.get('/guru/attendance/report', { params: { period: 'monthly', month, ...filter } });
        return { month, sessions: response.data.sessions as ReportSession[], students: response.data.students as Student[] };
      }));

      const reportSchedule = schedules.find((item) => String(item.id) === reportScheduleId);
      const classLabel = mode === 'daily'
        ? homeroomClasses.find((item) => String(item.id) === reportClassId)?.className || 'Semua kelas perwalian'
        : reportSchedule ? scheduleLabel(reportSchedule) : 'Semua jadwal mengajar';
      const unitLabel = mode === 'daily' ? 'Jumlah hari' : 'Jumlah pertemuan';
      const header = (labels: string[]) => labels.map((value) => ({ value, style: 'header' as const }));
      const studentHeader = header(['NIS', 'Nama siswa', 'Kelas', 'Hadir', 'Izin', 'Sakit', 'Alpa/Bolos', 'Total catatan', 'Persentase hadir']);
      const studentRow = (student: StudentSummary): import('../../lib/xlsxExport').WorkbookCell[] => [
        { value: student.studentNumber || '', style: 'dataLeft' },
        { value: student.fullName, style: 'dataLeft' },
        student.className,
        student.counts.present,
        student.counts.permission,
        student.counts.sick,
        student.counts.absent,
        student.total,
        percent(student.counts.present, student.total),
      ];

      const allSessions = reports.flatMap((report) => report.sessions);
      const allStudents = [...new Map(reports.flatMap((report) => report.students).map((student) => [student.id, student])).values()];
      const grand = countStatuses(allSessions);
      const overviewRows: import('../../lib/xlsxExport').WorkbookCell[][] = [
        [{ value: mode === 'daily' ? 'REKAP ABSENSI HARIAN SISWA - SEMUA BULAN' : 'REKAP ABSENSI MATA PELAJARAN - SEMUA BULAN', style: 'title' }],
        [{ value: 'Jenis absensi', style: 'label' }, mode === 'daily' ? 'Harian (Wali Kelas)' : 'Mata pelajaran (berdasarkan jadwal)'],
        [{ value: mode === 'daily' ? 'Kelas' : 'Jadwal', style: 'label' }, classLabel],
        [{ value: 'Rentang bulan', style: 'label' }, months.length > 1 ? `${monthLabel(months[0])} - ${monthLabel(months[months.length - 1])}` : monthLabel(months[0])],
        [],
        header(['Bulan', unitLabel, 'Hadir', 'Izin', 'Sakit', 'Alpa/Bolos', 'Total catatan', 'Persentase hadir']),
        ...reports.map((report) => {
          const { counts, total } = countStatuses(report.sessions);
          return [{ value: monthLabel(report.month), style: 'dataLeft' as const }, report.sessions.length, counts.present, counts.permission, counts.sick, counts.absent, total, percent(counts.present, total)];
        }),
        ['TOTAL', allSessions.length, grand.counts.present, grand.counts.permission, grand.counts.sick, grand.counts.absent, grand.total, percent(grand.counts.present, grand.total)].map((value) => ({ value, style: 'subheader' as const })),
      ];

      const monthSheets = reports.map((report) => {
        const summaries = summarizeStudents(report.students, report.sessions);
        const { counts, total } = countStatuses(report.sessions);
        const rows: import('../../lib/xlsxExport').WorkbookCell[][] = [
          [{ value: `${mode === 'daily' ? 'Absensi Harian' : 'Absensi Mapel'} - ${monthLabel(report.month)} - ${classLabel}`, style: 'title' }],
          [{ value: unitLabel, style: 'label' }, report.sessions.length, { value: 'Hadir', style: 'label' }, counts.present, { value: 'Izin', style: 'label' }, counts.permission],
          [{ value: 'Total catatan', style: 'label' }, total, { value: 'Sakit', style: 'label' }, counts.sick, { value: 'Alpa/Bolos', style: 'label' }, counts.absent],
          [],
          [{ value: 'Rekap per siswa', style: 'subheader' }],
          studentHeader,
          ...summaries.map(studentRow),
          [],
          [{ value: 'Riwayat per tanggal', style: 'subheader' }],
          header(['Tanggal', 'Kelas', mode === 'daily' ? 'Sesi' : 'Mata pelajaran', 'NIS', 'Nama siswa', 'Status']),
          ...report.sessions.flatMap((session) => session.records.map((record): import('../../lib/xlsxExport').WorkbookCell[] => [
            dateLabel(dateKey(session.attendanceDate), { day: 'numeric', month: 'long', year: 'numeric' }),
            session.schoolClass.className,
            sessionDisplayLabel(session),
            record.student.studentNumber || '',
            { value: record.student.fullName, style: 'dataLeft' },
            statusLabels[record.status],
          ])),
        ];
        return { name: monthLabel(report.month), rows, defaultStyle: 'data' as const, mergeRows: [0] };
      });

      downloadXlsx([
        { name: 'Ringkasan', rows: overviewRows, defaultStyle: 'data', mergeRows: [0] },
        { name: 'Per Siswa (Semua)', rows: [studentHeader, ...summarizeStudents(allStudents, allSessions).map(studentRow)], defaultStyle: 'data', freezeRows: 1 },
        ...monthSheets,
      ], `rekap-absensi-${mode === 'daily' ? 'harian' : 'mapel'}-semua-bulan-${classLabel.toLocaleLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 60)}.xlsx`);
      notify('Excel berhasil diunduh', `${months.length} bulan (${monthLabel(months[0])} - ${monthLabel(months[months.length - 1])}) dalam satu file, satu sheet per bulan.`);
    } catch (error: any) {
      notify('Gagal mengekspor', error.response?.data?.error || 'Periksa koneksi lalu coba lagi.', 'error');
    } finally {
      setExportingAll(false);
    }
  }

  return <div className="mx-auto max-w-7xl space-y-7">
    <Toast toast={toast} onClose={() => setToast(null)} />
    <section ref={editorRef} className="border border-[#cbd5e1] bg-white p-5 shadow-sm">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div><h2 className="font-display text-lg font-bold text-[#1e3a8a]">Pencatatan & perbaikan kehadiran</h2><p className="mt-1 text-sm text-[#64748b]">{mode === 'daily' ? 'Absensi harian kelas perwalian Anda. Hanya Wali Kelas yang dapat mengisi dan mengubahnya.' : 'Absensi per pertemuan mata pelajaran sesuai jadwal mengajar Anda. Tersimpan terpisah dari absensi harian Wali Kelas.'}</p></div>
        <span className="inline-flex shrink-0 items-center gap-2 bg-[#dbeafe] px-3 py-2 text-xs font-bold text-[#1d4ed8]"><span className="material-symbols-outlined text-base">verified_user</span>{mode === 'daily' ? 'Khusus Wali Kelas' : 'Sesuai jadwal mengajar'}</span>
      </div>
      {(homeroomClasses.length > 0 || schedules.length > 0) && <div role="tablist" aria-label="Jenis absensi" className="mt-4 grid gap-2 sm:grid-cols-2">
        {([['daily', 'Absensi Harian', 'Wali Kelas · per kelas & tanggal', 'today', homeroomClasses.length] , ['subject', 'Absensi Mata Pelajaran', 'Guru pengajar · per jadwal & tanggal', 'menu_book', schedules.length]] as const).map(([key, title, hint, icon, count]) => <button key={key} type="button" role="tab" aria-selected={mode === key} disabled={count === 0} onClick={() => switchMode(key)} className={`flex items-center gap-3 border p-3 text-left transition disabled:cursor-not-allowed disabled:opacity-45 ${mode === key ? 'border-[#2563eb] bg-[#eff6ff]' : 'border-[#cbd5e1] hover:bg-[#f8fafc]'}`}><span className={`flex h-10 w-10 shrink-0 items-center justify-center ${mode === key ? 'bg-[#2563eb] text-white' : 'bg-[#f1f5f9] text-[#475569]'}`}><span className="material-symbols-outlined">{icon}</span></span><span className="min-w-0"><strong className="block text-sm text-[#1e3a8a]">{title}</strong><span className="block text-xs text-[#64748b]">{count === 0 ? (key === 'daily' ? 'Anda bukan Wali Kelas' : 'Belum ada jadwal mengajar') : `${hint} · ${count} ${key === 'daily' ? 'kelas' : 'jadwal'}`}</span></span></button>)}
      </div>}
    </section>

    {loadingClasses ? <div className="border border-[#cbd5e1] bg-white p-10 text-center text-sm text-[#64748b]">Memuat kelas & jadwal...</div> : !homeroomClasses.length && !schedules.length ? <section className="border border-[#eadfbd] bg-[#fff9e9] p-6"><div className="flex gap-3"><span className="material-symbols-outlined text-[#a66b05]">info</span><div><h2 className="font-display font-bold text-[#614b1d]">Belum ada kelas atau jadwal untuk absensi</h2><p className="mt-1 text-sm leading-6 text-[#786744]">Absensi harian memerlukan penugasan sebagai Wali Kelas, sedangkan absensi mata pelajaran memerlukan jadwal mengajar. Hubungi Operator untuk mengatur penugasan di menu Kelas & Siswa serta Jadwal & Rapat.</p></div></div></section> : <>
      <section className="overflow-hidden border border-[#cbd5e1] bg-white shadow-sm"><div className={`grid gap-4 border-b border-[#e2e8f0] p-5 sm:grid-cols-2 lg:items-end ${mode === 'daily' ? 'lg:grid-cols-[1.5fr_1fr_1fr_auto]' : 'lg:grid-cols-[2fr_1fr_auto]'}`}>
        {mode === 'daily'
          ? <label className="text-sm font-semibold text-[#334155]">Kelas perwalian<select value={selectedClassId} onChange={(event) => setSelectedClassId(event.target.value)} className="mt-1.5 w-full border border-[#cbd5e1] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#2563eb]">{homeroomClasses.map((item) => <option key={item.id} value={item.id}>{item.className} · {item.academicYear} · {item.studentCount} siswa</option>)}</select></label>
          : <label className="text-sm font-semibold text-[#334155]">Jadwal mata pelajaran<select value={selectedScheduleId} onChange={(event) => selectSchedule(event.target.value)} className="mt-1.5 w-full border border-[#cbd5e1] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#2563eb]">{schedules.map((item) => <option key={item.id} value={item.id}>{scheduleLabel(item)}</option>)}</select></label>}
        <label className="text-sm font-semibold text-[#334155]">Tanggal{mode === 'subject' && selectedSchedule && <span className="ml-1 font-normal text-[#64748b]">(hari {selectedSchedule.dayOfWeek})</span>}<input type="date" max={todayString()} value={attendanceDate} onChange={(event) => setAttendanceDate(event.target.value)} className="mt-1.5 w-full border border-[#cbd5e1] px-3 py-2.5 text-sm outline-none focus:border-[#2563eb]" /></label>
        {mode === 'daily' && <label className="text-sm font-semibold text-[#334155]">Sesi<input value={sessionLabel} maxLength={100} onChange={(event) => setSessionLabel(event.target.value)} className="mt-1.5 w-full border border-[#cbd5e1] px-3 py-2.5 text-sm outline-none focus:border-[#2563eb]" /></label>}
        <button onClick={markAllPresent} disabled={!roster.length || Boolean(dayMismatch)} className="border border-blue-200 px-3 py-2.5 text-xs font-bold text-[#2563eb] hover:bg-blue-50 disabled:opacity-50">Tandai semua hadir</button></div>
        {mode === 'subject' && selectedSchedule && <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-[#e2e8f0] bg-[#f8fafc] px-5 py-2.5 text-xs text-[#475569]"><span className="inline-flex items-center gap-1"><span className="material-symbols-outlined text-base text-[#2563eb]">menu_book</span><strong>{subjectName(selectedSchedule)}</strong></span><span className="inline-flex items-center gap-1"><span className="material-symbols-outlined text-base text-[#2563eb]">groups</span>{selectedSchedule.schoolClass.className}</span><span className="inline-flex items-center gap-1"><span className="material-symbols-outlined text-base text-[#2563eb]">schedule</span>{selectedSchedule.dayOfWeek}, {selectedSchedule.startTime}–{selectedSchedule.endTime}</span>{selectedSchedule.room && <span className="inline-flex items-center gap-1"><span className="material-symbols-outlined text-base text-[#2563eb]">location_on</span>{selectedSchedule.room}</span>}{selectedSchedule.role === 'substitute' && <span className="bg-[#2563eb] px-2 py-0.5 font-bold text-white">Anda guru pengganti</span>}</div>}
        {dayMismatch && <div role="alert" className="flex flex-col justify-between gap-2 border-b border-amber-200 bg-amber-50 px-5 py-3 text-xs text-amber-900 sm:flex-row sm:items-center"><span className="flex items-center gap-2 font-semibold"><span className="material-symbols-outlined text-base">event_busy</span>{dayMismatch}</span>{selectedSchedule && <button type="button" onClick={() => setAttendanceDate(latestDateForSchedule(selectedSchedule))} className="shrink-0 border border-amber-300 bg-white px-3 py-1.5 font-bold hover:bg-amber-100">Ke pertemuan terakhir</button>}</div>}
        {existingSessionId !== null && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-blue-200 bg-[#eff6ff] px-5 py-3 text-xs text-[#1e3a8a]">
            <span className="flex items-center gap-2 font-semibold">
              <span className="material-symbols-outlined text-base text-[#2563eb]">edit_note</span>
              Mode Perbaikan Absensi — Data {mode === 'daily' ? `harian (${sessionLabel})` : `mapel ${subjectName(selectedSchedule)}`} untuk tanggal {dateLabel(attendanceDate, { day: 'numeric', month: 'long', year: 'numeric' })} sudah pernah disimpan. Ubah status yang salah lalu klik &quot;Simpan Perubahan Absensi&quot;.
            </span>
          </div>
        )}
        <div className="flex flex-col justify-between gap-2 border-b border-[#e2e8f0] px-5 py-3 sm:flex-row sm:items-center"><div><h3 className="font-display font-bold text-[#1e3a8a]">Daftar siswa</h3><p className="mt-1 text-xs text-[#64748b]">{roster.length} siswa · pilih satu status per siswa</p></div><div className="flex flex-wrap gap-2">{statuses.map((status) => <span key={status.key} className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#64748b]"><span className="h-2.5 w-2.5" style={{ backgroundColor: status.color }} />{status.label}</span>)}</div></div>
        {loadingAttendance ? <div className="p-10 text-center text-sm text-[#64748b]">Memuat absensi...</div> : !roster.length ? <div className="p-10 text-center text-sm text-[#64748b]">{hasTarget ? 'Belum ada siswa aktif di kelas ini.' : 'Pilih kelas atau jadwal terlebih dahulu.'}</div> : <><div className={`divide-y divide-[#e2e8f0] ${dayMismatch ? 'pointer-events-none opacity-50' : ''}`}>{roster.map((student, index) => <div key={student.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center"><div className="flex min-w-0 flex-1 items-center gap-3"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#eff6ff] text-xs font-bold text-[#2563eb]">{index + 1}</span><span className="min-w-0"><strong className="block truncate text-sm text-[#334155]">{student.fullName}</strong><span className="text-xs text-[#64748b]">{student.studentNumber || 'Tanpa NIS'}</span></span></div><div className="grid grid-cols-4 gap-1.5 sm:w-[330px]">{statuses.map((status) => <button key={status.key} type="button" aria-pressed={attendance[student.id] === status.key} onClick={() => setAttendance((current) => ({ ...current, [student.id]: status.key }))} className={`border px-2 py-2 text-xs font-bold transition ${attendance[student.id] === status.key ? 'ring-2 ring-offset-1' : 'border-transparent opacity-75 hover:opacity-100'}`} style={{ color: status.color, backgroundColor: status.soft, borderColor: attendance[student.id] === status.key ? status.color : 'transparent' }}>{status.short}<span className="ml-1 hidden sm:inline">{status.label}</span></button>)}</div></div>)}</div><div className="flex flex-col justify-between gap-3 border-t border-[#e2e8f0] bg-[#f8fafc] p-4 sm:flex-row sm:items-center"><p className="text-xs text-[#64748b]">{Object.values(attendance).filter(Boolean).length} dari {roster.length} status terisi</p><button disabled={saving || loadingAttendance || Boolean(dayMismatch)} onClick={requestAttendanceConfirmation} className="inline-flex items-center justify-center gap-2 bg-[#2563eb] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#1d4ed8] disabled:opacity-50"><span className="material-symbols-outlined text-lg">save</span>{existingSessionId !== null ? 'Simpan Perubahan Absensi' : mode === 'daily' ? 'Simpan absensi harian' : 'Simpan absensi mapel'}</button></div></>}
      </section>
    </>}

    <section className="overflow-hidden border border-[#cbd5e1] bg-white shadow-sm"><header className="flex flex-col justify-between gap-4 border-b border-[#e2e8f0] p-5 lg:flex-row lg:items-center"><div><h2 className="font-display text-lg font-bold text-[#1e3a8a]">{mode === 'daily' ? 'Rekap absensi harian' : 'Rekap absensi mata pelajaran'}</h2><p className="mt-1 text-sm text-[#64748b]">{mode === 'daily' ? 'Riwayat absensi harian kelas perwalian Anda.' : 'Riwayat absensi per pertemuan mata pelajaran yang Anda ajar.'} Pilih <strong>Bulanan</strong> untuk melihat riwayat per bulan & tahun.</p></div><div className="flex flex-wrap gap-2">{mode === 'daily' ? <select aria-label="Pilih kelas untuk rekap" value={reportClassId} onChange={(event) => setReportClassId(event.target.value)} className="border border-[#cbd5e1] bg-white px-2 py-2 text-xs text-[#334155]"><option value="all">Semua kelas perwalian</option>{homeroomClasses.map((schoolClass) => <option key={schoolClass.id} value={schoolClass.id}>{schoolClass.className}</option>)}</select> : <select aria-label="Pilih jadwal untuk rekap" value={reportScheduleId} onChange={(event) => setReportScheduleId(event.target.value)} className="max-w-full border border-[#cbd5e1] bg-white px-2 py-2 text-xs text-[#334155] sm:max-w-xs"><option value="all">Semua jadwal mengajar</option>{schedules.map((item) => <option key={item.id} value={item.id}>{scheduleLabel(item)}</option>)}</select>}{(['daily', 'weekly', 'monthly'] as Period[]).map((item) => <button key={item} onClick={() => setPeriod(item)} className={`px-3 py-2 text-xs font-bold ${period === item ? 'bg-[#2563eb] text-white' : 'bg-[#f1f5f9] text-[#475569] hover:bg-[#dbeafe]'}`}>{item === 'daily' ? 'Harian' : item === 'weekly' ? 'Mingguan' : 'Bulanan'}</button>)}{period === 'monthly' ? <div className="flex items-stretch gap-1"><button type="button" aria-label="Bulan sebelumnya" onClick={() => selectReportMonth(shiftMonth(reportMonth, -1))} className="border border-[#cbd5e1] px-2 text-[#475569] hover:bg-[#f1f5f9]"><span className="material-symbols-outlined text-base">chevron_left</span></button><select aria-label="Pilih bulan rekap" value={reportMonth.slice(5, 7)} onChange={(event) => selectReportMonth(`${reportMonth.slice(0, 4)}-${event.target.value}`)} className="border border-[#cbd5e1] bg-white px-2 py-2 text-xs text-[#334155]">{monthNames.map((name, index) => { const value = String(index + 1).padStart(2, '0'); return <option key={value} value={value} disabled={`${reportMonth.slice(0, 4)}-${value}` > currentMonth}>{name}</option>; })}</select><select aria-label="Pilih tahun rekap" value={reportMonth.slice(0, 4)} onChange={(event) => { const candidate = `${event.target.value}-${reportMonth.slice(5, 7)}`; selectReportMonth(candidate > currentMonth ? currentMonth : candidate); }} className="border border-[#cbd5e1] bg-white px-2 py-2 text-xs text-[#334155]">{yearOptions.map((year) => <option key={year} value={year}>{year}</option>)}</select><button type="button" aria-label="Bulan berikutnya" disabled={reportMonth >= currentMonth} onClick={() => selectReportMonth(shiftMonth(reportMonth, 1))} className="border border-[#cbd5e1] px-2 text-[#475569] hover:bg-[#f1f5f9] disabled:opacity-40"><span className="material-symbols-outlined text-base">chevron_right</span></button></div> : <input aria-label="Tanggal acuan rekap" type="date" max={todayString()} value={reportDate} onChange={(event) => setReportDate(event.target.value)} className="border border-[#cbd5e1] px-2 py-2 text-xs text-[#334155]" />}<div className="relative"><button type="button" onClick={() => setExportMenuOpen((open) => !open)} disabled={loadingReport || exportingAll} aria-haspopup="menu" aria-expanded={exportMenuOpen} className="inline-flex h-full items-center justify-center gap-1.5 bg-[#2563eb] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#1d4ed8] disabled:opacity-50"><span className="material-symbols-outlined text-base">download</span>{exportingAll ? 'Menyiapkan Excel...' : 'Unduh Excel'}<span className="material-symbols-outlined text-base">expand_more</span></button>{exportMenuOpen && <><button type="button" aria-label="Tutup pilihan unduh" className="fixed inset-0 z-10 cursor-default" onClick={() => setExportMenuOpen(false)} /><div role="menu" className="absolute right-0 z-20 mt-1 w-72 border border-[#cbd5e1] bg-white text-left shadow-lg"><button type="button" role="menuitem" onClick={() => { setExportMenuOpen(false); exportReport(); }} className="flex w-full items-start gap-2 px-3 py-2.5 hover:bg-[#eff6ff]"><span className="material-symbols-outlined text-base text-[#2563eb]">calendar_month</span><span><strong className="block text-xs text-[#1e3a8a]">{period === 'monthly' ? `Per bulan (${monthLabel(reportMonth)})` : `Periode yang ditampilkan (${period === 'daily' ? 'harian' : 'mingguan'})`}</strong><span className="block text-[11px] text-[#64748b]">Hanya rekap yang sedang tampil di layar.</span></span></button><button type="button" role="menuitem" disabled={availableMonths.length === 0} onClick={() => { setExportMenuOpen(false); void exportAllMonths(); }} className="flex w-full items-start gap-2 border-t border-[#e2e8f0] px-3 py-2.5 hover:bg-[#eff6ff] disabled:cursor-not-allowed disabled:opacity-50"><span className="material-symbols-outlined text-base text-[#2563eb]">library_books</span><span><strong className="block text-xs text-[#1e3a8a]">Semua bulan ({availableMonths.length} bulan)</strong><span className="block text-[11px] text-[#64748b]">Satu file Excel: ringkasan, total per siswa, dan satu sheet untuk tiap bulan.</span></span></button></div></>}</div></div></header>
      <div className="border-b border-[#e2e8f0] bg-[#f8fafc] px-5 py-3"><div className="flex flex-col gap-2 sm:flex-row sm:items-center"><span className="flex shrink-0 items-center gap-1.5 text-xs font-bold text-[#334155]"><span className="material-symbols-outlined text-base text-[#2563eb]">history</span>Riwayat bulan tersimpan</span>{availableMonths.length === 0 ? <span className="text-xs text-[#64748b]">Belum ada data absensi {mode === 'daily' ? 'harian' : 'mata pelajaran'} tersimpan.</span> : <div className="flex gap-1.5 overflow-x-auto pb-1 sm:pb-0">{availableMonths.map((item) => { const active = period === 'monthly' && item.month === reportMonth; return <button key={item.month} type="button" onClick={() => selectReportMonth(item.month)} aria-pressed={active} className={`shrink-0 whitespace-nowrap border px-2.5 py-1.5 text-[11px] font-bold transition ${active ? 'border-[#2563eb] bg-[#2563eb] text-white' : 'border-[#cbd5e1] bg-white text-[#334155] hover:border-[#2563eb] hover:text-[#2563eb]'}`}>{monthLabel(item.month)}<span className={`ml-1.5 font-semibold ${active ? 'text-blue-100' : 'text-[#64748b]'}`}>{item.sessions} {mode === 'daily' ? 'hari' : 'pertemuan'}</span></button>; })}</div>}</div>{period === 'monthly' && <p className="mt-2 text-xs text-[#64748b]">Menampilkan rekap <strong className="text-[#1e3a8a]">{monthLabel(reportMonth)}</strong>. Data setiap bulan tersimpan permanen dan tidak tertimpa oleh input bulan berikutnya.</p>}</div>
      {reportError ? <p role="alert" className="p-6 text-sm text-rose-700">{reportError}</p> : <div className="space-y-5 p-5">{loadingReport && <p className="text-xs text-[#64748b]">Memuat rekap...</p>}<div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{statuses.map((status) => { const count = summary.counts[status.key]; const percentage = summary.total ? Math.round((count / summary.total) * 100) : 0; return <div key={status.key} className="border border-[#e2e8f0] p-4"><div className="flex items-center justify-between gap-2"><span className="text-xs font-semibold text-[#64748b]">{status.label}</span><span className="h-2.5 w-2.5" style={{ backgroundColor: status.color }} /></div><div className="mt-2 flex items-baseline gap-2"><strong className="font-display text-2xl font-bold text-[#1e3a8a]">{percentage}%</strong><span className="text-xs text-[#64748b]">{count} siswa</span></div><div className="mt-3 h-1.5 bg-[#f1f5f9]"><div className="h-full" style={{ width: `${percentage}%`, backgroundColor: status.color }} /></div></div>; })}</div>
        <div className="border border-[#e2e8f0] p-4"><div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-center"><div><h3 className="text-sm font-bold text-[#334155]">Grafik persentase kehadiran</h3><p className="mt-1 text-xs text-[#64748b]">Setiap batang menunjukkan proporsi status pada tanggal tersebut.</p></div><span className="text-xs font-semibold text-[#64748b]">Total tercatat: {summary.total}</span></div><div className="mt-5 overflow-x-auto"><div className="flex h-56 min-w-max items-end gap-3 px-2 pb-1">{chartRows.map((row) => <div key={row.date} className="flex h-full w-9 shrink-0 flex-col items-center justify-end gap-2"><div className="flex h-40 w-7 flex-col-reverse overflow-hidden rounded-t-sm bg-[#f1f5f9]">{row.total > 0 && statuses.map((status) => row.counts[status.key] > 0 ? <div key={status.key} title={`${status.label}: ${Math.round((row.counts[status.key] / row.total) * 100)}%`} style={{ height: `${(row.counts[status.key] / row.total) * 100}%`, backgroundColor: status.color }} /> : null)}</div><span className="text-[10px] text-[#64748b]">{dateLabel(row.date)}</span></div>)}</div></div><div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 border-t border-[#e2e8f0] pt-3">{statuses.map((status) => <span key={status.key} className="inline-flex items-center gap-1.5 text-xs text-[#64748b]"><span className="h-2.5 w-2.5" style={{ backgroundColor: status.color }} />{status.label}</span>)}</div>{summary.total === 0 && <p className="mt-3 text-center text-xs text-[#64748b]">Belum ada data pada periode ini.</p>}</div>

        {/* Daftar Sesi Tersimpan agar mudah memperbaiki absen salah input */}
        <div className="border border-[#e2e8f0] p-4">
          <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-center">
            <div>
              <h3 className="text-sm font-bold text-[#1e3a8a]">Daftar sesi absensi tersimpan (perbaiki jika salah input)</h3>
              <p className="mt-1 text-xs text-[#64748b]">Klik &quot;Perbaiki Absen&quot; pada tanggal yang keliru untuk langsung membuka dan mengubah data siswa.</p>
            </div>
            <span className="text-xs font-semibold text-[#64748b]">{reportSessions.length} {mode === 'daily' ? 'sesi' : 'pertemuan'}</span>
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
                            {session.schoolClass.className} · {sessionDisplayLabel(session)}
                          </span>
                          {session.recordedBy && <span className="text-[11px] text-[#64748b]">oleh {session.recordedBy.name}</span>}
                        </div>
                        <p className="mt-1 text-xs text-[#64748b]">
                          Hadir: {counts.present} · Izin: {counts.permission} · Sakit: {counts.sick} · Alpa: {counts.absent}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => openSessionForEdit(session)}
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
        {visibleStudents.length === 0 ? <div className="py-8 text-center text-sm text-[#64748b]">{studentSearch ? 'Tidak ada siswa yang cocok dengan pencarian.' : 'Belum ada daftar siswa untuk rekap ini.'}</div> : <div className="overflow-x-auto"><table className="w-full min-w-[820px] text-left text-sm"><thead className="bg-[#f8fafc] text-xs uppercase tracking-wide text-[#64748b]"><tr><th className="px-4 py-3">Nama siswa</th><th className="px-4 py-3">Kelas</th><th className="px-4 py-3">Hadir</th><th className="px-4 py-3">Izin</th><th className="px-4 py-3">Sakit</th><th className="px-4 py-3">Alpa/Bolos</th><th className="px-4 py-3">% hadir</th><th className="px-4 py-3 text-right">Rincian</th></tr></thead><tbody className="divide-y divide-[#e2e8f0]">{visibleStudents.map((student) => <tr key={student.id} className="hover:bg-[#f8fafc]"><td className="px-4 py-3"><strong className="block text-[#1e3a8a]">{student.fullName}{student.isActive === false && <span className="ml-2 bg-[#f1f5f9] px-1.5 py-0.5 text-[10px] font-bold uppercase text-[#64748b]">nonaktif</span>}</strong><span className="text-xs text-[#64748b]">{student.studentNumber || 'Tanpa NIS'}</span></td><td className="px-4 py-3 text-[#475569]">{student.className}</td><td className="px-4 py-3 font-semibold text-[#2563eb]">{student.counts.present}</td><td className="px-4 py-3 text-[#9b6500]">{student.counts.permission}</td><td className="px-4 py-3 text-[#6d28d9]">{student.counts.sick}</td><td className={`px-4 py-3 font-semibold ${student.counts.absent >= 4 ? 'text-rose-700' : 'text-[#475569]'}`}>{student.counts.absent}</td><td className="px-4 py-3 text-[#475569]">{student.total ? `${Math.round((student.counts.present / student.total) * 100)}%` : '—'}</td><td className="px-4 py-3 text-right"><button onClick={() => setSelectedStudentId(student.id)} className="text-xs font-bold text-[#2563eb] hover:underline">Lihat riwayat</button></td></tr>)}</tbody></table></div>}
      </div>
    </section>

    {unmarkedPopup.length > 0 && hasTarget && <div className="fixed inset-0 z-[195] flex items-center justify-center bg-[#0f172a]/55 p-4 backdrop-blur-[2px]" onMouseDown={(event) => { if (event.target === event.currentTarget) setUnmarkedPopup([]); }}><section role="dialog" aria-modal="true" aria-labelledby="unmarked-title" className="w-full max-w-md bg-white p-6 shadow-2xl"><div className="flex h-12 w-12 items-center justify-center bg-[#ffeded] text-[#a44242]"><span className="material-symbols-outlined text-2xl">person_off</span></div><h2 id="unmarked-title" className="mt-4 font-display text-xl font-bold text-[#1e3a8a]">Siswa belum diabsen</h2><p className="mt-2 text-sm leading-6 text-[#64748b]">Masih ada <strong>{unmarkedPopup.length} siswa</strong> yang belum diberi status pada absensi {mode === 'daily' ? 'harian' : 'mapel'} <strong>{targetName}</strong> tanggal <strong>{dateLabel(attendanceDate, { day: 'numeric', month: 'long', year: 'numeric' })}</strong>:</p><ul className="mt-4 max-h-64 divide-y divide-[#e2e8f0] overflow-y-auto border border-[#e2e8f0]">{unmarkedPopup.map((student, index) => <li key={student.id} className="flex items-center gap-3 px-4 py-2.5"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#ffeded] text-xs font-bold text-[#a44242]">{index + 1}</span><span className="min-w-0 flex-1"><strong className="block truncate text-sm text-[#334155]">{student.fullName}</strong><span className="text-xs text-[#64748b]">{student.studentNumber || 'Tanpa NIS'}</span></span></li>)}</ul><div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><button type="button" onClick={() => setUnmarkedPopup([])} className="border border-[#cbd5e1] px-4 py-2.5 text-sm font-bold text-[#475569] hover:bg-[#f8fafc]">Kembali isi</button><button type="button" onClick={() => void markUnmarkedAndContinue()} className="inline-flex items-center justify-center gap-2 bg-[#2563eb] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#1d4ed8]"><span className="material-symbols-outlined text-lg">how_to_reg</span>Tandai hadir lalu lanjut</button></div></section></div>}

    {confirmAttendance && hasTarget && <div className="fixed inset-0 z-[190] flex items-center justify-center bg-[#0f172a]/55 p-4 backdrop-blur-[2px]" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) setConfirmAttendance(false); }}><section role="dialog" aria-modal="true" aria-labelledby="confirm-attendance-title" className="w-full max-w-md bg-white p-6 shadow-2xl"><div className="flex h-12 w-12 items-center justify-center bg-[#dbeafe] text-[#2563eb]"><span className="material-symbols-outlined text-2xl">fact_check</span></div><h2 id="confirm-attendance-title" className="mt-4 font-display text-xl font-bold text-[#1e3a8a]">{existingSessionId !== null ? 'Simpan perubahan absensi?' : 'Input absensi?'}</h2><p className="mt-2 text-sm leading-6 text-[#64748b]">Absensi {mode === 'daily' ? 'harian' : 'mata pelajaran'} <strong>{targetName}</strong> untuk tanggal <strong>{dateLabel(attendanceDate, { day: 'numeric', month: 'long', year: 'numeric' })}</strong> akan {existingSessionId !== null ? 'diperbarui' : 'diunggah'} untuk {roster.length} siswa.</p><div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><button type="button" disabled={saving} onClick={() => setConfirmAttendance(false)} className="border border-[#cbd5e1] px-4 py-2.5 text-sm font-bold text-[#475569] hover:bg-[#f8fafc] disabled:opacity-50">Batal</button><button type="button" disabled={saving} onClick={() => void saveAttendance()} className="inline-flex items-center justify-center gap-2 bg-[#2563eb] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#1d4ed8] disabled:opacity-60"><span className="material-symbols-outlined text-lg">upload</span>{saving ? 'Menyimpan...' : existingSessionId !== null ? 'Perbarui' : 'Upload'}</button></div></section></div>}

    {selectedStudent && <div className="fixed inset-0 z-[180] flex items-end justify-center bg-[#0f172a]/55 p-0 backdrop-blur-[2px] sm:items-center sm:p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedStudentId(null); }}><section role="dialog" aria-modal="true" aria-labelledby="student-attendance-title" className="max-h-[90vh] w-full max-w-2xl overflow-y-auto bg-white shadow-2xl"><header className="sticky top-0 flex items-center justify-between border-b border-[#e2e8f0] bg-white p-5"><div><p className="text-xs font-bold uppercase tracking-wide text-[#a66b05]">Riwayat kehadiran</p><h2 id="student-attendance-title" className="mt-1 font-display text-xl font-bold text-[#1e3a8a]">{selectedStudent.fullName}</h2><p className="mt-1 text-xs text-[#64748b]">{selectedStudent.className} · {selectedStudent.studentNumber || 'Tanpa NIS'}</p></div><button onClick={() => setSelectedStudentId(null)} aria-label="Tutup rincian siswa" className="text-2xl text-[#64748b]">×</button></header><div className="grid grid-cols-2 gap-3 p-5 sm:grid-cols-4">{statuses.map((status) => <div key={status.key} className="border border-[#e2e8f0] p-3"><span className="text-xs text-[#64748b]">{status.label}</span><strong className="mt-1 block font-display text-xl text-[#1e3a8a]">{selectedStudent.counts[status.key]}</strong></div>)}</div><div className="px-5 pb-5"><h3 className="font-display font-bold text-[#1e3a8a]">Catatan per tanggal</h3>{selectedStudent.history.length ? <div className="mt-3 divide-y divide-[#e2e8f0] border-y border-[#e2e8f0]">{[...selectedStudent.history].sort((a, b) => b.date.localeCompare(a.date)).map((entry, index) => { const status = statuses.find((item) => item.key === entry.status)!; return <div key={`${entry.session.id}-${index}`} className="flex items-center gap-3 py-3"><span className="flex h-9 w-9 items-center justify-center text-xs font-bold" style={{ color: status.color, backgroundColor: status.soft }}>{status.short}</span><span className="min-w-0 flex-1"><strong className="block text-sm text-[#334155]">{dateLabel(entry.date, { day: 'numeric', month: 'long', year: 'numeric' })}</strong><span className="text-xs text-[#64748b]">{entry.className} · {entry.label}</span></span><span className="text-xs font-bold" style={{ color: status.color }}>{status.label}</span><button type="button" onClick={() => openSessionForEdit(entry.session)} className="border border-blue-200 bg-[#eff6ff] px-2.5 py-1 text-[11px] font-bold text-[#1d4ed8] hover:bg-[#dbeafe]">Perbaiki</button></div>; })}</div> : <p className="mt-3 border border-dashed border-[#cbd5e1] p-6 text-center text-sm text-[#64748b]">Belum ada riwayat absensi pada periode ini.</p>}</div></section></div>}
  </div>;
}
