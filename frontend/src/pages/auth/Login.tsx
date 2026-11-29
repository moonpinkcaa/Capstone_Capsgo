import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../lib/auth';

function Icon({ name, className = '' }: { name: string; className?: string }) {
  return <span className={`material-symbols-outlined ${className}`}>{name}</span>;
}

export default function Login() {
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [selectedRole, setSelectedRole] = useState<'guru' | 'operator'>('guru');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login: doLogin, logout } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setLoading(true);

    try {
      await doLogin(login, password);
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      if (user.role !== selectedRole) {
        logout();
        setError(`Akun yang digunakan bukan akun ${selectedRole === 'operator' ? 'Operator' : 'Guru'}.`);
        return;
      }
      navigate(user.role === 'operator' ? '/operator' : '/guru');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Login gagal. Silakan periksa kembali data Anda.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="relative flex min-h-dvh overflow-hidden bg-[#f8f9fa] text-[#333]">
      <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-[#dbeafe] blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -right-20 h-96 w-96 rounded-full bg-[#f3e8ff] blur-3xl" />

      <section className="relative hidden w-1/2 overflow-hidden bg-gradient-to-br from-[#0f172a] to-[#1e293b] bg-cover bg-center p-10 text-white lg:flex lg:h-dvh lg:flex-col lg:justify-between xl:p-16"
        style={{ backgroundImage: "linear-gradient(135deg, rgba(15, 23, 42, 0.94), rgba(30, 41, 59, 0.86), rgba(0, 74, 49, 0.91)), url('/bg_halamanawal/sekolah.jpeg')" }}
      >
        <div className="pointer-events-none absolute -right-32 top-20 h-96 w-96 rounded-full bg-[#f56542]/20 blur-3xl" />
        <div className="relative">
          <Link to="/" className="inline-flex items-center gap-3">
            <img src="/logo-sekolah.png" alt="Logo SDN 003 Loa Janan Ilir" className="h-20 w-20 object-contain" />
            <span>
              <span className="block font-display text-xl font-bold leading-none">SDN 003</span>
              <span className="mt-1 block text-sm text-[#9f7aea]">Samarinda</span>
            </span>
          </Link>
        </div>

        <div className="relative max-w-xl">
          <h1 className="font-display text-5xl font-extrabold leading-tight xl:text-6xl">Satu pintu untuk melayani dan mengelola sekolah.</h1>
          <p className="mt-3 text-sm leading-6 text-white/75">Platform integrasi untuk pendidikan, administrasi, dan layanan sekolah.</p>
        </div>
      </section>

      <section className="relative flex w-full items-center justify-center px-4 py-6 sm:px-8 lg:h-dvh lg:w-1/2 lg:px-12 lg:py-6 xl:px-16">
        <div className="w-full max-w-md">
          <div className="rounded-3xl border border-[#e5e7eb] bg-white p-5 shadow-[0_20px_70px_rgba(0,0,0,0.12)] sm:p-7">
            <div className="mb-5">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#dbeafe] text-[#0f172a]">
                <Icon name="lock_open" className="text-2xl" />
              </div>
              <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#2563eb]">Akses Internal</span>
              <h2 className="mt-1.5 font-display text-2xl font-bold text-[#0f172a]">Selamat datang kembali</h2>
              <p className="mt-1.5 text-sm leading-5 text-[#64748b]">Masuk ke portal Guru atau Operator.</p>
            </div>

            <div className="mb-5 grid grid-cols-2 gap-2 rounded-xl bg-[#f1f5f9] p-1 text-center text-xs font-semibold text-[#64748b]">
              <button type="button" onClick={() => setSelectedRole('guru')} className={`rounded-lg px-3 py-2.5 transition ${selectedRole === 'guru' ? 'bg-white text-[#0f172a] shadow-sm' : 'hover:bg-white/60'}`}>
                <Icon name="school" className="mr-1 align-middle text-base" /> Guru
              </button>
              <button type="button" onClick={() => setSelectedRole('operator')} className={`rounded-lg px-3 py-2.5 transition ${selectedRole === 'operator' ? 'bg-white text-[#0f172a] shadow-sm' : 'hover:bg-white/60'}`}>
                <Icon name="admin_panel_settings" className="mr-1 align-middle text-base" /> Operator
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div role="alert" className="flex items-start gap-3 rounded-xl border border-[#f8d7da] bg-[#fff3f1] p-3.5 text-sm text-[#721c24]">
                  <Icon name="error" className="shrink-0 text-xl" />
                  <span>{error}</span>
                </div>
              )}

              <div>
                <label htmlFor="login" className="mb-2 block text-sm font-semibold text-[#0f172a]">Email atau username</label>
                <div className="relative">
                  <Icon name="person" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xl text-[#94a3b8]" />
                  <input id="login" type="text" value={login} onChange={(event) => setLogin(event.target.value)} required autoFocus autoComplete="username" placeholder="Email atau username" className="w-full rounded-xl border border-[#cbd5e1] bg-[#f8fafc] py-3 pl-11 pr-4 text-sm outline-none transition placeholder:text-[#94a3b8] focus:border-[#2563eb] focus:ring-4 focus:ring-[#dbeafe]" />
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between"><label htmlFor="password" className="block text-sm font-semibold text-[#0f172a]">Kata sandi</label><span className="text-xs text-[#94a3b8]">Gunakan akun dari Operator</span></div>
                <div className="relative">
                  <Icon name="lock" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xl text-[#94a3b8]" />
                  <input id="password" type={showPassword ? 'text' : 'password'} value={password} onChange={(event) => setPassword(event.target.value)} required autoComplete="current-password" placeholder="Kata sandi" className="w-full rounded-xl border border-[#cbd5e1] bg-[#f8fafc] py-3 pl-11 pr-12 text-sm outline-none transition placeholder:text-[#94a3b8] focus:border-[#2563eb] focus:ring-4 focus:ring-[#dbeafe]" />
                  <button type="button" aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'} onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#94a3b8] transition hover:text-[#2563eb]"><Icon name={showPassword ? 'visibility_off' : 'visibility'} className="text-xl" /></button>
                </div>
              </div>

              <button type="submit" disabled={loading} className="group flex w-full items-center justify-center gap-2 rounded-xl bg-[#0f172a] py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#1e293b] disabled:cursor-not-allowed disabled:opacity-60">
                {loading ? <><Icon name="progress_activity" className="animate-spin text-xl" /> Memverifikasi...</> : <><Icon name="person" className="text-xl text-[#dbeafe] transition-transform duration-200 group-hover:scale-110" /> Masuk ke Portal</>}
              </button>
            </form>

            <div className="mt-5 flex items-center gap-3 border-t border-[#e2e8f0] pt-4 text-xs text-[#64748b]"><Icon name="info" className="text-lg text-[#2563eb]" /><span>Akun dikelola oleh Operator sekolah.</span></div>
          </div>

          <div className="mt-4 text-center"><Link to="/" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#64748b] transition hover:text-[#2563eb]"><Icon name="arrow_back" className="text-lg" /> Kembali ke halaman utama</Link></div>
        </div>
      </section>
    </main>
  );
}