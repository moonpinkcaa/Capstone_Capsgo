export type TeacherType = 'wali_kelas' | 'guru_mapel';

export type WeekDay = 'Senin' | 'Selasa' | 'Rabu' | 'Kamis' | 'Jumat' | 'Sabtu';

export const WEEK_DAYS: WeekDay[] = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

export function formatTeacherType(type?: string | null) {
  return type === 'guru_mapel' ? 'Guru Mata Pelajaran' : 'Wali Kelas';
}

export function teacherTypeBadgeClass(type?: string | null) {
  return type === 'guru_mapel'
    ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
    : 'bg-[#dbeafe] text-[#1d4ed8] border border-blue-200';
}
