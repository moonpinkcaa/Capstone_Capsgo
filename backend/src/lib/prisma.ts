import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';

/**
 * Koneksi database PostgreSQL dibaca dari DATABASE_URL.
 *   Produksi (Vercel + Neon): diisi otomatis oleh integrasi Neon (koneksi pooled).
 *   Lokal: DATABASE_URL di backend/.env (bisa disalin dari `vercel env pull` -> .env.local).
 */
const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error('DATABASE_URL belum diatur.');

const adapter = new PrismaPg({
  connectionString,
  // Fungsi serverless berjalan paralel; pool kecil per instance agar tidak menghabiskan batas koneksi database.
  max: Number(process.env.DATABASE_POOL_SIZE || (process.env.VERCEL ? 3 : 10)),
});

// Satu instance per proses (juga mencegah banyak pool saat hot-reload / instance serverless dipakai ulang).
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };
const prisma = globalForPrisma.prisma ?? new PrismaClient({ adapter });
globalForPrisma.prisma = prisma;

export default prisma;
