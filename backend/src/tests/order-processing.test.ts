import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import { OrderProcessor } from '../services/orderProcessor';
import { ShopifyWebhook } from '../types/shopify';
import { prisma } from '../lib/prisma';

describe('Order Processing Pipeline', () => {
  let orderProcessor: OrderProcessor;

  beforeEach(() => {
    orderProcessor = new OrderProcessor();
    jest.clearAllMocks();
  });

  describe('Order Creation', () => {
    it('should process new order webhook', async () => {
      const mockOrder: ShopifyWebhook = {
        id: '12345',
        email: 'customer@example.com',
        total_price: '99.99',
        line_items: [
          {
            id: '1',
            title: 'Test Product',
            quantity: 1,
            price: '99.99'
          }
        ],
        created_at: new Date().toISOString(),
        customer: {
          id: '67890',
          email: 'customer@example.com',
          first_name: 'John',
          last_name: 'Doe'
        }
      };

      const result = await orderProcessor.processNewOrder(mockOrder);
      
      expect(result.success).toBe(true);
      expect(result.orderId).toBe('12345');
      expect(result.fraudCheck).toBeDefined();
      expect(result.customerSegment).toBeDefined();
    });

    it('should detect high-risk orders', async () => {
      const suspiciousOrder = {
        id: '99999',
        email: 'suspicious@temp-mail.com',
        total_price: '5000.00',
        shipping_address: {
          country_code: 'XX'
        }
      };

      const result = await orderProcessor.processNewOrder(suspiciousOrder);
      
      expect(result.fraudCheck.risk).toBe('high');
      expect(result.requiresReview).toBe(true);
    });

    it('should handle order processing errors gracefully', async () => {
      const invalidOrder = { id: null };
      
      await expect(orderProcessor.processNewOrder(invalidOrder))
        .rejects.toThrow('Invalid order data');
    });
  });

  describe('Customer Segmentation', () => {
    it('should identify VIP customers', async () => {
      const vipCustomer = {
        total_spent: '10000.00',
        orders_count: 50
      };

      const segment = await orderProcessor.segmentCustomer(vipCustomer);
      expect(segment).toBe('VIP');
    });

    it('should identify new customers', async () => {
      const newCustomer = {
        orders_count: 1,
        created_at: new Date().toISOString()
      };

      const segment = await orderProcessor.segmentCustomer(newCustomer);
      expect(segment).toBe('NEW');
    });
  });

  describe('Inventory Management', () => {
    it('should update inventory after order', async () => {
      const order = {
        line_items: [
          { variant_id: '123', quantity: 2 },
          { variant_id: '456', quantity: 1 }
        ]
      };

      await orderProcessor.updateInventory(order);
      
      const inventory = await prisma.inventory.findMany();
      expect(inventory).toHaveLength(2);
    });

    it('should trigger low stock alert', async () => {
      const lowStockItem = {
        variant_id: '789',
        quantity: 100,
        current_stock: 5
      };

      const alert = await orderProcessor.checkLowStock(lowStockItem);
      expect(alert.triggered).toBe(true);
      expect(alert.type).toBe('LOW_STOCK');
    });
  });
});