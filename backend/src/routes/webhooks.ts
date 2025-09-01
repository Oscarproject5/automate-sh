import type { Request, Response } from 'express';
import { verifyShopifyHmac } from '../shopify/hmac.js';
import { config } from '../config.js';
import { ensureDefaultShop, prisma } from '../db/prisma.js';
import { enqueueJob } from '../jobs/queue.js';
import { logger } from '../logger.js';

function getHeader(req: Request, name: string) {
  const v = req.header(name) || req.header(name.toLowerCase());
  return Array.isArray(v) ? v[0] : v;
}

export async function shopifyWebhookHandler(req: Request, res: Response) {
  const topic = getHeader(req, 'X-Shopify-Topic') || 'unknown';
  const domain = getHeader(req, 'X-Shopify-Shop-Domain') || 'unknown.myshopify.com';
  const hmac = getHeader(req, 'X-Shopify-Hmac-SHA256') || '';
  const raw = (req as any).rawBody as Buffer;

  if (config.shopify.webhookSecret) {
    const ok = verifyShopifyHmac(raw, hmac, config.shopify.webhookSecret);
    if (!ok) return res.status(401).send('Invalid HMAC');
  }

  let payload: any = {};
  try { payload = JSON.parse(raw.toString('utf8')); } catch {}

  const shop = await ensureDefaultShop(domain);
  await prisma.webhookEvent.create({ data: { topic, payload: JSON.stringify(payload), shopId: shop.id } });

  // Route to jobs based on topic
  try {
    if (topic === 'orders/create') {
      await enqueueJob('order_analyze', { order: payload }, shop.id);
    } else if (topic === 'carts/update' || topic === 'checkouts/update') {
      await enqueueJob('cart_recovery_generate', { cart: payload }, shop.id);
    } else if (topic === 'products/update' || topic === 'products/create') {
      await enqueueJob('product_optimize', { product: payload }, shop.id);
    } else if (topic.includes('reviews/create')) {
      await enqueueJob('review_intel', { review: payload }, shop.id);
    }
  } catch (e) {
    logger.error({ e, topic }, 'Failed to enqueue job');
  }

  return res.status(200).send('ok');
}
