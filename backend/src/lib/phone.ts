/**
 * Mengubah nomor Indonesia (08xx, 628xx, +62 8xx, dengan spasi/tanda hubung) menjadi
 * format internasional tanpa tanda plus, misalnya "6282251798375".
 * Mengembalikan null bila nomor tidak valid.
 */
export function normalizeIndonesianPhone(input: string): string | null {
  const digits = input.replace(/[^\d+]/g, '').replace(/(?!^)\+/g, '');
  let normalized = digits.replace(/^\+/, '');
  if (normalized.startsWith('0')) normalized = `62${normalized.slice(1)}`;
  else if (normalized.startsWith('8')) normalized = `62${normalized}`;
  return /^62[1-9]\d{7,12}$/.test(normalized) ? normalized : null;
}
