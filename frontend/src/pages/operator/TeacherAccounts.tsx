import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import api from '../../lib/api';
import ConfirmDialog from '../../components/operator/ConfirmDialog';
import { Toast } from '../../components/operator/Toast';
import type { ToastMessage } from '../../components/operator/Toast';

type TeacherAccount = { id: number; name: string; email: string; username: string; isActive: boolean; lastLoginAt?: string };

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
  const [form, setForm] = useState({ name: '', email: '', username: '', password: '' });

  async function loadUsers() {
    setLoading(true);
    try { const response = await api.get('/operator/users'); setUsers(response.data); }
    catch { setMessage('Daftar akun Guru gagal dimuat.'); }
    finally { setLoading(false); }
  }

  useEffect(() => { void loadUsers(); }, []);

  const filteredUsers = users.filter((user) => [user.name, user.email, user.username].some((value) => value.toLocaleLowerCase().includes(search.toLocaleLowerCase())));

  async function createUser(event: FormEvent) {
    event.preventDefault();
    setCreating(true);
    setMessage('');
    try {
      await api.post('/operator/users', form);
      setForm({ name: '', email: '', username: '', password: '' });
      setFormOpen(false);
      setToast({ id: Date.now(), title: 'Akun Guru dibuat', message: 'Akun berhasil ditambahkan.', type: 'success' });
      await loadUsers();
    } catch (error: any) {
      setToast({ id: Date.now(), title: 'Gagal membuat akun', message: error.response?.data?.error || 'Periksa email, username, dan kata sandi.', type: 'error' });
    } finally { setCreating(false); }
  }

  async function toggleUser(user: TeacherAccount) {
    try {
      await api.patch(`/operator/users/${user.id}/toggle`);
      setUsers((current) => current.map((item) => item.id === user.id ? { ...item, isActive: !item.isActive } : item));
      setToast({ id: Date.now(), title: 'Status akun diperbarui', message: `Akun ${user.name} ${user.isActive ? 'dinonaktifkan' : 'diaktifkan'}.`, type: 'success' });
    } catch { setToast({ id: Date.now(), title: 'Gagal memperbarui', message: 'Status akun gagal diperbarui.', type: 'error' }); }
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

  return <div className="mx-auto max-w-7xl space-y-6"><Toast toast={toast} onClose={() => setToast(null)} />{deleteTarget && <ConfirmDialog title="Hapus akun Guru?" message={`Akun ${deleteTarget.name} akan dihapus permanen dan tidak dapat digunakan untuk masuk lagi.`} busy={deleting} onCancel={() => setDeleteTarget(null)} onConfirm={() => void deleteUser()} />}<header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-[#a66b05]">Portal Operator</p><h1 className="mt-2 font-display text-3xl font-bold text-[#173d32]">Akun Guru</h1><p className="mt-2 text-sm text-[#68736d]">Buat akun masuk Guru dan aktifkan/nonaktifkan aksesnya.</p></div><button onClick={() => setFormOpen((open) => !open)} className="bg-[#173d32] px-4 py-3 text-sm font-bold text-white">{formOpen ? 'Tutup formulir' : 'Buat akun Guru'}</button></header>{message && <div role="status" className="border border-[#d8e6d9] bg-[#eef7ee] px-4 py-3 text-sm text-[#285c38]">{message}</div>}{formOpen && <form onSubmit={createUser} className="grid gap-4 border border-[#dfe6df] bg-white p-5 shadow-sm sm:grid-cols-2"><label className="text-sm font-semibold text-[#36443c]">Nama lengkap<input required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} className="mt-1.5 w-full border border-[#dfe6df] px-3 py-2.5 font-normal outline-none focus:border-[#4169b2]" /></label><label className="text-sm font-semibold text-[#36443c]">Email<input required type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} className="mt-1.5 w-full border border-[#dfe6df] px-3 py-2.5 font-normal outline-none focus:border-[#4169b2]" /></label><label className="text-sm font-semibold text-[#36443c]">Username<input required minLength={3} value={form.username} onChange={(event) => setForm({ ...form, username: event.target.value })} className="mt-1.5 w-full border border-[#dfe6df] px-3 py-2.5 font-normal outline-none focus:border-[#4169b2]" /></label><label className="text-sm font-semibold text-[#36443c]">Kata sandi awal<input required minLength={6} type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} className="mt-1.5 w-full border border-[#dfe6df] px-3 py-2.5 font-normal outline-none focus:border-[#4169b2]" /><span className="mt-1 block text-xs font-normal text-[#87918b]">Minimal 6 karakter. Sampaikan kata sandi awal dengan aman kepada Guru.</span></label><div className="flex justify-end sm:col-span-2"><button disabled={creating} className="bg-[#173d32] px-5 py-2.5 text-sm font-bold text-white disabled:opacity-60">{creating ? 'Membuat...' : 'Simpan akun'}</button></div></form>}<section className="overflow-hidden border border-[#dfe6df] bg-white shadow-sm"><div className="flex flex-col gap-3 border-b border-[#edf0ed] p-4 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="font-display font-bold text-[#173d32]">Daftar akun Guru</h2><p className="mt-1 text-xs text-[#68736d]">{filteredUsers.length} dari {users.length} akun</p></div><label className="relative block sm:w-72"><span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-lg text-[#87918b]">search</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari nama, username, email..." className="w-full border border-[#dfe6df] py-2.5 pl-10 pr-3 text-sm outline-none focus:border-[#4169b2]" /></label></div>{loading ? <p className="p-10 text-center text-sm text-[#68736d]">Memuat data...</p> : filteredUsers.length === 0 ? <p className="p-10 text-center text-sm text-[#68736d]">{search ? 'Tidak ada akun yang cocok dengan pencarian.' : 'Belum ada akun Guru.'}</p> : <div className="overflow-x-auto"><table className="w-full min-w-[650px] text-left text-sm"><thead className="bg-[#f7f8f4] text-xs uppercase tracking-wide text-[#68736d]"><tr><th className="px-4 py-3">Nama</th><th className="px-4 py-3">Username</th><th className="px-4 py-3">Email</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Aksi</th></tr></thead><tbody className="divide-y divide-[#edf0ed]">{filteredUsers.map((user) => <tr key={user.id}><td className="px-4 py-3 font-semibold text-[#173d32]">{user.name}</td><td className="px-4 py-3 text-[#526158]">{user.username}</td><td className="px-4 py-3 text-[#526158]">{user.email}</td><td className="px-4 py-3"><span className={`px-2.5 py-1 text-[11px] font-bold ${user.isActive ? 'bg-[#e5f3e8] text-[#2d7040]' : 'bg-[#f1f2ee] text-[#68736d]'}`}>{user.isActive ? 'Aktif' : 'Nonaktif'}</span></td><td className="px-4 py-3 text-right"><div className="flex justify-end gap-3"><button onClick={() => void toggleUser(user)} className="text-xs font-bold text-[#315fb3]">{user.isActive ? 'Nonaktifkan' : 'Aktifkan'}</button><button onClick={() => setDeleteTarget(user)} className="text-xs font-bold text-rose-700">Hapus</button></div></td></tr>)}</tbody></table></div>}</section></div>;
}

