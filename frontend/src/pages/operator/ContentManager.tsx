import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import api from '../../lib/api';
import ImageUploadField from '../../components/operator/ImageUploadField';
import ConfirmDialog from '../../components/operator/ConfirmDialog';
import { Toast } from '../../components/operator/Toast';
import type { ToastMessage } from '../../components/operator/Toast';

type ResourceKind = 'teachers' | 'facilities' | 'extracurriculars' | 'events' | 'achievements';
type Field = { name: string; label: string; type?: 'text' | 'textarea' | 'date' | 'select' | 'checkbox' | 'image'; required?: boolean; options?: string[]; hint?: string; defaultValue?: string };
type ResourceConfig = { endpoint: string; title: string; singular: string; description: string; mainField: string; fields: Field[]; columns: { key: string; label: string }[] };
type Row = Record<string, any> & { id: number };

const statusOptions = ['draft', 'published', 'archived'];

const configs: Record<ResourceKind, ResourceConfig> = {
  teachers: {
    endpoint: '/operator/teachers', title: 'Data Guru', singular: 'Guru', description: 'Kelola profil tenaga pendidik dan status tampil di halaman publik.', mainField: 'fullName',
    fields: [
      { name: 'fullName', label: 'Nama lengkap', required: true },
      { name: 'teacherType', label: 'Peran guru', type: 'select', options: ['wali_kelas', 'guru_mapel'], defaultValue: 'wali_kelas' },
      { name: 'position', label: 'Jabatan' },
      { name: 'photoPath', label: 'Foto guru', type: 'image' },
      { name: 'publicBio', label: 'Biografi singkat', type: 'textarea' },
      { name: 'isPublished', label: 'Tampilkan di website publik', type: 'checkbox' }, { name: 'isActive', label: 'Guru aktif', type: 'checkbox' },
    ],
    columns: [{ key: 'fullName', label: 'Nama' }, { key: 'teacherType', label: 'Peran' }, { key: 'position', label: 'Jabatan' }, { key: 'isPublished', label: 'Publikasi' }, { key: 'isActive', label: 'Status' }],
  },
  facilities: {
    endpoint: '/operator/facilities', title: 'Fasilitas Sekolah', singular: 'Fasilitas', description: 'Kelola fasilitas sekolah yang tampil pada website.', mainField: 'name',
    fields: [
      { name: 'name', label: 'Nama fasilitas', required: true }, { name: 'category', label: 'Kategori' },
      { name: 'description', label: 'Deskripsi', type: 'textarea' }, { name: 'imagePath', label: 'Foto fasilitas', type: 'image' },
      { name: 'publicationStatus', label: 'Status publikasi', type: 'select', options: statusOptions, defaultValue: 'published' },
    ],
    columns: [{ key: 'name', label: 'Nama fasilitas' }, { key: 'category', label: 'Kategori' }, { key: 'publicationStatus', label: 'Publikasi' }],
  },
  extracurriculars: {
    endpoint: '/operator/extracurriculars', title: 'Ekstrakurikuler', singular: 'Ekstrakurikuler', description: 'Kelola kegiatan pengembangan minat dan bakat siswa.', mainField: 'name',
    fields: [
      { name: 'name', label: 'Nama kegiatan', required: true }, { name: 'category', label: 'Kategori' },
      { name: 'description', label: 'Deskripsi', type: 'textarea' }, { name: 'imagePath', label: 'Foto kegiatan', type: 'image' },
      { name: 'publicationStatus', label: 'Status publikasi', type: 'select', options: statusOptions },
    ],
    columns: [{ key: 'name', label: 'Nama kegiatan' }, { key: 'category', label: 'Kategori' }, { key: 'publicationStatus', label: 'Publikasi' }],
  },
  events: {
    endpoint: '/operator/events', title: 'Dokumentasi Kegiatan', singular: 'Kegiatan', description: 'Buat dan kelola dokumentasi kegiatan sekolah.', mainField: 'title',
    fields: [
      { name: 'title', label: 'Judul kegiatan', required: true },
      { name: 'startDate', label: 'Tanggal mulai', type: 'date', required: true }, { name: 'endDate', label: 'Tanggal selesai', type: 'date', required: true }, { name: 'location', label: 'Lokasi' },
      { name: 'description', label: 'Deskripsi', type: 'textarea' }, { name: 'imagePath', label: 'Foto utama kegiatan', type: 'image' },
      { name: 'publicationStatus', label: 'Status publikasi', type: 'select', options: statusOptions },
    ],
    columns: [{ key: 'title', label: 'Judul kegiatan' }, { key: 'startDate', label: 'Mulai' }, { key: 'endDate', label: 'Selesai' }, { key: 'location', label: 'Lokasi' }, { key: 'publicationStatus', label: 'Publikasi' }],
  },
  achievements: {
    endpoint: '/operator/achievements', title: 'Prestasi Siswa', singular: 'Prestasi', description: 'Catat dan kelola prestasi siswa sebelum dipublikasikan.', mainField: 'title',
    fields: [
      { name: 'title', label: 'Nama prestasi atau lomba', required: true }, { name: 'studentDisplayName', label: 'Nama siswa (untuk publikasi)' },
      { name: 'category', label: 'Kategori' }, { name: 'level', label: 'Tingkat' }, { name: 'startDate', label: 'Tanggal mulai', type: 'date', required: true }, { name: 'endDate', label: 'Tanggal selesai', type: 'date', required: true },
      { name: 'description', label: 'Deskripsi', type: 'textarea' }, { name: 'imagePath', label: 'Foto prestasi', type: 'image' },
      { name: 'publicationStatus', label: 'Status publikasi', type: 'select', options: statusOptions },
    ],
    columns: [{ key: 'title', label: 'Prestasi' }, { key: 'studentDisplayName', label: 'Nama siswa' }, { key: 'startDate', label: 'Mulai' }, { key: 'endDate', label: 'Selesai' }, { key: 'level', label: 'Tingkat' }, { key: 'publicationStatus', label: 'Publikasi' }],
  },
};

const emptyValues = (config: ResourceConfig) => Object.fromEntries(config.fields.map((field) => [field.name, field.defaultValue ?? (field.type === 'checkbox' ? (field.name === 'isActive' || field.name === 'isPublished') : field.type === 'select' ? 'draft' : '')]));

function displayValue(row: Row, key: string) {
  const value = row[key];
  if (key === 'teacherType') return value === 'guru_mapel' ? 'Guru Mata Pelajaran' : 'Wali Kelas';
  if (key === 'publicationStatus') return value === 'published' ? 'Terbit' : value === 'archived' ? 'Diarsipkan' : 'Draf';
  if (key === 'isPublished') return value ? 'Terbit' : 'Tidak terbit';
  if (key === 'isActive') return value ? 'Aktif' : 'Nonaktif';
  if (key.toLowerCase().includes('date') && value) return new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(new Date(value));
  return value || '—';
}

export default function ContentManager({ kind }: { kind: ResourceKind }) {
  const config = configs[kind];
  const [items, setItems] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Row | null>(null);
  const [form, setForm] = useState<Record<string, any>>(() => emptyValues(config));
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Row | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const notify = (title: string, message: string, type: ToastMessage['type'] = 'success') => setToast({ id: Date.now(), title, message, type });

  const loadItems = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const response = await api.get(config.endpoint);
      setItems(response.data);
    } catch {
      setLoadError('Data gagal dimuat. Periksa koneksi backend dan coba lagi.');
    } finally {
      setLoading(false);
    }
  }, [config.endpoint]);

  useEffect(() => { void loadItems(); }, [loadItems]);

  const filteredItems = useMemo(() => items.filter((item) => config.columns.some(({ key }) => String(item[key] ?? '').toLocaleLowerCase().includes(search.toLocaleLowerCase()))), [items, config.columns, search]);

  function openCreate() {
    setEditing(null);
    setForm(emptyValues(config));
    setModalOpen(true);
  }

  function openEdit(item: Row) {
    setEditing(item);
    setForm({ ...emptyValues(config), ...item, startDate: item.startDate || item.eventDate || item.achievementDate ? new Date(item.startDate || item.eventDate || item.achievementDate).toISOString().slice(0, 10) : '', endDate: item.endDate ? new Date(item.endDate).toISOString().slice(0, 10) : '' });
    setModalOpen(true);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (form.startDate && form.endDate && form.endDate < form.startDate) {
      notify('Rentang tanggal tidak valid', 'Tanggal selesai harus sama atau setelah tanggal mulai.', 'error');
      return;
    }
    setSaving(true);
    try {
      const payload = Object.fromEntries(config.fields.map((field) => [field.name, form[field.name] ?? (field.type === 'checkbox' ? false : '')]));
      for (const dateField of ['startDate', 'endDate']) if (dateField in payload) payload[dateField] = payload[dateField] ? new Date(`${payload[dateField]}T00:00:00.000Z`).toISOString() : null;
      if (kind === 'events') payload.eventDate = payload.startDate;
      if (kind === 'achievements') payload.achievementDate = payload.startDate;
      if (editing) await api.put(`${config.endpoint}/${editing.id}`, payload);
      else await api.post(config.endpoint, payload);
      setModalOpen(false);
      notify(`${config.singular} ${editing ? 'diperbarui' : 'ditambahkan'}`, 'Perubahan berhasil disimpan.');
      await loadItems();
    } catch (error: any) {
      notify('Gagal menyimpan', error.response?.data?.error || 'Periksa kembali data yang diisi.', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function togglePublication(item: Row) {
    const isTeacherProfile = kind === 'teachers';
    const isPublished = isTeacherProfile ? Boolean(item.isPublished) : item.publicationStatus === 'published';
    const update = isTeacherProfile
      ? { isPublished: !isPublished }
      : { publicationStatus: isPublished ? 'draft' : 'published' };
    try {
      await api.put(`${config.endpoint}/${item.id}`, update);
      notify(isPublished ? 'Publikasi ditarik' : 'Konten diterbitkan', isPublished ? 'Konten tidak lagi tampil di website publik.' : 'Konten sekarang tampil di website publik.');
      await loadItems();
    } catch (error: any) {
      notify(isPublished ? 'Gagal menarik publikasi' : 'Gagal menerbitkan', error.response?.data?.error || 'Periksa koneksi backend dan coba lagi.', 'error');
    }
  }

  function remove(item: Row) {
    setDeleteTarget(item);
  }

  async function confirmRemove() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`${config.endpoint}/${deleteTarget.id}`);
      setDeleteTarget(null);
      notify(`${config.singular} dihapus`, 'Data berhasil dihapus.');
      await loadItems();
    } catch {
      notify('Gagal menghapus', 'Data gagal dihapus. Silakan coba lagi.', 'error');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-[#a66b05]">Portal Operator</p><h1 className="mt-2 font-display text-3xl font-bold text-[#1e3a8a]">{config.title}</h1><p className="mt-2 text-sm text-[#64748b]">{config.description}</p></div><button onClick={openCreate} className="inline-flex items-center justify-center gap-2 bg-[#2563eb] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#1d4ed8]"><span className="material-symbols-outlined text-lg">add</span>Tambah {config.singular}</button></header>
      <Toast toast={toast} onClose={() => setToast(null)} />
      {deleteTarget && <ConfirmDialog title={`Hapus ${config.singular.toLocaleLowerCase()}?`} message={`Data “${deleteTarget[config.mainField] || config.singular}” akan dihapus. Tindakan ini tidak dapat dibatalkan.`} busy={deleting} onCancel={() => setDeleteTarget(null)} onConfirm={() => void confirmRemove()} />}

      <section className="overflow-hidden border border-[#cbd5e1] bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-[#e2e8f0] p-4 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="font-display font-bold text-[#1e3a8a]">Daftar {config.title.toLocaleLowerCase()}</h2><p className="mt-1 text-xs text-[#64748b]">{filteredItems.length} data</p></div><label className="relative block sm:w-72"><span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-lg text-[#64748b]">search</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari data..." className="w-full border border-[#cbd5e1] py-2.5 pl-10 pr-3 text-sm outline-none focus:border-[#2563eb]" /></label></div>
        {loading ? <div className="p-12 text-center text-sm text-[#64748b]">Memuat data...</div> : loadError ? <div className="p-12 text-center"><p className="text-sm text-rose-700">{loadError}</p><button onClick={() => void loadItems()} className="mt-3 text-sm font-bold text-[#2563eb]">Coba lagi</button></div> : filteredItems.length === 0 ? <div className="p-12 text-center"><span className="material-symbols-outlined text-4xl text-[#94a3b8]">inventory_2</span><p className="mt-3 font-semibold text-[#1e3a8a]">{search ? 'Tidak ada hasil yang cocok.' : 'Belum ada data.'}</p><p className="mt-1 text-sm text-[#64748b]">{search ? 'Coba kata kunci lain.' : `Tambahkan ${config.singular.toLocaleLowerCase()} pertama.`}</p></div> : <div className="overflow-x-auto"><table className="w-full min-w-[650px] text-left text-sm"><thead className="bg-[#f8fafc] text-xs uppercase tracking-wide text-[#64748b]"><tr>{config.columns.map((column) => <th key={column.key} className="px-4 py-3 font-bold">{column.label}</th>)}<th className="px-4 py-3 text-right">Aksi</th></tr></thead><tbody className="divide-y divide-[#e2e8f0]">{filteredItems.map((item) => <tr key={item.id} className="hover:bg-[#f8fafc]">{config.columns.map((column) => <td key={column.key} className="px-4 py-3 text-[#475569]">{column.key === 'publicationStatus' || column.key === 'isPublished' || column.key === 'isActive' ? <span className={`inline-flex px-2.5 py-1 text-[11px] font-bold ${item[column.key] === 'published' || item[column.key] === true ? 'bg-[#dbeafe] text-[#1d4ed8]' : 'bg-[#f1f5f9] text-[#64748b]'}`}>{displayValue(item, column.key)}</span> : displayValue(item, column.key)}</td>)}<td className="px-4 py-3"><div className="flex justify-end gap-2">{(kind === 'teachers' ? Boolean(item.isPublished) : item.publicationStatus === 'published') ? <button onClick={() => void togglePublication(item)} className="px-3 py-1.5 text-xs font-bold text-amber-700 hover:bg-amber-50">Tarik dari publik</button> : <button onClick={() => void togglePublication(item)} className="px-3 py-1.5 text-xs font-bold text-[#2563eb] hover:bg-blue-50">Terbitkan</button>}<button onClick={() => openEdit(item)} className="px-3 py-1.5 text-xs font-bold text-[#1d4ed8] hover:bg-[#eff6ff]">Ubah</button><button onClick={() => void remove(item)} className="px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-50">Hapus</button></div></td></tr>)}</tbody></table></div>}
      </section>

      {modalOpen && <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/45 p-0 sm:items-center sm:p-5" onMouseDown={(event) => { if (event.target === event.currentTarget) setModalOpen(false); }}><section role="dialog" aria-modal="true" aria-labelledby="operator-form-title" className="max-h-[92vh] w-full max-w-2xl overflow-y-auto bg-white shadow-2xl"><header className="sticky top-0 z-10 flex items-center justify-between border-b border-[#e2e8f0] bg-white px-5 py-4"><div><p className="text-xs font-bold uppercase tracking-wide text-[#a66b05]">Formulir data</p><h2 id="operator-form-title" className="mt-1 font-display text-xl font-bold text-[#1e3a8a]">{editing ? `Ubah ${config.singular}` : `Tambah ${config.singular}`}</h2></div><button onClick={() => setModalOpen(false)} aria-label="Tutup formulir" className="text-2xl text-[#64748b]">×</button></header><form onSubmit={save} className="space-y-4 p-5">{config.fields.map((field) => <label key={field.name} className={`block ${field.type === 'checkbox' ? 'flex items-center gap-3 border border-[#e2e8f0] p-3' : ''}`}>{field.type !== 'image' && <span className={`${field.type === 'checkbox' ? 'order-2 text-sm font-semibold text-[#334155]' : 'mb-1.5 block text-sm font-semibold text-[#334155]'}`}>{field.label}{field.required && <span className="ml-1 text-rose-600">*</span>}</span>}{field.type === 'textarea' ? <textarea required={field.required} rows={4} value={form[field.name] ?? ''} onChange={(event) => setForm({ ...form, [field.name]: event.target.value })} className="w-full resize-y border border-[#cbd5e1] px-3 py-2.5 text-sm outline-none focus:border-[#2563eb]" /> : field.type === 'select' ? <select value={form[field.name] || field.defaultValue || 'draft'} onChange={(event) => setForm({ ...form, [field.name]: event.target.value })} className="w-full border border-[#cbd5e1] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#2563eb]">{field.options?.map((option) => <option key={option} value={option}>{option === 'published' ? 'Terbit' : option === 'archived' ? 'Diarsipkan' : option === 'draft' ? 'Draf' : option === 'wali_kelas' ? 'Wali Kelas' : option === 'guru_mapel' ? 'Guru Mata Pelajaran' : option}</option>)}</select> : field.type === 'checkbox' ? <input type="checkbox" checked={Boolean(form[field.name])} onChange={(event) => setForm({ ...form, [field.name]: event.target.checked })} className="h-4 w-4 accent-[#2563eb]" /> : field.type === 'image' ? <ImageUploadField label={field.label} value={form[field.name] || ''} onChange={(value) => setForm({ ...form, [field.name]: value })} hint={field.hint} /> : <input required={field.required} type={field.type || 'text'} value={form[field.name] ?? ''} onChange={(event) => setForm({ ...form, [field.name]: event.target.value })} className="w-full border border-[#cbd5e1] px-3 py-2.5 text-sm outline-none focus:border-[#2563eb]" />}{field.hint && <span className="mt-1 block text-xs text-[#64748b]">{field.hint}</span>}</label>)}<div className="flex justify-end gap-3 border-t border-[#e2e8f0] pt-4"><button type="button" onClick={() => setModalOpen(false)} className="border border-[#cbd5e1] px-4 py-2.5 text-sm font-semibold text-[#475569]">Batal</button><button disabled={saving} className="bg-[#2563eb] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#1d4ed8] disabled:opacity-60">{saving ? 'Menyimpan...' : 'Simpan'}</button></div></form></section></div>}
    </div>
  );
}
