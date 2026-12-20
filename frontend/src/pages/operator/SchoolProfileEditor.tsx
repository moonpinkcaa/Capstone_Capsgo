import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import api from '../../lib/api';
import { normalizeIndonesianPhone } from '../../lib/contact';
import ImageUploadField from '../../components/operator/ImageUploadField';
import { Toast } from '../../components/operator/Toast';
import type { ToastMessage } from '../../components/operator/Toast';

const fields = [
  { name: 'schoolName', label: 'Nama sekolah', required: true },
  { name: 'shortDescription', label: 'Deskripsi singkat', area: true },
  { name: 'vision', label: 'Visi', area: true },
  { name: 'mission', label: 'Misi', area: true },
  { name: 'history', label: 'Sejarah sekolah', area: true },
  { name: 'address', label: 'Alamat', area: true },
  { name: 'publicPhone', label: 'Nomor WhatsApp sekolah', hint: 'Contoh: 082251798375 atau +6282251798375. Dipakai untuk tombol chat WhatsApp (wa.me/62...).', type: 'tel' },
  { name: 'publicEmail', label: 'Email publik', hint: 'Dipakai untuk tautan "kirim email" (mailto:).', type: 'email' },
];

export default function SchoolProfileEditor() {
  const [form, setForm] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const notify = (title: string, message: string, type: ToastMessage['type'] = 'success') => setToast({ id: Date.now(), title, message, type });

  useEffect(() => {
    api.get('/operator/school-profile').then((response) => setForm(response.data || {})).catch(() => notify('Gagal memuat profil', 'Periksa koneksi backend.', 'error')).finally(() => setLoading(false));
  }, []);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (form.publicPhone && !normalizeIndonesianPhone(form.publicPhone)) {
      notify('Nomor WhatsApp tidak valid', 'Gunakan format 08xxxxxxxxxx atau +628xxxxxxxxxx.', 'error');
      return;
    }
    setSaving(true);
    try {
      const payload = Object.fromEntries([...fields.map((field) => [field.name, form[field.name] || null]), ['logoPath', form.logoPath || null], ['coverPath', form.coverPath || null]]);
      const response = await api.put('/operator/school-profile', payload);
      setForm(response.data);
      notify('Profil sekolah diperbarui', 'Perubahan berhasil disimpan.');
    } catch (error: any) {
      notify('Gagal menyimpan profil', error.response?.data?.error || 'Periksa koneksi dan data yang diisi.', 'error');
    } finally {
      setSaving(false);
    }
  }

  return <div className="mx-auto max-w-4xl space-y-6">
    <header><p className="text-xs font-bold uppercase tracking-[.18em] text-[#a66b05]">Portal Operator</p><h1 className="mt-2 font-display text-3xl font-bold text-[#1e3a8a]">Profil Sekolah</h1><p className="mt-2 text-sm text-[#64748b]">Perbarui informasi yang digunakan pada halaman publik sekolah.</p></header>
    <Toast toast={toast} onClose={() => setToast(null)} />
    {loading ? <div className="border border-[#cbd5e1] bg-white p-10 text-center text-sm text-[#64748b]">Memuat profil...</div> : <form onSubmit={save} className="border border-[#cbd5e1] bg-white p-5 shadow-sm sm:p-7">
      <div className="grid gap-5 sm:grid-cols-2">{fields.map((field) => <label key={field.name} className={`block ${field.area ? 'sm:col-span-2' : ''}`}><span className="mb-1.5 block text-sm font-semibold text-[#334155]">{field.label}{field.required && <span className="ml-1 text-rose-600">*</span>}</span>{field.area ? <textarea required={field.required} rows={field.name === 'mission' ? 5 : 3} value={form[field.name] || ''} onChange={(event) => setForm({ ...form, [field.name]: event.target.value })} className="w-full border border-[#cbd5e1] px-3 py-2.5 text-sm outline-none focus:border-[#2563eb]" /> : <input required={field.required} type={'type' in field ? field.type : 'text'} value={form[field.name] || ''} onChange={(event) => setForm({ ...form, [field.name]: event.target.value })} className="w-full border border-[#cbd5e1] px-3 py-2.5 text-sm outline-none focus:border-[#2563eb]" />}{'hint' in field && <span className="mt-1 block text-xs text-[#64748b]">{field.hint}</span>}{field.name === 'publicPhone' && form.publicPhone && !normalizeIndonesianPhone(form.publicPhone) && <span className="mt-1 block text-xs font-semibold text-rose-700">Format nomor belum valid.</span>}</label>)}
        <ImageUploadField label="Logo sekolah" value={form.logoPath || ''} onChange={(logoPath) => setForm({ ...form, logoPath })} />
        <ImageUploadField label="Foto sampul" value={form.coverPath || ''} onChange={(coverPath) => setForm({ ...form, coverPath })} />
      </div>
      <div className="mt-6 flex justify-end border-t border-[#e2e8f0] pt-5"><button disabled={saving} className="bg-[#2563eb] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#1d4ed8] disabled:opacity-60">{saving ? 'Menyimpan...' : 'Simpan perubahan'}</button></div>
    </form>}
  </div>;
}
