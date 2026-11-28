import { useEffect } from 'react';

export type ToastMessage = { id: number; title: string; message: string; type: 'success' | 'error' | 'info' };

export function Toast({ toast, onClose }: { toast: ToastMessage | null; onClose: () => void }) {
  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(onClose, 4200);
    return () => window.clearTimeout(timeout);
  }, [toast, onClose]);

  if (!toast) return null;
  const styles = toast.type === 'success'
    ? 'border-emerald-200 bg-white text-emerald-950'
    : toast.type === 'error'
      ? 'border-rose-200 bg-white text-rose-950'
      : 'border-blue-200 bg-white text-blue-950';
  const icon = toast.type === 'success' ? 'check_circle' : toast.type === 'error' ? 'error' : 'info';
  const iconColor = toast.type === 'success' ? 'text-emerald-600' : toast.type === 'error' ? 'text-rose-600' : 'text-blue-600';

  return <div className="fixed bottom-5 right-5 z-[200] w-[calc(100vw-2.5rem)] max-w-sm animate-[toastIn_.25s_ease-out]" role="status" aria-live="polite"><div className={`flex items-start gap-3 border p-4 shadow-xl ${styles}`}><span className={`material-symbols-outlined mt-0.5 ${iconColor}`}>{icon}</span><div className="min-w-0 flex-1"><p className="font-bold">{toast.title}</p><p className="mt-1 text-sm opacity-75">{toast.message}</p></div><button onClick={onClose} aria-label="Tutup notifikasi" className="text-xl leading-none opacity-50 hover:opacity-100">×</button></div><div className="h-1 origin-left animate-[toastProgress_4.2s_linear] bg-[#a66b05]" /></div>;
}
