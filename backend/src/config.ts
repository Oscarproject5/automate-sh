import 'dotenv/config';

export const config = {
  port: Number(process.env.PORT || 4000),
  env: process.env.NODE_ENV || 'development',
  shopify: {
    webhookSecret: process.env.SHOPIFY_WEBHOOK_SECRET || '',
    accessToken: process.env.SHOPIFY_ACCESS_TOKEN || '',
    apiVersion: process.env.SHOPIFY_API_VERSION || '2024-04'
  },
  ai: {
    provider: (process.env.AI_PROVIDER || 'fake').toLowerCase(),
    openaiKey: process.env.OPENAI_API_KEY || ''
  }
};

