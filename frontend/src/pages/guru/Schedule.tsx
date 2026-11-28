import { useState } from 'react';

const weekDays = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

export default function GuruSchedule() {
  const [selectedDay, setSelectedDay] = useState(weekDays[0]);

  return <div className="mx-auto max-w-7xl space-y-6">
    <header><p className="text-sm text-[#68736d]">Informasi jam mengajar dan kelas yang ditugaskan kepada Anda.</p></header>
    <section className="border border-[#dfe6df] bg-white shadow-sm"><div className="flex flex-col justify-between gap-3 border-b border-[#edf0ed] p-5 sm:flex-row sm:items-center"><div><h2 className="font-display font-bold text-[#173d32]">Jadwal mingguan</h2><p className="mt-1 text-xs text-[#68736d]">Pilih hari untuk melihat jadwal.</p></div><span className="inline-flex items-center gap-2 text-xs font-semibold text-[#68736d]"><span className="material-symbols-outlined text-lg text-[#a66b05]">calendar_today</span>Tahun ajaran mengikuti penugasan</span></div>
      <div className="flex gap-2 overflow-x-auto border-b border-[#edf0ed] px-4 py-3">{weekDays.map((day) => <button key={day} onClick={() => setSelectedDay(day)} className={`shrink-0 px-4 py-2 text-sm font-semibold transition ${selectedDay === day ? 'bg-[#173d32] text-white' : 'bg-[#f5f6f2] text-[#68736d] hover:bg-[#e9eee8]'}`}>{day}</button>)}</div>
      <div className="p-5 sm:p-8"><div className="border border-dashed border-[#dfe6df] bg-[#fafbf8] px-5 py-12 text-center"><span className="material-symbols-outlined text-4xl text-[#aab4ac]">event_busy</span><h3 className="mt-3 font-display font-bold text-[#173d32]">Belum ada jadwal yang tersedia</h3><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#68736d]">Jadwal untuk hari {selectedDay} akan tampil setelah data penugasan dan jadwal mengajar tersedia pada sistem.</p><p className="mt-3 text-xs text-[#87918b]">Jika seharusnya sudah ada, silakan hubungi Operator sekolah.</p></div></div>
    </section>
    <div className="flex gap-3 border border-[#dfe6df] bg-white p-4"><span className="material-symbols-outlined text-[#a66b05]">lock</span><p className="text-xs leading-5 text-[#68736d]">Informasi jadwal dibatasi sesuai penugasan Guru. Sistem akan menampilkan kelas, mata pelajaran, jam, dan ruang jika data tersebut telah disiapkan.</p></div>
  </div>;
}
