import { createHmac, timingSafeEqual } from 'node:crypto';

export function verifyShopifyHmac(rawBody: Buffer, hmacHeader: string | undefined, secret: string): boolean {
  if (!hmacHeader || !secret) return false;
  const digest = createHmac('sha256', secret).update(rawBody).digest('base64');
  try {
    const a = Buffer.from(digest, 'utf8');
    const b = Buffer.from(hmacHeader, 'utf8');
    return a.length === b.length && timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

