import { Router } from 'express';
import prisma from '../lib/prisma';

export const publicRouter = Router();

// Data publik jarang berubah: simpan di CDN Vercel 60 detik dan sajikan versi lama sambil memperbarui di belakang.
// Pengunjung tidak menunggu server/database "bangun"; perubahan dari operator tampil paling lambat ~1 menit.
publicRouter.use((req, res, next) => {
  if (req.method === 'GET') res.set('Cache-Control', 'public, max-age=0, s-maxage=60, stale-while-revalidate=86400');
  next();
});

type InstagramMedia = {
  id: string;
  caption?: string;
  media_type: string;
  media_url?: string;
  thumbnail_url?: string;
  permalink: string;
  timestamp?: string;
  username?: string;
};

publicRouter.get('/school-profile', async (_req, res) => {
  const profile = await prisma.schoolProfile.findFirst();
  res.json(profile);
});

publicRouter.get('/teachers', async (_req, res) => {
  const teachers = await prisma.teacherProfile.findMany({
    where: { isPublished: true },
    orderBy: { createdAt: 'desc' },
  });
  res.json(teachers);
});

publicRouter.get('/facilities', async (_req, res) => {
  const facilities = await prisma.facility.findMany({
    where: { publicationStatus: 'published', deletedAt: null },
    orderBy: { createdAt: 'desc' },
  });
  res.json(facilities);
});

publicRouter.get('/extracurriculars', async (_req, res) => {
  const data = await prisma.extracurricular.findMany({
    where: { publicationStatus: 'published' },
    orderBy: { createdAt: 'desc' },
  });
  res.json(data);
});

publicRouter.get('/events', async (_req, res) => {
  const events = await prisma.schoolEvent.findMany({
    where: { publicationStatus: 'published' },
    orderBy: { createdAt: 'desc' },
  });
  res.json(events);
});

publicRouter.get('/events/:slug', async (req, res) => {
  const event = await prisma.schoolEvent.findUnique({ where: { slug: req.params.slug } });
  if (!event) return res.status(404).json({ error: 'Not found' });
  res.json(event);
});

publicRouter.get('/achievements', async (_req, res) => {
  const data = await prisma.achievement.findMany({
    where: { publicationStatus: 'published' },
    orderBy: { createdAt: 'desc' },
  });
  res.json(data);
});

/**
 * Mengambil posting publik dari akun Instagram Professional melalui Graph API.
 * Token sengaja hanya dibaca di backend agar tidak pernah terkirim ke browser.
 */
publicRouter.get('/instagram', async (_req, res) => {
  const accessToken = process.env.INSTAGRAM_ACCESS_TOKEN;
  const instagramUserId = process.env.INSTAGRAM_USER_ID;

  if (!accessToken || !instagramUserId) {
    return res.json({ configured: false, posts: [] });
  }

  const requestedApiVersion = process.env.INSTAGRAM_API_VERSION || '';
  const apiVersion = /^v\d+\.\d+$/.test(requestedApiVersion)
    ? requestedApiVersion
    : 'v27.0';
  const configuredLimit = Number(process.env.INSTAGRAM_POST_LIMIT || 6);
  const limit = Number.isFinite(configuredLimit) ? Math.min(Math.max(configuredLimit, 1), 12) : 6;
  const fields = 'id,caption,media_type,media_url,thumbnail_url,permalink,timestamp,username';
  const url = new URL(`https://graph.facebook.com/${apiVersion}/${encodeURIComponent(instagramUserId)}/media`);
  url.searchParams.set('fields', fields);
  url.searchParams.set('limit', String(limit));
  url.searchParams.set('access_token', accessToken);

  try {
    const response = await fetch(url);
    const payload = await response.json() as { data?: InstagramMedia[]; error?: { message?: string } };

    if (!response.ok) {
      console.error('Instagram Graph API error:', payload.error?.message || response.statusText);
      return res.status(502).json({ error: 'Instagram feed tidak dapat diambil.' });
    }

    const posts = (payload.data || [])
      .map((post) => ({
        id: post.id,
        caption: post.caption || '',
        mediaType: post.media_type,
        imageUrl: post.media_url || post.thumbnail_url || '',
        permalink: post.permalink,
        timestamp: post.timestamp,
        username: post.username,
      }))
      .filter((post) => post.imageUrl && post.permalink);

    return res.json({ configured: true, posts });
  } catch (error) {
    console.error('Instagram feed request failed:', error);
    return res.status(502).json({ error: 'Instagram feed tidak dapat diambil.' });
  }
});
