/** Aturan sama dengan backend (strongPasswordSchema). Mengembalikan pesan error atau null. */
export function validateStrongPassword(password: string) {
  if (password.length < 8) return 'Kata sandi minimal 8 karakter.';
  if (password.length > 72) return 'Kata sandi maksimal 72 karakter.';
  if (!/[A-Za-z]/.test(password)) return 'Kata sandi harus mengandung huruf.';
  if (!/\d/.test(password)) return 'Kata sandi harus mengandung angka.';
  return null;
}
