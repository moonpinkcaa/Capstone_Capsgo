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

const app = express();
const PORT = process.env.PORT || 3001;

app.use(helmet());
app.use(cors({ origin: 'http://localhost:5173', credentials: true }));
app.use(express.json({ limit: '8mb' }));
app.use('/api/uploads', express.static(path.resolve(process.cwd(), 'uploads')));

app.get('/api/health', (_req, res) => { res.json({ status: 'ok' }); });

app.use('/api/auth', authRouter);
app.use('/api/public', publicRouter);
app.use('/api/operator', operatorRouter);
app.use('/api/guru', guruRouter);

app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`CAPSGO API running on http://localhost:${PORT}`);
});
