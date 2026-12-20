import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import path from 'node:path';
import { authRouter } from './routes/auth';
import { publicRouter } from './routes/public';
import { operatorRouter } from './routes/operator';
import { guruRouter } from './routes/guru';
import { errorHandler } from './middleware/errorHandler';

dotenv.config();

if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET wajib diisi pada environment.');

const app = express();
const PORT = process.env.PORT || 3001;

// Di Vercel, aplikasi berada di belakang proxy: req.ip harus diambil dari X-Forwarded-For
// agar pembatas percobaan login & log audit mencatat IP pengguna yang benar.
if (process.env.VERCEL) app.set('trust proxy', 1);

// Asal (origin) frontend yang diizinkan, dipisah koma. Default: dev server Vite.
const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173').split(',').map((item) => item.trim()).filter(Boolean);

app.use(helmet());
app.use(cors({ origin: allowedOrigins, credentials: true }));
// Batas body fungsi Vercel 4,5 MB; gambar dibatasi 3 MB (base64 ≈ 4 MB).
app.use(express.json({ limit: '4.4mb' }));
// File unggahan lokal (pengembangan). Di produksi gambar disimpan di Vercel Blob (URL absolut).
app.use('/api/uploads', express.static(path.resolve(process.cwd(), 'uploads')));

app.get('/api/health', (_req, res) => { res.json({ status: 'ok' }); });

app.use('/api/auth', authRouter);
app.use('/api/public', publicRouter);
app.use('/api/operator', operatorRouter);
app.use('/api/guru', guruRouter);

app.use(errorHandler);

// Vercel menjalankan aplikasi sebagai fungsi (tanpa listen); lokal tetap memakai server biasa.
if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`CAPSGO API running on http://localhost:${PORT}`);
  });
}

export = app;
