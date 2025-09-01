import { Router } from 'express';
import { prisma } from '../db/prisma.js';
import { logger } from '../logger.js';

export const inventoryRouter = Router();

// POST /api/inventory/forecast
inventoryRouter.post('/inventory/forecast', async (req, res) => {
  try {
    const { inventory_data, ai_forecast, timestamp } = req.body;
    
    // Log the forecast data
    logger.info({ 
      forecast: ai_forecast,
      timestamp 
    }, 'Inventory forecast received');
    
    // For now, just log without database (you can enable DB later)
    res.json({ 
      success: true, 
      message: 'Forecast received and logged',
      timestamp: timestamp || new Date().toISOString()
    });
  } catch (error) {
    logger.error({ error }, 'Failed to process inventory forecast');
    res.status(500).json({ error: 'Failed to process forecast' });
  }
});

// POST /api/inventory/alert
inventoryRouter.post('/inventory/alert', async (req, res) => {
  try {
    const { low_stock_items, alert, timestamp } = req.body;
    
    logger.warn({ items: low_stock_items }, 'Low stock alert');
    
    res.json({ 
      success: true, 
      message: 'Alert logged',
      items_count: low_stock_items?.length || 0
    });
  } catch (error) {
    logger.error({ error }, 'Failed to process alert');
    res.status(500).json({ error: 'Failed to process alert' });
  }
});