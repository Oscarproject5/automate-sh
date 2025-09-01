import { completeJob, failJob, getNextJob } from './queue.js';
import { prisma } from '../db/prisma.js';
import { getAI } from '../ai/provider.js';
import { logger } from '../logger.js';

function parsePayload(input: unknown): any {
  if (typeof input === 'string') {
    try { return JSON.parse(input); } catch { return {}; }
  }
  return input ?? {};
}

async function processOrderAnalyze(job: any, payload: any) {
  // Stub: record an AI insight placeholder
  await prisma.aIContent.create({
    data: {
      shopId: job.shopId || undefined,
      type: 'order_insight',
      content: 'Order analyzed; no issues detected (stub).',
      meta: JSON.stringify(payload)
    }
  });
}

async function processCartRecovery(job: any, payload: any) {
  const ai = getAI();
  const prompt = `Write a short, friendly cart recovery message for customer ${payload?.customer?.email || ''} about products ${JSON.stringify(payload?.line_items || [])}.`;
  const text = await ai.generateText({ prompt });
  await prisma.aIContent.create({
    data: {
      shopId: job.shopId || undefined,
      type: 'cart_recovery_copy',
      content: text,
      meta: JSON.stringify(payload)
    }
  });
}

async function processProductOptimize(job: any, payload: any) {
  const ai = getAI();
  const titlePrompt = `Generate an SEO-optimized title for product: ${payload?.product?.title || ''}.`;
  const descPrompt = `Write a persuasive product description for: ${payload?.product?.title || ''} with details: ${JSON.stringify(payload?.product || {})}.`;
  const [title, description] = await Promise.all([
    ai.generateText({ prompt: titlePrompt }),
    ai.generateText({ prompt: descPrompt })
  ]);
  await prisma.aIContent.createMany({
    data: [
      { shopId: job.shopId || undefined, type: 'product_title', content: title, meta: JSON.stringify(payload) },
      { shopId: job.shopId || undefined, type: 'product_description', content: description, meta: JSON.stringify(payload) }
    ]
  });
}

async function processReviewIntel(job: any, payload: any) {
  const ai = getAI();
  const prompt = `Analyze this product review for sentiment (0-100) and key topics, then draft a polite response. Review: ${payload?.review?.body || ''}`;
  const text = await ai.generateText({ prompt });
  await prisma.aIContent.create({ data: { shopId: job.shopId || undefined, type: 'review_insight', content: text, meta: JSON.stringify(payload) } });
}

async function processInventoryForecast(job: any, payload: any) {
  // Stub: record forecast note
  await prisma.aIContent.create({ data: { shopId: job.shopId || undefined, type: 'inventory_forecast', content: 'Forecast generated (stub).', meta: JSON.stringify(payload) } });
}

async function handleJob(job: any) {
  const payload = parsePayload(job.payload);
  switch (job.type) {
    case 'order_analyze':
      await processOrderAnalyze(job, payload); break;
    case 'cart_recovery_generate':
      await processCartRecovery(job, payload); break;
    case 'product_optimize':
      await processProductOptimize(job, payload); break;
    case 'review_intel':
      await processReviewIntel(job, payload); break;
    case 'inventory_forecast':
      await processInventoryForecast(job, payload); break;
    default:
      logger.warn({ type: job.type }, 'Unknown job type');
  }
}

export async function startWorker() {
  // Polling loop for MVP; production should use better coordination
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const job = await getNextJob();
    if (!job) {
      await new Promise((r) => setTimeout(r, 1000));
      continue;
    }
    try {
      await handleJob(job);
      await completeJob(job.id);
    } catch (err: any) {
      await failJob(job.id, err?.message || String(err));
      logger.error({ err }, 'Job failed');
    }
  }
}
