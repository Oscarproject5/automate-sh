import { config } from '../config.js';

type FetchOptions = {
  method?: string;
  path: string;
  shopDomain: string;
  body?: any;
};

export async function shopifyRequest<T = any>({ method = 'GET', path, shopDomain, body }: FetchOptions): Promise<T> {
  const url = `https://${shopDomain}/admin/api/${config.shopify.apiVersion}/${path}`;
  const res = await fetch(url, {
    method,
    headers: {
      'Content-Type': 'application/json',
      'X-Shopify-Access-Token': config.shopify.accessToken
    },
    body: body ? JSON.stringify(body) : undefined
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Shopify API error ${res.status}: ${text}`);
  }
  return (await res.json()) as T;
}

