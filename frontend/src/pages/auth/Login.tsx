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
    <main className="relative flex min-h-dvh overflow-hidden bg-[#faf8ff] text-[#131b2e] lg:h-dvh">
      <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-[#dce1ff] blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -right-20 h-96 w-96 rounded-full bg-[#ffddb8]/70 blur-3xl" />

      <section
        className="relative hidden w-1/2 overflow-hidden bg-[#00236f] bg-cover bg-center p-10 text-white lg:flex lg:h-dvh lg:flex-col lg:justify-between xl:p-16"
        style={{
          backgroundImage: "linear-gradient(135deg, rgba(0, 35, 111, 0.94), rgba(30, 58, 138, 0.86), rgba(0, 74, 49, 0.91)), url('/bg_halamanawal/sekolah.jpeg')",
        }}
      >
        <div className="pointer-events-none absolute -right-32 top-20 h-96 w-96 rounded-full bg-[#fea619]/20 blur-3xl" />
        <div className="relative">
          <Link to="/" className="inline-flex items-center gap-3">
            <img src="/logo-sekolah.png" alt="Logo SDN 003 Loa Janan Ilir" className="h-20 w-20 object-contain" />
            <span>
              <span className="block font-display text-xl font-bold leading-none">SDN 003</span>
              <span className="mt-1 block text-sm text-[#dce1ff]">Samarinda</span>
            </span>
          </Link>
        </div>

        <div className="relative max-w-xl">
          
          <h1 className="font-display text-5xl font-extrabold leading-tight xl:text-6xl">Satu pintu untuk melayani dan mengelola sekolah.</h1>

          <div className="mt-10 grid max-w-lg grid-cols-3 gap-3">
            {[
              ['public', 'Informasi Publik'],
              ['school', 'Portal Guru'],
              ['admin_panel_settings', 'Portal Operator'],
            ].map(([icon, label]) => (
              <div key={label} className="rounded-xl border border-white/15 bg-white/10 p-4 backdrop-blur-md">
                <Icon name={icon} className="text-2xl text-[#ffb95f]" />
                <span className="mt-3 block text-xs leading-5 text-[#eef0ff]">{label}</span>
              </div>
            ))}
          </div>
        </div>

        <p className="relative text-xs text-[#b6c4ff]">© {new Date().getFullYear()} SDN 003 Samarinda · CAPSGO</p>
      </section>

      <section className="relative flex w-full items-center justify-center px-4 py-6 sm:px-8 lg:h-dvh lg:w-1/2 lg:px-12 lg:py-6 xl:px-16">
        <div className="w-full max-w-md">
          <div className="rounded-3xl border border-[#c5c5d3]/60 bg-white p-5 shadow-[0_20px_70px_rgba(0,35,111,0.12)] sm:p-7">
            <div className="mb-5">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#dce1ff] text-[#00236f]">
                <Icon name="lock_open" className="text-2xl" />
              </div>
              <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#855300]">Akses Internal</span>
              <h2 className="mt-1.5 font-display text-2xl font-bold text-[#00236f]">Selamat datang kembali</h2>
              <p className="mt-1.5 text-sm leading-5 text-[#444651]">Masuk ke portal Guru atau Operator.</p>
            </div>

            <div className="mb-5 grid grid-cols-2 gap-2 rounded-xl bg-[#f2f3ff] p-1 text-center text-xs font-semibold text-[#444651]">
              <button type="button" onClick={() => setSelectedRole('guru')} className={`rounded-lg px-3 py-2.5 transition ${selectedRole === 'guru' ? 'bg-white text-[#00236f] shadow-sm' : 'hover:bg-white/60'}`}><Icon name="school" className="mr-1 align-middle text-base" /> Guru</button>
              <button type="button" onClick={() => setSelectedRole('operator')} className={`rounded-lg px-3 py-2.5 transition ${selectedRole === 'operator' ? 'bg-white text-[#00236f] shadow-sm' : 'hover:bg-white/60'}`}><Icon name="admin_panel_settings" className="mr-1 align-middle text-base" /> Operator</button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div role="alert" className="flex items-start gap-3 rounded-xl border border-[#ffdad6] bg-[#fff3f1] p-3.5 text-sm text-[#93000a]">
                  <Icon name="error" className="shrink-0 text-xl" />
                  <span>{error}</span>
                </div>
              )}

              <div>
                <label htmlFor="login" className="mb-2 block text-sm font-semibold text-[#131b2e]">Email atau username</label>
                <div className="relative">
                  <Icon name="person" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xl text-[#757682]" />
                  <input id="login" type="text" value={login} onChange={(event) => setLogin(event.target.value)} required autoFocus autoComplete="username" placeholder="Email atau username" className="w-full rounded-xl border border-[#c5c5d3] bg-[#faf8ff] py-3 pl-11 pr-4 text-sm outline-none transition placeholder:text-[#757682] focus:border-[#00236f] focus:ring-4 focus:ring-[#dce1ff]" />
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between"><label htmlFor="password" className="block text-sm font-semibold text-[#131b2e]">Kata sandi</label><span className="text-xs text-[#757682]">Gunakan akun dari Operator</span></div>
                <div className="relative">
                  <Icon name="lock" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xl text-[#757682]" />
                  <input id="password" type={showPassword ? 'text' : 'password'} value={password} onChange={(event) => setPassword(event.target.value)} required autoComplete="current-password" placeholder="Kata sandi" className="w-full rounded-xl border border-[#c5c5d3] bg-[#faf8ff] py-3 pl-11 pr-12 text-sm outline-none transition placeholder:text-[#757682] focus:border-[#00236f] focus:ring-4 focus:ring-[#dce1ff]" />
                  <button type="button" aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'} onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#757682] transition hover:text-[#00236f]"><Icon name={showPassword ? 'visibility_off' : 'visibility'} className="text-xl" /></button>
                </div>
              </div>

              <button type="submit" disabled={loading} className="group flex w-full items-center justify-center gap-2 rounded-sm bg-[#4169b2] py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#34579b] disabled:cursor-not-allowed disabled:opacity-60">
                {loading ? <><Icon name="progress_activity" className="animate-spin text-xl" /> Memverifikasi...</> : <><Icon name="person" className="text-xl text-[#dce5ff] transition-transform duration-200 group-hover:scale-110" /> Masuk ke Portal</>}
              </button>
            </form>

            <div className="mt-5 flex items-center gap-3 border-t border-[#eaedff] pt-4 text-xs text-[#444651]"><Icon name="info" className="text-lg text-[#855300]" /><span>Akun dikelola oleh Operator sekolah.</span></div>
          </div>

          <div className="mt-4 text-center"><Link to="/" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#444651] transition hover:text-[#00236f]"><Icon name="arrow_back" className="text-lg" /> Kembali ke halaman utama</Link></div>
        </div>
      </section>
    </main>
  );
}
