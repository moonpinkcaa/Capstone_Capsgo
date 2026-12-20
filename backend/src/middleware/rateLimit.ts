import type { Request, Response, NextFunction } from 'express';

type Bucket = { count: number; resetAt: number };

/**
 * Pembatas percobaan sederhana berbasis memori (cukup untuk satu instance server sekolah).
 * Membatasi tebakan kata sandi dan token pemulihan secara brute force.
 */
export function rateLimit(options: { windowMs: number; max: number; keyPrefix: string; message?: string; key?: (req: Request) => string }) {
  const buckets = new Map<string, Bucket>();
  setInterval(() => {
    const now = Date.now();
    for (const [key, bucket] of buckets) if (bucket.resetAt <= now) buckets.delete(key);
  }, options.windowMs).unref();

  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();
    const key = `${options.keyPrefix}:${req.ip}:${options.key ? options.key(req) : ''}`;
    const bucket = buckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + options.windowMs });
      return next();
    }
    bucket.count += 1;
    if (bucket.count > options.max) {
      const retryAfter = Math.ceil((bucket.resetAt - now) / 1000);
      res.setHeader('Retry-After', String(retryAfter));
      return res.status(429).json({ error: options.message || `Terlalu banyak percobaan. Coba lagi dalam ${Math.ceil(retryAfter / 60)} menit.` });
    }
    next();
  };
}
