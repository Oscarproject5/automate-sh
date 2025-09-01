import cron from 'node-cron';
import { enqueueJob } from '../jobs/queue.js';

export function startCron(shopId?: string) {
  // Daily at 2:00 AM
  cron.schedule('0 2 * * *', async () => {
    await enqueueJob('inventory_forecast', { note: 'daily schedule' }, shopId);
  });
}

