/**
 * Prosedur administrasi darurat akun Operator (di luar aplikasi web).
 *
 * Hanya dapat dijalankan oleh pihak yang memiliki akses ke server dan file .env
 * sekolah (mis. kepala sekolah bersama pengelola TI). Tidak ada endpoint publik
 * untuk perintah ini, sehingga masyarakat tidak dapat membuat atau memulihkan
 * akun Operator.
 *
 * Penggunaan (dari folder backend):
 *   npm run operator:account -- list
 *   npm run operator:account -- reset  --username operator
 *   npm run operator:account -- create --name "Nama Operator" --email op2@sekolah.sch.id --username operator2
 *   npm run operator:account -- activate --username operator
 *
 * "reset" dan "create" TIDAK mencetak kata sandi. Perintah ini mencetak tautan sekali
 * pakai (berlaku 30 menit) agar pemilik akun mengatur kata sandinya sendiri.
 */
import 'dotenv/config';
import { randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import prisma from '../lib/prisma';
import { audit, issuePasswordResetToken, RESET_TOKEN_TTL_MINUTES } from '../lib/security';

function readArgs(argv: string[]) {
  const [command, ...rest] = argv;
  const options: Record<string, string> = {};
  for (let i = 0; i < rest.length; i += 1) {
    const key = rest[i];
    if (key.startsWith('--')) {
      options[key.slice(2)] = rest[i + 1] ?? '';
      i += 1;
    }
  }
  return { command, options };
}

const CLI_ACTOR = { id: 0, label: `cli:${process.env.USERNAME || process.env.USER || 'server'}` };

function printLink(username: string, link: string, expiresAt: Date) {
  console.log('');
  console.log(`Tautan atur kata sandi untuk "${username}" (sekali pakai, berlaku ${RESET_TOKEN_TTL_MINUTES} menit, s.d. ${expiresAt.toLocaleString('id-ID')}):`);
  console.log(`  ${link}`);
  console.log('');
  console.log('Serahkan tautan ini LANGSUNG kepada pemilik akun (tatap muka / saluran resmi sekolah).');
  console.log('Jangan kirim lewat grup atau media publik.');
}

async function findOperator(username?: string) {
  if (!username) throw new Error('Wajib menyertakan --username');
  const user = await prisma.user.findFirst({ where: { username, role: 'operator' } });
  if (!user) throw new Error(`Akun Operator "${username}" tidak ditemukan. Jalankan "list" untuk melihat daftar.`);
  return user;
}

async function main() {
  const { command, options } = readArgs(process.argv.slice(2));

  switch (command) {
    case 'list': {
      const operators = await prisma.user.findMany({ where: { role: 'operator' }, select: { id: true, username: true, name: true, email: true, isActive: true, lastLoginAt: true }, orderBy: { id: 'asc' } });
      console.table(operators.map((op) => ({ ...op, lastLoginAt: op.lastLoginAt?.toLocaleString('id-ID') ?? '-' })));
      break;
    }
    case 'reset': {
      const user = await findOperator(options.username);
      const issued = await issuePasswordResetToken(user.id, 'cli', null);
      await audit({ action: 'reset_link_issued', actor: CLI_ACTOR, target: { id: user.id, label: user.username }, detail: 'Pemulihan darurat via CLI server' });
      if (!user.isActive) console.log(`Catatan: akun "${user.username}" sedang nonaktif. Jalankan perintah "activate" bila perlu.`);
      printLink(user.username, issued.link, issued.expiresAt);
      break;
    }
    case 'activate': {
      const user = await findOperator(options.username);
      await prisma.user.update({ where: { id: user.id }, data: { isActive: true } });
      await audit({ action: 'operator_activated', actor: CLI_ACTOR, target: { id: user.id, label: user.username }, detail: 'Via CLI server' });
      console.log(`Akun Operator "${user.username}" diaktifkan.`);
      break;
    }
    case 'create': {
      const data = z.object({
        name: z.string().trim().min(1).max(150),
        email: z.string().trim().email().max(100),
        username: z.string().trim().min(3).max(50).regex(/^[a-zA-Z0-9_.]+$/),
      }).parse(options);
      // Kata sandi awal acak dan tidak pernah ditampilkan; pemilik akun mengaturnya lewat tautan.
      const placeholder = await bcrypt.hash(randomBytes(32).toString('hex'), 10);
      const user = await prisma.user.create({ data: { ...data, password: placeholder, role: 'operator', isActive: true } });
      await audit({ action: 'operator_created', actor: CLI_ACTOR, target: { id: user.id, label: user.username }, detail: 'Via CLI server' });
      const issued = await issuePasswordResetToken(user.id, 'cli', null);
      console.log(`Akun Operator "${user.username}" dibuat.`);
      printLink(user.username, issued.link, issued.expiresAt);
      break;
    }
    default:
      console.log('Perintah: list | reset --username U | activate --username U | create --name N --email E --username U');
      process.exitCode = 1;
  }
}

main()
  .catch((error) => {
    console.error(error instanceof z.ZodError ? `Data tidak valid: ${error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')}` : error.message || error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
