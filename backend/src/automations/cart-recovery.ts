import { getAIService } from '../services/ai-service.js';
import { logger } from '../logger.js';
import { prisma } from '../db.js';

export interface AbandonedCart {
  cartToken: string;
  email: string;
  totalValue: number;
  items: Array<{
    title: string;
    quantity: number;
    price: number;
  }>;
  abandonedAt: Date;
  customerHistory?: any;
}

export class CartRecoveryAutomation {
  async processAbandonedCart(cartData: AbandonedCart) {
    logger.info({ cartToken: cartData.cartToken }, 'Processing abandoned cart');
    
    try {
      // Step 1: AI Analysis
      const aiService = getAIService();
      const analysis = await aiService.generateCartRecovery(cartData);
      const strategy = JSON.parse(analysis.content);
      
      // Step 2: Determine recovery approach
      const recoveryPlan = await this.createRecoveryPlan(cartData, strategy);
      
      // Step 3: Schedule recovery messages
      await this.scheduleRecoverySequence(recoveryPlan);
      
      // Step 4: Create A/B test variants
      await this.setupABTest(cartData.email, strategy);
      
      // Step 5: Track recovery metrics
      await this.initializeRecoveryTracking(cartData.cartToken);
      
      // Log automation
      await prisma.automationLog.create({
        data: {
          type: 'cart_recovery',
          entityId: cartData.cartToken,
          status: 'initiated',
          result: strategy,
          createdAt: new Date()
        }
      });
      
      return {
        success: true,
        cartToken: cartData.cartToken,
        strategy
      };
      
    } catch (error) {
      logger.error({ error, cartToken: cartData.cartToken }, 'Cart recovery failed');
      throw error;
    }
  }
  
  private async createRecoveryPlan(cart: AbandonedCart, strategy: any) {
    const plan = {
      cartToken: cart.cartToken,
      email: cart.email,
      sequence: [],
      discount: strategy.optimalDiscount,
      channel: strategy.channel
    };
    
    // Calculate send times based on AI recommendation
    const baseTime = new Date(cart.abandonedAt);
    const hoursToWait = this.parseTimeRecommendation(strategy.bestSendTime);
    
    // First reminder
    const firstReminder = new Date(baseTime);
    firstReminder.setHours(firstReminder.getHours() + hoursToWait);
    
    plan.sequence.push({
      step: 1,
      scheduledFor: firstReminder,
      message: strategy.recoveryMessage,
      discount: 0,
      channel: strategy.channel
    });
    
    // Second reminder with discount
    if (strategy.optimalDiscount > 0) {
      const secondReminder = new Date(firstReminder);
      secondReminder.setHours(secondReminder.getHours() + 24);
      
      plan.sequence.push({
        step: 2,
        scheduledFor: secondReminder,
        message: `Still thinking about it? Here's ${strategy.optimalDiscount}% off!`,
        discount: strategy.optimalDiscount,
        channel: strategy.channel
      });
    }
    
    // Final reminder
    const finalReminder = new Date(firstReminder);
    finalReminder.setHours(finalReminder.getHours() + 72);
    
    plan.sequence.push({
      step: 3,
      scheduledFor: finalReminder,
      message: 'Your items are still waiting for you!',
      discount: strategy.optimalDiscount,
      channel: 'email',
      isFinal: true
    });
    
    return plan;
  }
  
  private async scheduleRecoverySequence(plan: any) {
    for (const step of plan.sequence) {
      await prisma.recoveryMessage.create({
        data: {
          cartToken: plan.cartToken,
          email: plan.email,
          step: step.step,
          message: step.message,
          discount: step.discount,
          channel: step.channel,
          scheduledFor: step.scheduledFor,
          status: 'scheduled',
          isFinal: step.isFinal || false
        }
      });
    }
  }
  
  private async setupABTest(email: string, strategy: any) {
    // Create A/B test variants
    const variants = [
      {
        name: 'control',
        subject: 'You left something behind!',
        message: strategy.recoveryMessage,
        discount: strategy.optimalDiscount
      },
      {
        name: 'urgency',
        subject: 'Hurry! Your cart expires soon',
        message: `${strategy.recoveryMessage} - Only 24 hours left!`,
        discount: strategy.optimalDiscount
      },
      {
        name: 'social_proof',
        subject: 'Others are buying what you left',
        message: `${strategy.recoveryMessage} - 12 others bought this today!`,
        discount: strategy.optimalDiscount
      }
    ];
    
    // Randomly assign variant
    const selectedVariant = variants[Math.floor(Math.random() * variants.length)];
    
    await prisma.abTest.create({
      data: {
        testName: 'cart_recovery',
        email,
        variant: selectedVariant.name,
        content: selectedVariant,
        createdAt: new Date()
      }
    });
  }
  
  private async initializeRecoveryTracking(cartToken: string) {
    await prisma.recoveryTracking.create({
      data: {
        cartToken,
        status: 'active',
        emailsSent: 0,
        opened: false,
        clicked: false,
        recovered: false,
        createdAt: new Date()
      }
    });
  }
  
  private parseTimeRecommendation(timeStr: string): number {
    // Parse strings like "2 hours after abandonment"
    const match = timeStr.match(/(\d+)\s*hour/i);
    return match ? parseInt(match[1]) : 2;
  }
  
  async checkRecoverySuccess(cartToken: string, orderPlaced: boolean) {
    if (orderPlaced) {
      await prisma.recoveryTracking.update({
        where: { cartToken },
        data: {
          recovered: true,
          recoveredAt: new Date(),
          status: 'recovered'
        }
      });
      
      // Cancel remaining scheduled messages
      await prisma.recoveryMessage.updateMany({
        where: {
          cartToken,
          status: 'scheduled'
        },
        data: {
          status: 'cancelled'
        }
      });
      
      logger.info({ cartToken }, 'Cart successfully recovered!');
    }
  }
}

export const cartRecovery = new CartRecoveryAutomation();