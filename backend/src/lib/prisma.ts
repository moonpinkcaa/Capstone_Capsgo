import 'dotenv/config';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { PrismaClient } from '@prisma/client';

/**
 * Koneksi database dibaca dari DATABASE_URL (lokal maupun produksi/Vercel).
 *   Lokal  : mysql://root:@localhost:3306/capsgo
 *   Cloud  : mysql://user:pass@host:4000/capsgo?sslaccept=strict   (TiDB / Aiven / PlanetScale)
 * TLS aktif bila URL memuat parameter ssl/sslaccept/ssl-mode, atau DATABASE_SSL=true.
 * DATABASE_SSL_CA (opsional) berisi sertifikat CA dalam format PEM untuk penyedia yang memakai CA sendiri (mis. Aiven).
 */
function adapterConfig() {
  const raw = process.env.DATABASE_URL || 'mysql://root:@localhost:3306/capsgo';
  const url = new URL(raw);
  const params = url.searchParams;
  const sslRequested = process.env.DATABASE_SSL === 'true'
    || ['sslaccept', 'ssl', 'ssl-mode', 'sslmode'].some((key) => params.has(key) && !/^(false|disable|disabled)$/i.test(params.get(key) || ''));
  const ca = process.env.DATABASE_SSL_CA?.replace(/\\n/g, '\n');
  return {
    host: url.hostname,
    port: Number(url.port || 3306),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: decodeURIComponent(url.pathname.replace(/^\//, '')),
    // Fungsi serverless berjalan paralel; pool kecil per instance agar tidak menghabiskan batas koneksi database.
    connectionLimit: Number(process.env.DATABASE_POOL_SIZE || (process.env.VERCEL ? 3 : 10)),
    ...(sslRequested ? { ssl: ca ? { ca, rejectUnauthorized: true } : { rejectUnauthorized: true } } : {}),
  };
}

// Satu instance per proses (juga mencegah banyak pool saat hot-reload / instance serverless dipakai ulang).
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };
const prisma = globalForPrisma.prisma ?? new PrismaClient({ adapter: new PrismaMariaDb(adapterConfig()) });
globalForPrisma.prisma = prisma;

export default prisma;
