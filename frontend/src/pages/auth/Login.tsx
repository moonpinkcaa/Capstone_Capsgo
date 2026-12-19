import { useState, useEffect, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../lib/auth';

function Icon({ name, className = '' }: { name: string; className?: string }) {
  return <span className={`material-symbols-outlined ${className}`}>{name}</span>;
}

/* ── config per role (blue only) ── */
const ROLE_CONFIG = {
  guru: {
    bg: '/bg_halamanawal/guru.jpeg',
    headline: 'Mendidik hari ini,\nmenginspirasi masa depan.',
    subtitle: 'Masuk dan kelola kelas Anda.',
  },
  operator: {
    bg: '/bg_halamanawal/sekolah.jpeg',
    headline: 'Satu pintu untuk\nmengelola sekolah.',
    subtitle: 'Masuk ke panel administrasi.',
  },
};

const ACCENT = '#2563eb';

export default function Login() {
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [selectedRole, setSelectedRole] = useState<'guru' | 'operator'>('guru');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [mounted, setMounted] = useState(false);
  const { login: doLogin, logout } = useAuth();
  const navigate = useNavigate();
  const cfg = ROLE_CONFIG[selectedRole];

  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 50);
    return () => clearTimeout(t);
  }, []);

  /* preload images */
  useEffect(() => {
    Object.values(ROLE_CONFIG).forEach((c) => {
      const img = new Image();
      img.src = c.bg;
    });
  }, []);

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
    <main className="relative flex min-h-dvh">
      {/* ═══════════ FULL-SCREEN BACKGROUND (behind everything) ═══════════ */}
      <div className="pointer-events-none absolute inset-0 bg-[#0f172a]" />

      {/* Guru bg layer */}
      <div
        className="pointer-events-none absolute inset-0 bg-cover bg-center transition-opacity duration-700 ease-in-out"
        style={{
          backgroundImage: `url('${ROLE_CONFIG.guru.bg}')`,
          opacity: selectedRole === 'guru' ? 1 : 0,
        }}
      />
      {/* Operator bg layer */}
      <div
        className="pointer-events-none absolute inset-0 bg-cover bg-center transition-opacity duration-700 ease-in-out"
        style={{
          backgroundImage: `url('${ROLE_CONFIG.operator.bg}')`,
          opacity: selectedRole === 'operator' ? 1 : 0,
        }}
      />

      {/* Dark overlay for the whole page */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0f172a]/85 via-[#0f172a]/65 to-[#0f172a]/40 transition-all duration-700" />

      {/* ═══════════ LEFT PANEL — centered logo & text overlay ═══════════ */}
      <section className="relative hidden w-[55%] lg:flex lg:flex-col lg:items-center lg:justify-center lg:p-10 xl:p-14">
        <div
          className="flex max-w-xl flex-col items-center text-center"
          style={{
            opacity: mounted ? 1 : 0,
            transform: mounted ? 'translateY(0)' : 'translateY(16px)',
            transition: 'all 0.6s cubic-bezier(.16,1,.3,1) 0.1s',
          }}
        >
          {/* Centered & larger Logo */}
          <Link to="/" className="group flex flex-col items-center">
            <img
              src="/logo-sekolah.png"
              alt="Logo SDN 003"
              className="h-28 w-28 object-contain drop-shadow-[0_10px_25px_rgba(0,0,0,0.45)] transition-transform duration-300 group-hover:scale-105 xl:h-32 xl:w-32"
            />
            <span className="mt-3 block font-display text-2xl font-extrabold tracking-tight text-white">
              SD 003 Loa Janan Ilir
            </span>
          </Link>

          {/* Headline raised up closer to center under the logo */}
          <div className="mt-7">
            <h1
              className="font-display text-4xl font-extrabold leading-[1.15] text-white transition-all duration-500 xl:text-5xl"
              style={{ whiteSpace: 'pre-line' }}
            >
              {cfg.headline}
            </h1>
            <p className="mt-3 text-base leading-relaxed text-blue-100/80 transition-all duration-500">
              {cfg.subtitle}
            </p>
          </div>
        </div>
      </section>

      {/* ═══════════ RIGHT PANEL — form card ═══════════ */}
      <section className="relative flex w-full items-center justify-center px-5 py-8 sm:px-8 lg:w-[45%] lg:px-12 xl:px-20">
        <div
          className="relative w-full max-w-[420px]"
          style={{
            opacity: mounted ? 1 : 0,
            transform: mounted ? 'translateY(0)' : 'translateY(20px)',
            transition: 'all 0.6s cubic-bezier(.16,1,.3,1) 0.15s',
          }}
        >
          {/* Mobile centered & larger logo */}
          <Link to="/" className="mb-7 flex flex-col items-center text-center lg:hidden">
            <img src="/logo-sekolah.png" alt="Logo SDN 003" className="h-20 w-20 object-contain drop-shadow-lg" />
            <span className="mt-2 block font-display text-lg font-bold text-white">SD 003 Loa Janan Ilir</span>
          </Link>

          {/* Card */}
          <div className="rounded-3xl border border-white/10 bg-white/95 p-6 shadow-[0_24px_64px_rgba(0,0,0,0.25)] backdrop-blur-md sm:p-8">
            {/* Header */}
            <div className="mb-6">
              <h2 className="font-display text-[1.65rem] font-bold text-[#1e293b]">
                Masuk ke akun Anda
              </h2>
              <p className="mt-1.5 text-sm text-[#94a3b8]">
                Pilih tipe akun dan masukkan kredensial Anda.
              </p>
            </div>

            {/* ── ROLE TAB SWITCHER ── */}
            <div className="relative mb-6 grid grid-cols-2 gap-0 rounded-2xl bg-[#f1f5f9] p-1.5 text-center text-sm font-semibold">
              {/* Sliding indicator */}
              <div
                className="pointer-events-none absolute top-1.5 h-[calc(100%-12px)] w-[calc(50%-6px)] rounded-xl shadow-sm transition-all duration-500 ease-[cubic-bezier(.16,1,.3,1)]"
                style={{
                  left: selectedRole === 'guru' ? '6px' : 'calc(50% + 0px)',
                  backgroundColor: '#fff',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
                }}
              />

              <button
                type="button"
                onClick={() => { setSelectedRole('guru'); setError(''); }}
                className="relative z-10 flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 transition-colors duration-300"
                style={{ color: selectedRole === 'guru' ? ACCENT : '#94a3b8' }}
              >
                <Icon name="school" className="text-lg" />
                <span>Guru</span>
              </button>

              <button
                type="button"
                onClick={() => { setSelectedRole('operator'); setError(''); }}
                className="relative z-10 flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 transition-colors duration-300"
                style={{ color: selectedRole === 'operator' ? ACCENT : '#94a3b8' }}
              >
                <Icon name="admin_panel_settings" className="text-lg" />
                <span>Operator</span>
              </button>
            </div>

            {/* ── FORM ── */}
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700"
                  style={{ animation: 'loginShake 0.4s ease-in-out' }}
                >
                  <Icon name="error" className="shrink-0 text-xl text-red-400" />
                  <span>{error}</span>
                </div>
              )}

              {/* Email / Username */}
              <div>
                <label htmlFor="login" className="mb-2 block text-sm font-semibold text-[#334155]">
                  Email atau username
                </label>
                <div className="relative">
                  <Icon name="mail" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-xl text-[#94a3b8]" />
                  <input
                    id="login"
                    type="text"
                    value={login}
                    onChange={(e) => setLogin(e.target.value)}
                    required
                    autoFocus
                    autoComplete="username"
                    placeholder="Masukkan email atau username"
                    className="w-full rounded-xl border border-[#e2e8f0] bg-[#f8fafc] py-3 pl-12 pr-4 text-sm text-[#1e293b] outline-none transition-all duration-200 placeholder:text-[#94a3b8] focus:border-[#2563eb] focus:bg-white focus:ring-2 focus:ring-[#dbeafe]"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label htmlFor="password" className="block text-sm font-semibold text-[#334155]">
                    Kata sandi
                  </label>
                  <span className="text-xs text-[#94a3b8]">Dari Operator</span>
                </div>
                <div className="relative">
                  <Icon name="lock" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-xl text-[#94a3b8]" />
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    autoComplete="current-password"
                    placeholder="Masukkan kata sandi"
                    className="w-full rounded-xl border border-[#e2e8f0] bg-[#f8fafc] py-3 pl-12 pr-12 text-sm text-[#1e293b] outline-none transition-all duration-200 placeholder:text-[#94a3b8] focus:border-[#2563eb] focus:bg-white focus:ring-2 focus:ring-[#dbeafe]"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#94a3b8] transition hover:text-[#2563eb]"
                  >
                    <Icon name={showPassword ? 'visibility_off' : 'visibility'} className="text-xl" />
                  </button>
                </div>
              </div>

              {/* Submit Button — always blue */}
              <button
                type="submit"
                disabled={loading}
                className="group relative mt-1 flex w-full items-center justify-center gap-2.5 overflow-hidden rounded-xl bg-[#2563eb] py-3.5 text-sm font-bold text-white shadow-md transition-all duration-300 hover:bg-[#1d4ed8] hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-60"
              >
                {/* Shine effect */}
                <span className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent transition-transform duration-700 group-hover:translate-x-full" />

                {loading ? (
                  <>
                    <Icon name="progress_activity" className="animate-spin text-xl" />
                    Memverifikasi...
                  </>
                ) : (
                  'Masuk'
                )}
              </button>
            </form>

            {/* Footer */}
            <div className="mt-5 flex items-center justify-center gap-2 border-t border-[#f1f5f9] pt-4 text-xs text-[#94a3b8]">
              <Icon name="info" className="text-base text-[#2563eb]" />
              <span>Akun dikelola oleh Operator sekolah.</span>
            </div>
          </div>

          {/* Back to home */}
          <div className="mt-5 text-center">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-white/70 transition hover:text-white"
            >
              <Icon name="arrow_back" className="text-lg" />
              Kembali ke halaman utama
            </Link>
          </div>
        </div>
      </section>

      {/* Inline keyframes */}
      <style>{`
        @keyframes loginShake {
          0%, 100% { transform: translateX(0); }
          20% { transform: translateX(-6px); }
          40% { transform: translateX(6px); }
          60% { transform: translateX(-4px); }
          80% { transform: translateX(4px); }
        }
      `}</style>
    </main>
  );
}
