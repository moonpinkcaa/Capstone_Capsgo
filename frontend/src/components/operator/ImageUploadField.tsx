import { useRef, useState } from 'react';
import api from '../../lib/api';

const MAX_UPLOAD_BYTES = 3 * 1024 * 1024; // harus sama dengan batas backend (fungsi Vercel maks 4,5 MB)
const MAX_DIMENSION = 1920;

function readAsDataUrl(file: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('File tidak dapat dibaca.'));
    reader.onerror = () => reject(new Error('File tidak dapat dibaca.'));
    reader.readAsDataURL(file);
  });
}

// Foto besar (mis. dari kamera ponsel) diperkecil & dikompres di browser agar muat di batas unggah.
async function compressImage(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_DIMENSION / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  for (const quality of [0.85, 0.75, 0.6, 0.45]) {
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
    if (blob && blob.size <= MAX_UPLOAD_BYTES) return blob;
  }
  throw new Error('Gambar terlalu besar walau sudah dikompres. Gunakan gambar yang lebih kecil.');
}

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
    if (file.size > 20 * 1024 * 1024) {
      setError('Ukuran gambar maksimal 20 MB.');
      return;
    }
    if (file.type === 'image/gif' && file.size > MAX_UPLOAD_BYTES) {
      setError('Ukuran GIF maksimal 3 MB.');
      return;
    }
    setUploading(true);
    try {
      const upload = file.size > MAX_UPLOAD_BYTES ? await compressImage(file) : file;
      const data = await readAsDataUrl(upload);
      const response = await api.post('/operator/uploads', { data, mimeType: upload.type || file.type });
      onChange(response.data.imagePath);
    } catch (uploadError: any) {
      setError(uploadError.response?.data?.error || uploadError.message || 'Gambar gagal diunggah.');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  return <div><span className="mb-1.5 block text-sm font-semibold text-[#334155]">{label}</span><div className="flex flex-col gap-3 border border-dashed border-[#cbd5e1] bg-[#f8fafc] p-3 sm:flex-row sm:items-center"><div className="flex h-24 w-32 shrink-0 items-center justify-center overflow-hidden bg-[#eff6ff]">{value ? <img src={value} alt="Pratinjau gambar" className="h-full w-full object-cover" /> : <span className="material-symbols-outlined text-3xl text-[#64748b]">image</span>}</div><div className="min-w-0 flex-1"><input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={(event) => void upload(event.target.files?.[0])} className="block w-full text-sm text-[#475569] file:mr-3 file:border-0 file:bg-[#2563eb] file:px-3 file:py-2 file:text-xs file:font-bold file:text-white hover:file:bg-[#1d4ed8]" /><p className="mt-2 text-xs text-[#64748b]">{uploading ? 'Mengunggah gambar...' : hint || 'JPG, PNG, WEBP, GIF · Foto besar otomatis dikompres'}</p>{value && <button type="button" onClick={() => onChange('')} className="mt-2 text-xs font-bold text-rose-700">Hapus gambar</button>}{error && <p role="alert" className="mt-2 text-xs text-rose-700">{error}</p>}</div></div></div>;
}
