import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { validateStrongPassword } from '../../lib/password';

type TokenInfo = { name: string; username: string; email: string; role: 'operator' | 'guru'; expiresAt: string };

/**
 * Halaman atur ulang kata sandi lewat tautan sekali pakai.
 * Sengaja tidak ditautkan dari halaman login/menu publik: hanya dapat dibuka dari tautan
 * yang diterbitkan pihak berwenang (CLI server sekolah atau Operator lain).
 */
export default function AccountRecovery() {
  const [token] = useState(() => new URLSearchParams(window.location.hash.slice(1)).get('token') || '');
  const [info, setInfo] = useState<TokenInfo | null>(null);
  const [checking, setChecking] = useState(true);
  const [invalid, setInvalid] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    // Hapus token dari address bar agar tidak tersimpan di riwayat/tangkapan layar.
    if (window.location.hash) window.history.replaceState(null, '', window.location.pathname);
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    if (!token) {
      setInvalid('Tautan pemulihan tidak lengkap. Pastikan Anda membuka tautan persis seperti yang diberikan.');
      setChecking(false);
    } else {
      // axios langsung (bukan instance api) agar tidak ada header Authorization / redirect 401.
      axios.post('/api/auth/recovery/verify', { token })
        .then((response) => setInfo(response.data))
        .catch((err) => setInvalid(err.response?.data?.error || 'Tautan pemulihan tidak dapat diverifikasi.'))
        .finally(() => setChecking(false));
    }
    return () => { meta.remove(); };
  }, [token]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    const rule = validateStrongPassword(password);
    if (rule) return setError(rule);
    if (password !== confirm) return setError('Konfirmasi kata sandi tidak sama.');
    setSaving(true);
    try {
      await axios.post('/api/auth/recovery/reset', { token, newPassword: password });
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      setDone(true);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Kata sandi gagal disimpan. Coba lagi.');
    } finally {
      setSaving(false);
    }
  }

  const strength = validateStrongPassword(password);

  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#f4f7fb] px-4 py-10">
      <section className="w-full max-w-md border border-[#cbd5e1] bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-center gap-3">
          <img src="/logo-sekolah.png" alt="" className="h-10 w-10 object-contain" />
          <div>
            <p className="font-display text-sm font-bold text-[#1e3a8a]">CAPSGO</p>
            <p className="text-xs text-[#64748b]">Pemulihan akun internal</p>
          </div>
        </div>

        {checking ? (
          <p className="mt-8 text-center text-sm text-[#64748b]">Memeriksa tautan...</p>
        ) : invalid ? (
          <div className="mt-6">
            <div className="flex h-12 w-12 items-center justify-center bg-[#ffeded] text-[#a44242]"><span className="material-symbols-outlined">link_off</span></div>
            <h1 className="mt-4 font-display text-xl font-bold text-[#1e3a8a]">Tautan tidak dapat digunakan</h1>
            <p className="mt-2 text-sm leading-6 text-[#64748b]">{invalid}</p>
            <p className="mt-3 text-xs leading-5 text-[#64748b]">Tautan pemulihan hanya berlaku 30 menit dan sekali pakai. Hubungi Operator sekolah atau pengelola server untuk mendapatkan tautan baru.</p>
            <Link to="/masuk" className="mt-6 inline-flex items-center gap-1.5 text-sm font-bold text-[#2563eb] hover:underline"><span className="material-symbols-outlined text-base">arrow_back</span>Kembali ke halaman masuk</Link>
          </div>
        ) : done ? (
          <div className="mt-6">
            <div className="flex h-12 w-12 items-center justify-center bg-[#dbeafe] text-[#2563eb]"><span className="material-symbols-outlined">verified_user</span></div>
            <h1 className="mt-4 font-display text-xl font-bold text-[#1e3a8a]">Kata sandi berhasil diatur</h1>
            <p className="mt-2 text-sm leading-6 text-[#64748b]">Semua sesi lama pada akun <strong>{info?.username}</strong> telah dikeluarkan. Silakan masuk sebagai <strong>{info?.role === 'operator' ? 'Operator' : 'Guru'}</strong> dengan kata sandi baru.</p>
            <Link to="/masuk" className="mt-6 inline-flex w-full items-center justify-center gap-2 bg-[#2563eb] px-5 py-3 text-sm font-bold text-white hover:bg-[#1d4ed8]">Masuk sekarang</Link>
          </div>
        ) : info && (
          <form onSubmit={submit} className="mt-6" noValidate>
            <h1 className="font-display text-xl font-bold text-[#1e3a8a]">Atur kata sandi baru</h1>
            <div className="mt-4 border border-[#e2e8f0] bg-[#f8fafc] p-3 text-sm">
              <p className="font-semibold text-[#334155]">{info.name}</p>
              <p className="text-xs text-[#64748b]">{info.username} · {info.email} · {info.role === 'operator' ? 'Operator' : 'Guru'}</p>
              <p className="mt-1 text-[11px] text-[#a66b05]">Tautan berlaku sampai {new Date(info.expiresAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}.</p>
            </div>
            <label className="mt-5 block text-sm font-semibold text-[#334155]">Kata sandi baru
              <input type={show ? 'text' : 'password'} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} className="mt-1.5 w-full border border-[#cbd5e1] px-3 py-2.5 text-sm outline-none focus:border-[#2563eb]" />
            </label>
            <p className={`mt-1 text-xs ${password && strength ? 'text-rose-700' : 'text-[#64748b]'}`}>{password && strength ? strength : 'Minimal 8 karakter, berisi huruf dan angka.'}</p>
            <label className="mt-4 block text-sm font-semibold text-[#334155]">Ulangi kata sandi baru
              <input type={show ? 'text' : 'password'} autoComplete="new-password" value={confirm} onChange={(event) => setConfirm(event.target.value)} className="mt-1.5 w-full border border-[#cbd5e1] px-3 py-2.5 text-sm outline-none focus:border-[#2563eb]" />
            </label>
            <label className="mt-3 inline-flex items-center gap-2 text-xs text-[#475569]"><input type="checkbox" checked={show} onChange={(event) => setShow(event.target.checked)} />Tampilkan kata sandi</label>
            {error && <p role="alert" className="mt-4 border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">{error}</p>}
            <button disabled={saving} className="mt-6 w-full bg-[#2563eb] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#1d4ed8] disabled:opacity-60">{saving ? 'Menyimpan...' : 'Simpan kata sandi'}</button>
          </form>
        )}
      </section>
    </main>
  );
}
