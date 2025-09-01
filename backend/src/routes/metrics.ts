import { Router } from 'express';
import { prisma } from '../db/prisma.js';

function tryParse<T = any>(s: string | null | undefined): T | string | null {
  if (!s) return s ?? null;
  try { return JSON.parse(s) as T; } catch { return s; }
}

export const metricsRouter = Router();

metricsRouter.get('/metrics', async (_req, res) => {
  const [events, jobsQueued, jobsFailed, contents] = await Promise.all([
    prisma.webhookEvent.count(),
    prisma.job.count({ where: { status: 'queued' } }),
    prisma.job.count({ where: { status: 'failed' } }),
    prisma.aIContent.count()
  ]);
  res.json({ events, jobsQueued, jobsFailed, contents });
});

metricsRouter.get('/logs', async (_req, res) => {
  const events = await prisma.webhookEvent.findMany({ orderBy: { createdAt: 'desc' }, take: 100 });
  const logs = events.map((e) => ({ ...e, payload: tryParse(e.payload) }));
  res.json({ logs });
});
