import express, { NextFunction, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import multer from 'multer';

import { env } from './config/env';
import { supabase } from './config/supabase';
import authRoutes from './routes/auth';
import usersRoutes from './routes/users';
import listingsRoutes from './routes/listings';
import chatRoutes from './routes/chat';

export const app = express();

app.disable('x-powered-by');
// Required for correct client IPs (rate limiting) behind Render/Railway/Heroku-style proxies.
app.set('trust proxy', 1);

app.use(helmet());
app.use(
  cors({
    // Native apps send no Origin header; browsers must be on the allowlist.
    origin: (origin, cb) => cb(null, !origin || env.corsOrigins.includes(origin)),
  })
);
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ limit: '100kb', extended: true }));

const apiLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 300, standardHeaders: true, legacyHeaders: false });
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many attempts, please try again later' },
});

app.get('/health', async (_req, res) => {
  const { error } = await supabase.from('users').select('id', { head: true, count: 'exact' }).limit(1);
  const ok = !error;
  res.status(ok ? 200 : 503).json({
    status: ok ? 'ok' : 'degraded',
    database: ok ? 'up' : 'down',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api', apiLimiter);
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/auth/change-password', authLimiter);

app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/listings', listingsRoutes);
app.use('/api/chat', chatRoutes);

app.use((_req, res) => {
  res.status(404).json({ error: 'Not found' });
});

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ error: `Upload error: ${err.message}` });
  }
  if ((err as any)?.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Request body too large' });
  }
  if ((err as any)?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Malformed JSON body' });
  }
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});
