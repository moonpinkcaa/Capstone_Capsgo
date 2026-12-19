import { useRef, useState } from 'react';
import api from '../../lib/api';

export default function ImageUploadField({ label, value, onChange, hint }: { label: string; value: string; onChange: (path: string) => void; hint?: string }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  async function upload(file?: File) {
    if (!file) return;
    setError('');
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
      setError('Pilih gambar JPG, PNG, WEBP, atau GIF.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Ukuran gambar maksimal 5 MB.');
      return;
    }
    setUploading(true);
    try {
      const data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('File tidak dapat dibaca.'));
        reader.onerror = () => reject(new Error('File tidak dapat dibaca.'));
        reader.readAsDataURL(file);
      });
      const response = await api.post('/operator/uploads', { data, mimeType: file.type });
      onChange(response.data.imagePath);
    } catch (uploadError: any) {
      setError(uploadError.response?.data?.error || uploadError.message || 'Gambar gagal diunggah.');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  return <div><span className="mb-1.5 block text-sm font-semibold text-[#334155]">{label}</span><div className="flex flex-col gap-3 border border-dashed border-[#cbd5e1] bg-[#f8fafc] p-3 sm:flex-row sm:items-center"><div className="flex h-24 w-32 shrink-0 items-center justify-center overflow-hidden bg-[#eff6ff]">{value ? <img src={value} alt="Pratinjau gambar" className="h-full w-full object-cover" /> : <span className="material-symbols-outlined text-3xl text-[#64748b]">image</span>}</div><div className="min-w-0 flex-1"><input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={(event) => void upload(event.target.files?.[0])} className="block w-full text-sm text-[#475569] file:mr-3 file:border-0 file:bg-[#2563eb] file:px-3 file:py-2 file:text-xs file:font-bold file:text-white hover:file:bg-[#1d4ed8]" /><p className="mt-2 text-xs text-[#64748b]">{uploading ? 'Mengunggah gambar...' : hint || 'JPG, PNG, WEBP, GIF · Maksimal 5 MB'}</p>{value && <button type="button" onClick={() => onChange('')} className="mt-2 text-xs font-bold text-rose-700">Hapus gambar</button>}{error && <p role="alert" className="mt-2 text-xs text-rose-700">{error}</p>}</div></div></div>;
}
