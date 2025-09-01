import { Router } from 'express';
import { ensureDefaultShop, prisma } from '../db/prisma.js';

export const automationsRouter = Router();

// For MVP we assume a single shop; tweak to pass domain via query
const DEFAULT_DOMAIN = 'example.myshopify.com';

automationsRouter.get('/settings', async (req, res) => {
  const domain = (req.query.domain as string) || DEFAULT_DOMAIN;
  const shop = await ensureDefaultShop(domain);
  const settings = await prisma.automationSetting.findMany({ where: { shopId: shop.id }, orderBy: { key: 'asc' } });
  res.json({ shop: domain, settings });
});

automationsRouter.post('/settings/toggle', async (req, res) => {
  const domain = (req.query.domain as string) || DEFAULT_DOMAIN;
  const { key, enabled } = req.body as { key: string; enabled: boolean };
  if (!key) return res.status(400).json({ error: 'key required' });
  const shop = await ensureDefaultShop(domain);
  const setting = await prisma.automationSetting.upsert({
    where: { shopId_key: { shopId: shop.id, key } },
    update: { enabled: !!enabled },
    create: { shopId: shop.id, key, enabled: !!enabled }
  });
  res.json({ ok: true, setting });
});

