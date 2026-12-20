import { useEffect, useState, type FormEvent } from 'react';
import api from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { Toast } from '../../components/operator/Toast';
import type { ToastMessage } from '../../components/operator/Toast';
import ChangePasswordDialog from '../../components/ChangePasswordDialog';
import { validateStrongPassword } from '../../lib/password';

type OperatorAccount = { id: number; name: string; email: string; username: string; isActive: boolean; lastLoginAt?: string | null; passwordChangedAt?: string | null; createdAt: string };
type AuditLog = { id: number; action: string; actorLabel?: string | null; targetLabel?: string | null; detail?: string | null; ipAddress?: string | null; createdAt: string };
type PendingAction = { kind: 'reset' | 'toggle'; target: OperatorAccount };

const actionLabels: Record<string, string> = {
  login_failed: 'Percobaan masuk gagal',
  password_changed: 'Kata sandi diganti',
  password_recovered: 'Kata sandi dipulihkan',
  reset_link_issued: 'Tautan pemulihan diterbitkan',
  operator_created: 'Operator dibuat',
  operator_activated: 'Operator diaktifkan',
  operator_deactivated: 'Operator dinonaktifkan',
};

function formatDateTime(value?: string | null) {
  return value ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value)) : '—';
}

const emptyForm = { name: '', email: '', username: '', password: '', confirm: '', confirmPassword: '' };

export default function OperatorAccounts() {
  const { user } = useAuth();
  const [operators, setOperators] = useState<OperatorAccount[]>([]);
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState('');
  const [creating, setCreating] = useState(false);
  const [pending, setPending] = useState<PendingAction | null>(null);
  const [pendingPassword, setPendingPassword] = useState('');
  const [pendingError, setPendingError] = useState('');
  const [processing, setProcessing] = useState(false);
  const [issuedLink, setIssuedLink] = useState<{ username: string; link: string; expiresAt: string } | null>(null);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const notify = (title: string, message: string, type: ToastMessage['type'] = 'success') => setToast({ id: Date.now(), title, message, type });

  async function load() {
    setLoading(true);
    try {
      const [operatorResponse, logResponse] = await Promise.all([api.get('/operator/operators'), api.get('/operator/account-audit-logs')]);
      setOperators(operatorResponse.data);
      setLogs(logResponse.data);
    } catch (error: any) {
      notify('Gagal memuat akun Operator', error.response?.data?.error || 'Periksa koneksi backend.', 'error');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  const activeCount = operators.filter((item) => item.isActive).length;

  async function createOperator(event: FormEvent) {
    event.preventDefault();
    setFormError('');
    if (!form.name.trim() || !form.email.trim() || form.username.trim().length < 3) return setFormError('Nama, email, dan username (min. 3 karakter) wajib diisi.');
    if (!/^[a-zA-Z0-9_.]+$/.test(form.username.trim())) return setFormError('Username hanya boleh huruf, angka, titik, dan garis bawah.');
    const rule = validateStrongPassword(form.password);
    if (rule) return setFormError(rule);
    if (form.password !== form.confirm) return setFormError('Konfirmasi kata sandi Operator baru tidak sama.');
    if (!form.confirmPassword) return setFormError('Masukkan kata sandi Anda sendiri untuk konfirmasi.');
    setCreating(true);
    try {
      await api.post('/operator/operators', { name: form.name, email: form.email, username: form.username, password: form.password, confirmPassword: form.confirmPassword });
      setForm(emptyForm);
      setFormOpen(false);
      notify('Operator baru dibuat', 'Serahkan username dan kata sandi awal secara langsung, lalu minta pemiliknya segera mengganti kata sandi.');
      await load();
    } catch (error: any) {
      setFormError(error.response?.data?.error || 'Gagal membuat akun Operator.');
    } finally {
      setCreating(false);
    }
  }

  async function runPending(event: FormEvent) {
    event.preventDefault();
    if (!pending) return;
    if (!pendingPassword) return setPendingError('Masukkan kata sandi Anda untuk konfirmasi.');
    setProcessing(true);
    setPendingError('');
    try {
      if (pending.kind === 'reset') {
        const response = await api.post(`/operator/operators/${pending.target.id}/reset-link`, { confirmPassword: pendingPassword });
        setIssuedLink({ username: pending.target.username, link: response.data.link, expiresAt: response.data.expiresAt });
      } else {
        const response = await api.patch(`/operator/operators/${pending.target.id}/toggle`, { confirmPassword: pendingPassword });
        notify(response.data.isActive ? 'Operator diaktifkan' : 'Operator dinonaktifkan', `Akun ${pending.target.username} berhasil diperbarui.`);
      }
      setPending(null);
      setPendingPassword('');
      await load();
    } catch (error: any) {
      setPendingError(error.response?.data?.error || 'Tindakan gagal diproses.');
    } finally {
      setProcessing(false);
    }
  }

  async function copyLink() {
    if (!issuedLink) return;
    try {
      await navigator.clipboard.writeText(issuedLink.link);
      notify('Tautan disalin', 'Serahkan langsung kepada pemilik akun.');
    } catch {
      notify('Gagal menyalin', 'Salin tautan secara manual.', 'error');
    }
  }

  const input = 'mt-1.5 w-full border border-[#cbd5e1] px-3 py-2.5 text-sm outline-none focus:border-[#2563eb]';

  return <div className="mx-auto max-w-6xl space-y-6">
    <Toast toast={toast} onClose={() => setToast(null)} />
    <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        <p className="text-xs font-bold uppercase tracking-[.18em] text-[#a66b05]">Portal Operator</p>
        <h1 className="mt-2 font-display text-3xl font-bold text-[#1e3a8a]">Akun Operator & Keamanan</h1>
        <p className="mt-2 max-w-2xl text-sm text-[#64748b]">Kelola akun Operator sekolah dan pemulihan akses. Fitur ini hanya tersedia di dalam portal, tidak di halaman publik.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button onClick={() => setPasswordOpen(true)} className="inline-flex items-center gap-1.5 border border-[#cbd5e1] bg-white px-4 py-2.5 text-sm font-bold text-[#334155] hover:bg-[#f8fafc]"><span className="material-symbols-outlined text-lg">key</span>Ganti kata sandi saya</button>
        <button onClick={() => { setFormOpen((value) => !value); setFormError(''); }} className="inline-flex items-center gap-1.5 bg-[#2563eb] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#1d4ed8]"><span className="material-symbols-outlined text-lg">person_add</span>Tambah Operator</button>
      </div>
    </header>

    {!loading && activeCount < 2 && <section className="flex gap-3 border border-[#eadfbd] bg-[#fff9e9] p-4"><span className="material-symbols-outlined text-[#a66b05]">warning</span><div><h2 className="font-bold text-[#614b1d]">Sekolah hanya memiliki {activeCount} Operator aktif</h2><p className="mt-1 text-sm leading-6 text-[#786744]">Disarankan minimal 2 Operator aktif (mis. Operator utama dan Kepala Sekolah/Tata Usaha). Bila satu Operator lupa kata sandi, Operator lain dapat menerbitkan tautan pemulihan dari halaman ini.</p></div></section>}

    {formOpen && <form onSubmit={createOperator} noValidate className="border border-[#cbd5e1] bg-white p-5 shadow-sm sm:p-6">
      <h2 className="font-display text-lg font-bold text-[#1e3a8a]">Tambah akun Operator</h2>
      <p className="mt-1 text-xs text-[#64748b]">Hanya untuk petugas yang mendapat penugasan resmi dari sekolah.</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-semibold text-[#334155]">Nama lengkap<input value={form.name} maxLength={150} onChange={(event) => setForm({ ...form, name: event.target.value })} className={input} /></label>
        <label className="text-sm font-semibold text-[#334155]">Email resmi<input type="email" value={form.email} maxLength={100} onChange={(event) => setForm({ ...form, email: event.target.value })} className={input} /></label>
        <label className="text-sm font-semibold text-[#334155]">Username<input value={form.username} maxLength={50} autoComplete="off" onChange={(event) => setForm({ ...form, username: event.target.value })} className={input} /></label>
        <div />
        <label className="text-sm font-semibold text-[#334155]">Kata sandi awal<input type="password" autoComplete="new-password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} className={input} /><span className="mt-1 block text-xs font-normal text-[#64748b]">Minimal 8 karakter, berisi huruf dan angka.</span></label>
        <label className="text-sm font-semibold text-[#334155]">Ulangi kata sandi awal<input type="password" autoComplete="new-password" value={form.confirm} onChange={(event) => setForm({ ...form, confirm: event.target.value })} className={input} /></label>
        <label className="text-sm font-semibold text-[#334155] sm:col-span-2">Kata sandi Anda (konfirmasi identitas)<input type="password" autoComplete="current-password" value={form.confirmPassword} onChange={(event) => setForm({ ...form, confirmPassword: event.target.value })} className={`${input} sm:max-w-sm`} /></label>
      </div>
      {formError && <p role="alert" className="mt-4 border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">{formError}</p>}
      <div className="mt-5 flex flex-col-reverse gap-2 border-t border-[#e2e8f0] pt-4 sm:flex-row sm:justify-end">
        <button type="button" onClick={() => { setFormOpen(false); setForm(emptyForm); }} className="border border-[#cbd5e1] px-4 py-2.5 text-sm font-bold text-[#475569] hover:bg-[#f8fafc]">Batal</button>
        <button disabled={creating} className="bg-[#2563eb] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#1d4ed8] disabled:opacity-60">{creating ? 'Menyimpan...' : 'Buat akun Operator'}</button>
      </div>
    </form>}

    <section className="overflow-hidden border border-[#cbd5e1] bg-white shadow-sm">
      <header className="border-b border-[#e2e8f0] p-5"><h2 className="font-display text-lg font-bold text-[#1e3a8a]">Daftar Operator</h2></header>
      {loading ? <p className="p-8 text-center text-sm text-[#64748b]">Memuat...</p> : <div className="divide-y divide-[#e2e8f0]">
        {operators.map((item) => {
          const self = item.id === user?.id;
          return <div key={item.id} className="flex flex-col gap-3 p-5 md:flex-row md:items-center">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2"><strong className="text-[#1e3a8a]">{item.name}</strong>{self && <span className="bg-[#dbeafe] px-2 py-0.5 text-[11px] font-bold text-[#1d4ed8]">Anda</span>}<span className={`px-2 py-0.5 text-[11px] font-bold ${item.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-[#f1f5f9] text-[#64748b]'}`}>{item.isActive ? 'Aktif' : 'Nonaktif'}</span></div>
              <p className="mt-1 break-all text-xs text-[#64748b]">{item.username} · {item.email}</p>
              <p className="mt-1 text-xs text-[#64748b]">Login terakhir: {formatDateTime(item.lastLoginAt)} · Kata sandi diganti: {formatDateTime(item.passwordChangedAt)}</p>
            </div>
            {!self && <div className="flex flex-wrap gap-2">
              <button onClick={() => { setPending({ kind: 'reset', target: item }); setPendingError(''); setPendingPassword(''); }} className="inline-flex items-center gap-1 border border-blue-200 bg-[#eff6ff] px-3 py-2 text-xs font-bold text-[#1d4ed8] hover:bg-[#dbeafe]"><span className="material-symbols-outlined text-base">lock_reset</span>Buat tautan pemulihan</button>
              <button onClick={() => { setPending({ kind: 'toggle', target: item }); setPendingError(''); setPendingPassword(''); }} className="border border-[#cbd5e1] px-3 py-2 text-xs font-bold text-[#475569] hover:bg-[#f8fafc]">{item.isActive ? 'Nonaktifkan' : 'Aktifkan'}</button>
            </div>}
          </div>;
        })}
      </div>}
    </section>

    <section className="overflow-hidden border border-[#cbd5e1] bg-white shadow-sm">
      <header className="border-b border-[#e2e8f0] p-5"><h2 className="font-display text-lg font-bold text-[#1e3a8a]">Log keamanan akun</h2><p className="mt-1 text-xs text-[#64748b]">50 aktivitas terakhir terkait akun Operator dan pemulihan kata sandi.</p></header>
      {logs.length === 0 ? <p className="p-6 text-sm text-[#64748b]">Belum ada aktivitas.</p> : <div className="overflow-x-auto"><table className="w-full min-w-[640px] text-left text-sm"><thead className="bg-[#f8fafc] text-xs uppercase tracking-wide text-[#64748b]"><tr><th className="px-4 py-3">Waktu</th><th className="px-4 py-3">Aktivitas</th><th className="px-4 py-3">Oleh</th><th className="px-4 py-3">Akun</th><th className="px-4 py-3">IP</th></tr></thead><tbody className="divide-y divide-[#e2e8f0]">{logs.map((log) => <tr key={log.id}><td className="whitespace-nowrap px-4 py-2.5 text-xs text-[#475569]">{formatDateTime(log.createdAt)}</td><td className={`px-4 py-2.5 text-xs font-semibold ${log.action === 'login_failed' ? 'text-rose-700' : 'text-[#334155]'}`}>{actionLabels[log.action] || log.action}{log.detail && <span className="block font-normal text-[#64748b]">{log.detail}</span>}</td><td className="px-4 py-2.5 text-xs text-[#475569]">{log.actorLabel || '—'}</td><td className="px-4 py-2.5 text-xs text-[#475569]">{log.targetLabel || '—'}</td><td className="px-4 py-2.5 text-xs text-[#64748b]">{log.ipAddress || '—'}</td></tr>)}</tbody></table></div>}
    </section>

    {pending && <div className="fixed inset-0 z-[190] flex items-center justify-center bg-[#0f172a]/55 p-4 backdrop-blur-[2px]" onMouseDown={(event) => { if (event.target === event.currentTarget && !processing) setPending(null); }}>
      <form onSubmit={runPending} noValidate role="dialog" aria-modal="true" aria-labelledby="pending-title" className="w-full max-w-md bg-white p-6 shadow-2xl">
        <h2 id="pending-title" className="font-display text-xl font-bold text-[#1e3a8a]">{pending.kind === 'reset' ? 'Buat tautan pemulihan?' : pending.target.isActive ? 'Nonaktifkan Operator?' : 'Aktifkan Operator?'}</h2>
        <p className="mt-2 text-sm leading-6 text-[#64748b]">{pending.kind === 'reset' ? <>Tautan sekali pakai (30 menit) untuk mengatur kata sandi baru akun <strong>{pending.target.username}</strong>. Pastikan Anda sudah memverifikasi identitas pemilik akun.</> : <>Akun <strong>{pending.target.username}</strong> akan {pending.target.isActive ? 'langsung kehilangan akses ke portal' : 'dapat masuk kembali'}.</>}</p>
        <label className="mt-4 block text-sm font-semibold text-[#334155]">Kata sandi Anda<input type="password" autoFocus autoComplete="current-password" value={pendingPassword} onChange={(event) => setPendingPassword(event.target.value)} className={input} /></label>
        {pendingError && <p role="alert" className="mt-3 border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">{pendingError}</p>}
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><button type="button" disabled={processing} onClick={() => setPending(null)} className="border border-[#cbd5e1] px-4 py-2.5 text-sm font-bold text-[#475569] hover:bg-[#f8fafc]">Batal</button><button disabled={processing} className="bg-[#2563eb] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#1d4ed8] disabled:opacity-60">{processing ? 'Memproses...' : 'Lanjutkan'}</button></div>
      </form>
    </div>}

    {issuedLink && <div className="fixed inset-0 z-[195] flex items-center justify-center bg-[#0f172a]/55 p-4 backdrop-blur-[2px]">
      <section role="dialog" aria-modal="true" aria-labelledby="link-title" className="w-full max-w-lg bg-white p-6 shadow-2xl">
        <h2 id="link-title" className="font-display text-xl font-bold text-[#1e3a8a]">Tautan pemulihan untuk {issuedLink.username}</h2>
        <p className="mt-2 text-sm text-[#64748b]">Berlaku sampai {formatDateTime(issuedLink.expiresAt)} dan hanya dapat dipakai sekali. Tautan ini tidak akan ditampilkan lagi.</p>
        <textarea readOnly value={issuedLink.link} rows={3} onFocus={(event) => event.currentTarget.select()} className="mt-4 w-full break-all border border-[#cbd5e1] bg-[#f8fafc] p-3 font-mono text-xs" />
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><button onClick={() => setIssuedLink(null)} className="border border-[#cbd5e1] px-4 py-2.5 text-sm font-bold text-[#475569] hover:bg-[#f8fafc]">Tutup</button><button onClick={() => void copyLink()} className="inline-flex items-center justify-center gap-1.5 bg-[#2563eb] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#1d4ed8]"><span className="material-symbols-outlined text-lg">content_copy</span>Salin tautan</button></div>
      </section>
    </div>}

    <ChangePasswordDialog open={passwordOpen} onClose={() => { setPasswordOpen(false); void load(); }} />
  </div>;
}
