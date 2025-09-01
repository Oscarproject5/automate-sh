import { getAIService } from '../services/ai-service.js';
import { logger } from '../logger.js';
import { prisma } from '../db.js';

export interface OrderAutomation {
  orderId: string;
  customerEmail: string;
  orderTotal: number;
  items: Array<{
    title: string;
    quantity: number;
    price: number;
  }>;
  customerData?: any;
}

export class OrderProcessor {
  async processNewOrder(orderData: OrderAutomation) {
    logger.info({ orderId: orderData.orderId }, 'Processing new order automation');
    
    try {
      // Step 1: AI Analysis
      const aiService = getAIService();
      const analysis = await aiService.analyzeOrder(orderData);
      const aiResult = JSON.parse(analysis.content);
      
      // Step 2: Fraud Detection
      if (aiResult.fraudScore > 70) {
        await this.flagForReview(orderData.orderId, aiResult.fraudScore);
      }
      
      // Step 3: Customer Segmentation
      await this.updateCustomerSegment(orderData.customerEmail, aiResult.customerLTV);
      
      // Step 4: Personalized Communication
      await this.sendPersonalizedThankYou(orderData.customerEmail, aiResult.thankYouMessage);
      
      // Step 5: Schedule Upsell Campaign
      await this.scheduleUpsellCampaign(
        orderData.customerEmail,
        aiResult.upsellRecommendations,
        aiResult.nextPurchasePrediction
      );
      
      // Step 6: Update Analytics
      await this.updateOrderAnalytics(orderData.orderId, aiResult);
      
      // Store automation result
      await prisma.automationLog.create({
        data: {
          type: 'order_processing',
          entityId: orderData.orderId,
          status: 'completed',
          result: aiResult,
          createdAt: new Date()
        }
      });
      
      return {
        success: true,
        orderId: orderData.orderId,
        analysis: aiResult
      };
      
    } catch (error) {
      logger.error({ error, orderId: orderData.orderId }, 'Order automation failed');
      
      await prisma.automationLog.create({
        data: {
          type: 'order_processing',
          entityId: orderData.orderId,
          status: 'failed',
          error: error.message,
          createdAt: new Date()
        }
      });
      
      throw error;
    }
  }
  
  private async flagForReview(orderId: string, fraudScore: number) {
    logger.warn({ orderId, fraudScore }, 'Order flagged for fraud review');
    
    // In production: integrate with Shopify API to add order tags/notes
    await prisma.alert.create({
      data: {
        type: 'fraud_alert',
        severity: 'high',
        title: `Order ${orderId} flagged for review`,
        description: `Fraud score: ${fraudScore}/100`,
        metadata: { orderId, fraudScore },
        createdAt: new Date()
      }
    });
  }
  
  private async updateCustomerSegment(email: string, ltv: string) {
    // Update customer profile with LTV prediction
    const ltvValue = parseFloat(ltv.replace(/[^0-9.]/g, ''));
    
    let segment = 'standard';
    if (ltvValue > 5000) segment = 'vip';
    else if (ltvValue > 2000) segment = 'premium';
    else if (ltvValue > 500) segment = 'valued';
    
    await prisma.customer.upsert({
      where: { email },
      update: { 
        segment,
        predictedLtv: ltvValue,
        lastOrderDate: new Date()
      },
      create: {
        email,
        segment,
        predictedLtv: ltvValue,
        lastOrderDate: new Date()
      }
    });
  }
  
  private async sendPersonalizedThankYou(email: string, message: string) {
    // Queue email for sending
    await prisma.emailQueue.create({
      data: {
        to: email,
        subject: 'Thank You for Your Order!',
        body: message,
        template: 'order_confirmation',
        scheduledFor: new Date(),
        status: 'pending'
      }
    });
  }
  
  private async scheduleUpsellCampaign(
    email: string, 
    recommendations: string[], 
    timing: string
  ) {
    // Parse timing (e.g., "30-45 days" -> schedule for 37 days)
    const daysMatch = timing.match(/(\d+)/);
    const daysToWait = daysMatch ? parseInt(daysMatch[1]) + 7 : 30;
    
    const scheduledDate = new Date();
    scheduledDate.setDate(scheduledDate.getDate() + daysToWait);
    
    await prisma.campaign.create({
      data: {
        type: 'upsell',
        targetEmail: email,
        products: recommendations,
        scheduledFor: scheduledDate,
        status: 'scheduled'
      }
    });
  }
  
  private async updateOrderAnalytics(orderId: string, analysis: any) {
    await prisma.orderAnalytics.create({
      data: {
        orderId,
        fraudScore: analysis.fraudScore,
        customerLtv: analysis.customerLTV,
        nextPurchasePrediction: analysis.nextPurchasePrediction,
        processedAt: new Date()
      }
    });
  }
}

export const orderProcessor = new OrderProcessor();