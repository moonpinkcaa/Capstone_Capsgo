import { useState, type FormEvent } from 'react';
import api from '../lib/api';
import { validateStrongPassword } from '../lib/password';

/** Dialog ganti kata sandi untuk akun yang sedang login (Operator maupun Guru). */
export default function ChangePasswordDialog({ open, onClose, onChanged }: { open: boolean; onClose: () => void; onChanged?: () => void }) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);

  if (!open) return null;

  function close() {
    if (saving) return;
    setCurrent(''); setNext(''); setConfirm(''); setError(''); setSuccess(false);
    onClose();
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    if (!current) return setError('Masukkan kata sandi saat ini.');
    const rule = validateStrongPassword(next);
    if (rule) return setError(rule);
    if (next !== confirm) return setError('Konfirmasi kata sandi baru tidak sama.');
    setSaving(true);
    try {
      const response = await api.post('/auth/change-password', { currentPassword: current, newPassword: next });
      // Token baru menggantikan token lama yang kini tidak berlaku.
      localStorage.setItem('token', response.data.token);
      setSuccess(true);
      onChanged?.();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Kata sandi gagal diganti.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-[#0f172a]/55 p-4 backdrop-blur-[2px]" onMouseDown={(event) => { if (event.target === event.currentTarget) close(); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="change-password-title" className="w-full max-w-md bg-white p-6 text-[#0f172a] shadow-2xl">
        <h2 id="change-password-title" className="font-display text-xl font-bold text-[#1e3a8a]">Ganti kata sandi</h2>
        {success ? (
          <>
            <p className="mt-3 text-sm leading-6 text-[#475569]">Kata sandi berhasil diganti. Sesi di perangkat lain otomatis dikeluarkan.</p>
            <div className="mt-6 flex justify-end"><button type="button" onClick={close} className="bg-[#2563eb] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#1d4ed8]">Selesai</button></div>
          </>
        ) : (
          <form onSubmit={submit} noValidate>
            <label className="mt-4 block text-sm font-semibold text-[#334155]">Kata sandi saat ini
              <input type="password" autoComplete="current-password" value={current} onChange={(event) => setCurrent(event.target.value)} className="mt-1.5 w-full border border-[#cbd5e1] px-3 py-2.5 text-sm outline-none focus:border-[#2563eb]" />
            </label>
            <label className="mt-4 block text-sm font-semibold text-[#334155]">Kata sandi baru
              <input type="password" autoComplete="new-password" value={next} onChange={(event) => setNext(event.target.value)} className="mt-1.5 w-full border border-[#cbd5e1] px-3 py-2.5 text-sm outline-none focus:border-[#2563eb]" />
            </label>
            <p className="mt-1 text-xs text-[#64748b]">Minimal 8 karakter, berisi huruf dan angka.</p>
            <label className="mt-4 block text-sm font-semibold text-[#334155]">Ulangi kata sandi baru
              <input type="password" autoComplete="new-password" value={confirm} onChange={(event) => setConfirm(event.target.value)} className="mt-1.5 w-full border border-[#cbd5e1] px-3 py-2.5 text-sm outline-none focus:border-[#2563eb]" />
            </label>
            {error && <p role="alert" className="mt-4 border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">{error}</p>}
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button type="button" onClick={close} disabled={saving} className="border border-[#cbd5e1] px-4 py-2.5 text-sm font-bold text-[#475569] hover:bg-[#f8fafc] disabled:opacity-50">Batal</button>
              <button disabled={saving} className="bg-[#2563eb] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#1d4ed8] disabled:opacity-60">{saving ? 'Menyimpan...' : 'Simpan'}</button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
