import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import { CartRecoveryService } from '../services/cartRecovery';
import { EmailService } from '../services/email';
import { prisma } from '../lib/prisma';

describe('Cart Recovery Pipeline', () => {
  let cartRecovery: CartRecoveryService;
  let emailService: EmailService;

  beforeEach(() => {
    cartRecovery = new CartRecoveryService();
    emailService = new EmailService();
    jest.clearAllMocks();
  });

  describe('Abandoned Cart Detection', () => {
    it('should identify abandoned carts after 1 hour', async () => {
      const abandonedCarts = await cartRecovery.findAbandonedCarts({
        timeThreshold: 60 // minutes
      });

      expect(abandonedCarts).toBeDefined();
      expect(Array.isArray(abandonedCarts)).toBe(true);
    });

    it('should not flag active carts as abandoned', async () => {
      const recentCart = {
        id: 'cart123',
        updated_at: new Date(Date.now() - 30 * 60 * 1000), // 30 minutes ago
        customer_email: 'active@example.com'
      };

      const isAbandoned = await cartRecovery.isCartAbandoned(recentCart);
      expect(isAbandoned).toBe(false);
    });

    it('should calculate cart value correctly', async () => {
      const cart = {
        line_items: [
          { price: '29.99', quantity: 2 },
          { price: '49.99', quantity: 1 }
        ]
      };

      const value = cartRecovery.calculateCartValue(cart);
      expect(value).toBe(109.97);
    });
  });

  describe('Recovery Email Campaigns', () => {
    it('should send first recovery email after 1 hour', async () => {
      const abandonedCart = {
        id: 'cart456',
        customer_email: 'customer@example.com',
        abandoned_at: new Date(Date.now() - 60 * 60 * 1000)
      };

      const emailSent = await cartRecovery.sendRecoveryEmail(abandonedCart, 1);
      
      expect(emailSent.success).toBe(true);
      expect(emailSent.template).toBe('cart_recovery_1');
      expect(emailSent.discount).toBe(0);
    });

    it('should send second email with 10% discount after 24 hours', async () => {
      const abandonedCart = {
        id: 'cart789',
        customer_email: 'customer@example.com',
        abandoned_at: new Date(Date.now() - 24 * 60 * 60 * 1000)
      };

      const emailSent = await cartRecovery.sendRecoveryEmail(abandonedCart, 2);
      
      expect(emailSent.success).toBe(true);
      expect(emailSent.template).toBe('cart_recovery_2');
      expect(emailSent.discount).toBe(10);
    });

    it('should not send more than 3 recovery emails', async () => {
      const cart = {
        id: 'cart999',
        recovery_emails_sent: 3
      };

      const shouldSend = await cartRecovery.shouldSendRecoveryEmail(cart);
      expect(shouldSend).toBe(false);
    });
  });

  describe('Recovery Metrics', () => {
    it('should track recovery success rate', async () => {
      const metrics = await cartRecovery.getRecoveryMetrics({
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-01-31')
      });

      expect(metrics).toHaveProperty('totalAbandoned');
      expect(metrics).toHaveProperty('totalRecovered');
      expect(metrics).toHaveProperty('recoveryRate');
      expect(metrics).toHaveProperty('revenueRecovered');
    });

    it('should calculate ROI of recovery campaigns', async () => {
      const roi = await cartRecovery.calculateRecoveryROI({
        emailsSent: 100,
        cartsRecovered: 25,
        averageOrderValue: 150,
        emailCost: 0.01
      });

      expect(roi.revenue).toBe(3750);
      expect(roi.cost).toBe(1);
      expect(roi.roi).toBe(3749);
    });
  });

  describe('Personalization', () => {
    it('should personalize recovery message based on cart contents', async () => {
      const cart = {
        line_items: [
          { product_type: 'Electronics', title: 'Laptop' }
        ],
        customer: {
          first_name: 'John',
          purchase_history: ['Electronics']
        }
      };

      const message = await cartRecovery.personalizeMessage(cart);
      
      expect(message).toContain('John');
      expect(message).toContain('Laptop');
      expect(message).toContain('Electronics');
    });

    it('should use different strategies for high-value carts', async () => {
      const highValueCart = {
        total_price: '1500.00',
        customer_email: 'vip@example.com'
      };

      const strategy = await cartRecovery.getRecoveryStrategy(highValueCart);
      
      expect(strategy.priority).toBe('high');
      expect(strategy.maxDiscount).toBe(20);
      expect(strategy.includesPhoneCall).toBe(true);
    });
  });
});