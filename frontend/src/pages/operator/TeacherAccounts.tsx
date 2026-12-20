import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import api from '../../lib/api';
import ConfirmDialog from '../../components/operator/ConfirmDialog';
import { Toast } from '../../components/operator/Toast';
import type { ToastMessage } from '../../components/operator/Toast';
import { formatTeacherType, teacherTypeBadgeClass, type TeacherType } from '../../lib/teacherRole';

type TeacherAccount = {
  id: number;
  name: string;
  email: string;
  username: string;
  teacherType: TeacherType;
  isActive: boolean;
  lastLoginAt?: string;
};

export default function TeacherAccounts() {
  const [users, setUsers] = useState<TeacherAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TeacherAccount | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [resetLink, setResetLink] = useState<{ username: string; link: string; expiresAt: string } | null>(null);
  const [form, setForm] = useState({
    name: '',
    email: '',
    username: '',
    password: '',
    teacherType: 'wali_kelas' as TeacherType,
  });

  async function loadUsers() {
    setLoading(true);
    try { const response = await api.get('/operator/users'); setUsers(response.data); }
    catch { setMessage('Daftar akun Guru gagal dimuat.'); }
    finally { setLoading(false); }
  }

  useEffect(() => { void loadUsers(); }, []);

  const filteredUsers = users.filter((user) => [user.name, user.email, user.username, formatTeacherType(user.teacherType)].some((value) => value.toLocaleLowerCase().includes(search.toLocaleLowerCase())));

  async function createUser(event: FormEvent) {
    event.preventDefault();
    setCreating(true);
    setMessage('');
    try {
      await api.post('/operator/users', form);
      setForm({ name: '', email: '', username: '', password: '', teacherType: 'wali_kelas' });
      setFormOpen(false);
      setToast({ id: Date.now(), title: 'Akun Guru dibuat', message: 'Akun dan peran guru berhasil ditambahkan.', type: 'success' });
      await loadUsers();
    } catch (error: any) {
      setToast({ id: Date.now(), title: 'Gagal membuat akun', message: error.response?.data?.error || 'Periksa email, username, dan kata sandi.', type: 'error' });
    } finally { setCreating(false); }
  }

  async function issueResetLink(user: TeacherAccount) {
    try {
      const response = await api.post(`/operator/users/${user.id}/reset-link`);
      setResetLink({ username: user.username, link: response.data.link, expiresAt: response.data.expiresAt });
    } catch (error: any) {
      setToast({ id: Date.now(), title: 'Gagal membuat tautan', message: error.response?.data?.error || 'Coba lagi.', type: 'error' });
    }
  }

  async function toggleUser(user: TeacherAccount) {
    try {
      await api.patch(`/operator/users/${user.id}/toggle`);
      setUsers((current) => current.map((item) => item.id === user.id ? { ...item, isActive: !item.isActive } : item));
      setToast({ id: Date.now(), title: 'Status akun diperbarui', message: `Akun ${user.name} ${user.isActive ? 'dinonaktifkan' : 'diaktifkan'}.`, type: 'success' });
    } catch { setToast({ id: Date.now(), title: 'Gagal memperbarui', message: 'Status akun gagal diperbarui.', type: 'error' }); }
  }

  async function changeTeacherType(user: TeacherAccount, nextType: TeacherType) {
    if (user.teacherType === nextType) return;
    try {
      await api.patch(`/operator/users/${user.id}/teacher-type`, { teacherType: nextType });
      setUsers((current) => current.map((item) => item.id === user.id ? { ...item, teacherType: nextType } : item));
      setToast({
        id: Date.now(),
        title: 'Peran guru diperbarui',
        message: `${user.name} ditandai sebagai ${formatTeacherType(nextType)}.`,
        type: 'success',
      });
    } catch {
      setToast({ id: Date.now(), title: 'Gagal memperbarui peran', message: 'Peran guru gagal diubah.', type: 'error' });
    }
  }

  async function deleteUser() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/operator/users/${deleteTarget.id}`);
      setUsers((current) => current.filter((user) => user.id !== deleteTarget.id));
      setToast({ id: Date.now(), title: 'Akun Guru dihapus', message: `Akun ${deleteTarget.name} berhasil dihapus.`, type: 'success' });
      setDeleteTarget(null);
    } catch (error: any) {
      setToast({ id: Date.now(), title: 'Gagal menghapus akun', message: error.response?.data?.error || 'Silakan coba lagi.', type: 'error' });
    } finally {
      setDeleting(false);
    }
  }

  return <div className="mx-auto max-w-7xl space-y-6"><Toast toast={toast} onClose={() => setToast(null)} />{deleteTarget && <ConfirmDialog title="Hapus akun Guru?" message={`Akun ${deleteTarget.name} akan dihapus permanen dan tidak dapat digunakan untuk masuk lagi.`} busy={deleting} onCancel={() => setDeleteTarget(null)} onConfirm={() => void deleteUser()} />}<header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-[#a66b05]">Portal Operator</p><h1 className="mt-2 font-display text-3xl font-bold text-[#1e3a8a]">Akun Guru</h1><p className="mt-2 text-sm text-[#64748b]">Buat akun masuk Guru, tandai sebagai Wali Kelas atau Guru Mata Pelajaran, dan atur status aktifnya.</p></div><button onClick={() => setFormOpen((open) => !open)} className="bg-[#2563eb] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#1d4ed8]">{formOpen ? 'Tutup formulir' : 'Buat akun Guru'}</button></header>{message && <div role="status" className="border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800">{message}</div>}{formOpen && <form onSubmit={createUser} className="grid gap-4 border border-[#cbd5e1] bg-white p-5 shadow-sm sm:grid-cols-2"><label className="text-sm font-semibold text-[#334155]">Nama lengkap<input required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} className="mt-1.5 w-full border border-[#cbd5e1] px-3 py-2.5 font-normal outline-none focus:border-[#2563eb]" /></label><label className="text-sm font-semibold text-[#334155]">Email<input required type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} className="mt-1.5 w-full border border-[#cbd5e1] px-3 py-2.5 font-normal outline-none focus:border-[#2563eb]" /></label><label className="text-sm font-semibold text-[#334155]">Username<input required minLength={3} value={form.username} onChange={(event) => setForm({ ...form, username: event.target.value })} className="mt-1.5 w-full border border-[#cbd5e1] px-3 py-2.5 font-normal outline-none focus:border-[#2563eb]" /></label><label className="text-sm font-semibold text-[#334155]">Kata sandi awal<input required minLength={6} type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} className="mt-1.5 w-full border border-[#cbd5e1] px-3 py-2.5 font-normal outline-none focus:border-[#2563eb]" /><span className="mt-1 block text-xs font-normal text-[#64748b]">Minimal 6 karakter. Sampaikan kata sandi awal dengan aman kepada Guru.</span></label><div className="sm:col-span-2"><span className="block text-sm font-semibold text-[#334155]">Peran Guru</span><div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">{(['wali_kelas', 'guru_mapel'] as TeacherType[]).map((type) => <label key={type} className={`flex cursor-pointer items-center gap-3 border p-3 transition ${form.teacherType === type ? 'border-[#2563eb] bg-[#eff6ff]' : 'border-[#cbd5e1] hover:bg-[#f8fafc]'}`}><input type="radio" name="teacherType" checked={form.teacherType === type} onChange={() => setForm({ ...form, teacherType: type })} className="h-4 w-4 accent-[#2563eb]" /><span><strong className="block text-sm text-[#1e3a8a]">{formatTeacherType(type)}</strong><span className="text-xs text-[#64748b]">{type === 'wali_kelas' ? 'Mengampu dan membina satu kelas tertentu.' : 'Mengajar mata pelajaran di satu atau beberapa kelas.'}</span></span></label>)}</div></div><div className="flex justify-end sm:col-span-2"><button disabled={creating} className="bg-[#2563eb] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#1d4ed8] disabled:opacity-60">{creating ? 'Membuat...' : 'Simpan akun'}</button></div></form>}<section className="overflow-hidden border border-[#cbd5e1] bg-white shadow-sm"><div className="flex flex-col gap-3 border-b border-[#e2e8f0] p-4 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="font-display font-bold text-[#1e3a8a]">Daftar akun Guru</h2><p className="mt-1 text-xs text-[#64748b]">{filteredUsers.length} dari {users.length} akun</p></div><label className="relative block sm:w-72"><span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-lg text-[#64748b]">search</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari nama, username, peran..." className="w-full border border-[#cbd5e1] py-2.5 pl-10 pr-3 text-sm outline-none focus:border-[#2563eb]" /></label></div>{loading ? <p className="p-10 text-center text-sm text-[#64748b]">Memuat data...</p> : filteredUsers.length === 0 ? <p className="p-10 text-center text-sm text-[#64748b]">{search ? 'Tidak ada akun yang cocok dengan pencarian.' : 'Belum ada akun Guru.'}</p> : <div className="overflow-x-auto"><table className="w-full min-w-[780px] text-left text-sm"><thead className="bg-[#f8fafc] text-xs uppercase tracking-wide text-[#64748b]"><tr><th className="px-4 py-3">Nama</th><th className="px-4 py-3">Username</th><th className="px-4 py-3">Email</th><th className="px-4 py-3">Peran Guru</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Aksi</th></tr></thead><tbody className="divide-y divide-[#e2e8f0]">{filteredUsers.map((user) => <tr key={user.id}><td className="px-4 py-3 font-semibold text-[#1e3a8a]">{user.name}</td><td className="px-4 py-3 text-[#475569]">{user.username}</td><td className="px-4 py-3 text-[#475569]">{user.email}</td><td className="px-4 py-3"><select aria-label={`Peran ${user.name}`} value={user.teacherType || 'wali_kelas'} onChange={(event) => void changeTeacherType(user, event.target.value as TeacherType)} className={`rounded px-2.5 py-1 text-xs font-bold outline-none ${teacherTypeBadgeClass(user.teacherType)}`}><option value="wali_kelas">Wali Kelas</option><option value="guru_mapel">Guru Mata Pelajaran</option></select></td><td className="px-4 py-3"><span className={`px-2.5 py-1 text-[11px] font-bold ${user.isActive ? 'bg-[#dbeafe] text-[#1d4ed8]' : 'bg-[#f1f5f9] text-[#64748b]'}`}>{user.isActive ? 'Aktif' : 'Nonaktif'}</span></td><td className="px-4 py-3 text-right"><div className="flex justify-end gap-3"><button onClick={() => void issueResetLink(user)} title="Buat tautan sekali pakai untuk Guru yang lupa kata sandi" className="text-xs font-bold text-[#475569]">Tautan reset</button><button onClick={() => void toggleUser(user)} className="text-xs font-bold text-[#2563eb]">{user.isActive ? 'Nonaktifkan' : 'Aktifkan'}</button><button onClick={() => setDeleteTarget(user)} className="text-xs font-bold text-rose-700">Hapus</button></div></td></tr>)}</tbody></table></div>}</section>{resetLink && <div className="fixed inset-0 z-[195] flex items-center justify-center bg-[#0f172a]/55 p-4 backdrop-blur-[2px]"><section role="dialog" aria-modal="true" aria-labelledby="reset-link-title" className="w-full max-w-lg bg-white p-6 shadow-2xl"><h2 id="reset-link-title" className="font-display text-xl font-bold text-[#1e3a8a]">Tautan reset untuk {resetLink.username}</h2><p className="mt-2 text-sm text-[#64748b]">Sekali pakai, berlaku sampai {new Date(resetLink.expiresAt).toLocaleString('id-ID')}. Serahkan langsung kepada Guru yang bersangkutan.</p><textarea readOnly rows={3} value={resetLink.link} onFocus={(event) => event.currentTarget.select()} className="mt-4 w-full break-all border border-[#cbd5e1] bg-[#f8fafc] p-3 font-mono text-xs" /><div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><button onClick={() => setResetLink(null)} className="border border-[#cbd5e1] px-4 py-2.5 text-sm font-bold text-[#475569] hover:bg-[#f8fafc]">Tutup</button><button onClick={() => { void navigator.clipboard?.writeText(resetLink.link).then(() => setToast({ id: Date.now(), title: 'Tautan disalin', message: 'Serahkan langsung kepada Guru.', type: 'success' })); }} className="bg-[#2563eb] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#1d4ed8]">Salin tautan</button></div></section></div>}</div>;
}
