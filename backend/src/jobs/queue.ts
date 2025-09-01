import { prisma } from '../db/prisma.js';
import type { JobPayload, JobType } from './definitions.js';

export async function enqueueJob(type: JobType, payload: JobPayload, shopId?: string) {
  const stored = typeof payload === 'string' ? payload : JSON.stringify(payload);
  await prisma.job.create({ data: { type, payload: stored, shopId } });
}

export async function getNextJob() {
  // Simple single-worker fetch; for production use DB-level locks
  const job = await prisma.job.findFirst({ where: { status: 'queued' }, orderBy: { createdAt: 'asc' } });
  if (!job) return null;
  await prisma.job.update({ where: { id: job.id }, data: { status: 'processing', attempts: { increment: 1 } } });
  return job;
}

export async function completeJob(id: string) {
  await prisma.job.update({ where: { id }, data: { status: 'completed' } });
}

export async function failJob(id: string, error: string) {
  await prisma.job.update({ where: { id }, data: { status: 'failed', lastError: error } });
}
