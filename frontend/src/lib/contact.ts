/**
 * Mengubah nomor Indonesia (08xx, 628xx, +62 8xx, dengan spasi/tanda hubung)
 * menjadi format internasional tanpa "+", misalnya "6282251798375".
 * Logika sama dengan backend/src/lib/phone.ts.
 */
export function normalizeIndonesianPhone(input?: string | null): string | null {
  if (!input) return null;
  const digits = input.replace(/[^\d+]/g, '').replace(/(?!^)\+/g, '');
  let normalized = digits.replace(/^\+/, '');
  if (normalized.startsWith('0')) normalized = `62${normalized.slice(1)}`;
  else if (normalized.startsWith('8')) normalized = `62${normalized}`;
  return /^62[1-9]\d{7,12}$/.test(normalized) ? normalized : null;
}

/** Tautan wa.me resmi: membuka aplikasi WhatsApp di HP, atau WhatsApp Web/Desktop di komputer. */
export function whatsappLink(phone?: string | null, message?: string) {
  const number = normalizeIndonesianPhone(phone);
  if (!number) return null;
  return `https://wa.me/${number}${message ? `?text=${encodeURIComponent(message)}` : ''}`;
}

/** Tampilan nomor yang mudah dibaca: +62 822-5179-8375 */
export function formatPhoneDisplay(phone?: string | null) {
  const number = normalizeIndonesianPhone(phone);
  if (!number) return phone || '';
  const local = number.slice(2);
  return `+62 ${local.slice(0, 3)}-${local.slice(3, 7)}-${local.slice(7)}`;
}

function validEmail(email?: string | null) {
  const address = (email || '').trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address) ? address : null;
}

/** Tautan mailto: membuka aplikasi email bawaan dengan penerima sudah terisi. */
export function mailtoLink(email?: string | null, subject?: string) {
  const address = validEmail(email);
  if (!address) return null;
  return `mailto:${address}${subject ? `?subject=${encodeURIComponent(subject)}` : ''}`;
}

/** Cadangan bila perangkat tidak punya aplikasi email bawaan: jendela tulis Gmail web. */
export function gmailComposeLink(email?: string | null) {
  const address = validEmail(email);
  return address ? `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(address)}` : null;
}

/** Cadangan: jendela tulis Outlook web. */
export function outlookComposeLink(email?: string | null) {
  const address = validEmail(email);
  return address ? `https://outlook.live.com/mail/0/deeplink/compose?to=${encodeURIComponent(address)}` : null;
}
