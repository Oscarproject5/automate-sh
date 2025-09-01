import express from 'express';
import cors from 'cors';
import { config } from './config.js';
import { logger } from './logger.js';
import bodyParser from 'body-parser';
import { shopifyWebhookHandler } from './routes/webhooks.js';
import { automationsRouter } from './routes/automations.js';
import { metricsRouter } from './routes/metrics.js';
import { inventoryRouter } from './routes/inventory.js';
import { startWorker } from './jobs/worker.js';
import { startCron } from './scheduler/cron.js';

function rawBodySaver(req: any, _res: any, buf: Buffer) {
  if (buf && buf.length) req.rawBody = buf;
}

async function main() {
  const app = express();
  app.use(cors());

  // Standard JSON for normal routes
  app.use(bodyParser.json({ limit: '2mb' }));

  app.get('/health', (_req, res) => res.json({ ok: true }));

  // Shopify webhook route must use raw body to verify HMAC
  app.post('/api/webhooks/shopify', bodyParser.raw({ type: '*/*', verify: rawBodySaver }), shopifyWebhookHandler);

  // API routes
  app.use('/api', automationsRouter);
  app.use('/api', metricsRouter);
  app.use('/api', inventoryRouter);

  const server = app.listen(config.port, () => {
    logger.info({ port: config.port, env: config.env }, 'Backend listening');
  });

  // Background worker and cron
  startWorker();
  startCron();

  const shutdown = () => {
    logger.info('Shutting down');
    server.close(() => process.exit(0));
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  logger.error({ err }, 'Fatal error');
  process.exit(1);
});

