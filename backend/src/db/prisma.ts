import { PrismaClient } from '@prisma/client';
import { logger } from '../logger.js';

export const prisma = new PrismaClient();

export async function ensureDefaultShop(domain: string) {
  const existing = await prisma.shop.findUnique({ where: { domain } });
  if (existing) return existing;
  const shop = await prisma.shop.create({ data: { domain } });
  // Seed default automation toggles (8 workflows from diagram)
  const keys = [
    'order_ai_analysis',
    'predictive_inventory',
    'smart_cart_recovery',
    'review_sentiment',
    'customer_intent_support',
    'trend_detection',
    'product_optimization',
    'ai_marketing'
  ];
  await prisma.automationSetting.createMany({
    data: keys.map((key) => ({ shopId: shop.id, key, enabled: false }))
  });
  logger.info({ domain }, 'Seeded default automation settings');
  return shop;
}

