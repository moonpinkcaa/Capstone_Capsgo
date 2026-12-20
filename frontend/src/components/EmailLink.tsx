import { useEffect, useRef, useState, type ReactNode } from 'react';
import { gmailComposeLink, mailtoLink, outlookComposeLink } from '../lib/contact';

type Props = {
  email: string;
  className?: string;
  children?: ReactNode;
  /** Tampilkan tombol Gmail / Salin secara permanen di bawah alamat (dipakai di halaman Kontak). */
  showAlternatives?: boolean;
  tone?: 'light' | 'dark';
};

/**
 * Tautan email sekolah.
 * - Klik membuka aplikasi email bawaan perangkat (mailto:) dengan penerima sudah terisi.
 * - Di komputer yang belum punya aplikasi email default, klik mailto: sering "tidak terjadi apa-apa".
 *   Bila halaman tidak kehilangan fokus dalam 1,2 detik (aplikasi tidak terbuka), muncul pilihan
 *   Gmail / Outlook web / salin alamat sehingga pengguna tetap bisa mengirim email.
 */
export default function EmailLink({ email, className = '', children, showAlternatives = false, tone = 'light' }: Props) {
  const href = mailtoLink(email);
  const [fallbackOpen, setFallbackOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const wrapper = useRef<HTMLSpanElement>(null);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  useEffect(() => {
    if (!fallbackOpen) return;
    const close = (event: MouseEvent) => { if (!wrapper.current?.contains(event.target as Node)) setFallbackOpen(false); };
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setFallbackOpen(false); };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', onKey); };
  }, [fallbackOpen]);

  if (!href) return <span className={className}>{children ?? email}</span>;

  function handleClick() {
    // Biarkan browser memproses mailto:, lalu deteksi apakah aplikasi email benar-benar terbuka.
    let appOpened = false;
    const markOpened = () => { appOpened = true; };
    window.addEventListener('blur', markOpened, { once: true });
    document.addEventListener('visibilitychange', markOpened, { once: true });
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      window.removeEventListener('blur', markOpened);
      document.removeEventListener('visibilitychange', markOpened);
      if (!appOpened && document.hasFocus()) setFallbackOpen(true);
    }, 1200);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(email);
    } catch {
      const input = document.createElement('input');
      input.value = email;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      input.remove();
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  const chip = tone === 'dark'
    ? 'border-white/25 text-white hover:bg-white/10'
    : 'border-[#cbd5e1] text-[#334155] hover:border-[#2563eb] hover:text-[#2563eb]';

  return (
    <span ref={wrapper} className="relative inline-block max-w-full">
      <a href={href} onClick={handleClick} aria-label={`Kirim email ke ${email}`} className={className}>
        {children ?? email}
      </a>
      {showAlternatives && (
        <span className="mt-2 flex flex-wrap gap-1.5">
          <a href={gmailComposeLink(email)!} target="_blank" rel="noopener noreferrer" className={`inline-flex items-center gap-1 border px-2 py-1 text-[11px] font-bold ${chip}`}>Tulis via Gmail</a>
          <button type="button" onClick={() => void copy()} className={`inline-flex items-center gap-1 border px-2 py-1 text-[11px] font-bold ${chip}`}>{copied ? 'Tersalin ✓' : 'Salin alamat'}</button>
        </span>
      )}
      {fallbackOpen && (
        <span role="dialog" aria-label="Pilihan lain untuk mengirim email" className="absolute left-0 top-full z-50 mt-2 block w-72 max-w-[calc(100vw-2rem)] border border-[#cbd5e1] bg-white p-3 text-left text-[#0f172a] shadow-xl">
          <span className="block text-xs font-bold text-[#1e3a8a]">Aplikasi email tidak terbuka?</span>
          <span className="mt-1 block text-[11px] leading-4 text-[#64748b]">Perangkat ini belum memiliki aplikasi email bawaan. Gunakan salah satu pilihan berikut — alamat sekolah otomatis terisi.</span>
          <span className="mt-2.5 grid gap-1.5">
            <a href={gmailComposeLink(email)!} target="_blank" rel="noopener noreferrer" onClick={() => setFallbackOpen(false)} className="border border-[#cbd5e1] px-3 py-2 text-xs font-bold text-[#334155] hover:border-[#2563eb] hover:text-[#2563eb]">Tulis lewat Gmail</a>
            <a href={outlookComposeLink(email)!} target="_blank" rel="noopener noreferrer" onClick={() => setFallbackOpen(false)} className="border border-[#cbd5e1] px-3 py-2 text-xs font-bold text-[#334155] hover:border-[#2563eb] hover:text-[#2563eb]">Tulis lewat Outlook</a>
            <button type="button" onClick={() => void copy()} className="border border-[#cbd5e1] px-3 py-2 text-left text-xs font-bold text-[#334155] hover:border-[#2563eb] hover:text-[#2563eb]">{copied ? 'Alamat tersalin ✓' : `Salin ${email}`}</button>
          </span>
        </span>
      )}
    </span>
  );
}
