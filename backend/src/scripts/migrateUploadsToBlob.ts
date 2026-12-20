/**
 * Memindahkan gambar lama dari folder backend/uploads ke Vercel Blob,
 * lalu mengganti path "/api/uploads/<file>" di database dengan URL Blob.
 *
 * Jalankan SEKALI dari komputer lokal setelah database cloud terisi:
 *   DATABASE_URL="mysql://...cloud..." BLOB_READ_WRITE_TOKEN="..." npm run uploads:to-blob
 * Tambahkan --dry-run untuk melihat apa yang akan diubah tanpa menulis apa pun.
 * Aman diulang: baris yang sudah berupa URL Blob dilewati.
 */
import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { put } from '@vercel/blob';
import prisma from '../lib/prisma';

const TARGETS = [
  { table: 'school_profiles', column: 'logo_path' },
  { table: 'school_profiles', column: 'cover_path' },
  { table: 'teacher_profiles', column: 'photo_path' },
  { table: 'facilities', column: 'image_path' },
  { table: 'extracurriculars', column: 'image_path' },
  { table: 'school_events', column: 'image_path' },
  { table: 'achievements', column: 'image_path' },
] as const;

const MIME: Record<string, string> = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif' };
const PREFIX = '/api/uploads/';

async function main() {
  const dryRun = process.argv.includes('--dry-run');
  if (!dryRun && !process.env.BLOB_READ_WRITE_TOKEN) throw new Error('BLOB_READ_WRITE_TOKEN belum diisi.');

  const uploadDir = path.resolve(process.cwd(), 'uploads');
  const uploaded = new Map<string, string>(); // nama file -> URL Blob (file yang sama dipakai beberapa baris)
  let changed = 0;
  let missing = 0;

  for (const { table, column } of TARGETS) {
    const rows = await prisma.$queryRawUnsafe<{ id: number; value: string }[]>(
      `SELECT id, \`${column}\` AS value FROM \`${table}\` WHERE \`${column}\` LIKE ?`,
      `${PREFIX}%`,
    );
    for (const row of rows) {
      const fileName = path.basename(row.value.slice(PREFIX.length));
      const filePath = path.join(uploadDir, fileName);
      let url = uploaded.get(fileName);
      if (!url) {
        let body: Buffer;
        try {
          body = await readFile(filePath);
        } catch {
          console.warn(`  ! ${table}.${column} id=${row.id}: file ${fileName} tidak ditemukan, dilewati`);
          missing++;
          continue;
        }
        if (dryRun) {
          url = `(blob) uploads/${fileName}`;
        } else {
          const blob = await put(`uploads/${fileName}`, body, {
            access: 'public',
            contentType: MIME[path.extname(fileName).toLowerCase()] ?? 'application/octet-stream',
            addRandomSuffix: false,
            allowOverwrite: true,
          });
          url = blob.url;
        }
        uploaded.set(fileName, url);
      }
      console.log(`  ${table}.${column} id=${row.id}: ${row.value} -> ${url}`);
      if (!dryRun) {
        await prisma.$executeRawUnsafe(`UPDATE \`${table}\` SET \`${column}\` = ? WHERE id = ?`, url, row.id);
      }
      changed++;
    }
  }

  console.log(`\n${dryRun ? '[DRY RUN] ' : ''}${changed} baris ${dryRun ? 'akan' : 'telah'} diperbarui, ${uploaded.size} file, ${missing} file hilang.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
