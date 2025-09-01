import { logger } from '../logger.js';
import { prisma } from '../db.js';
import { orderProcessor } from '../automations/order-automation.js';
import { cartRecovery } from '../automations/cart-recovery.js';
import { reviewIntelligence } from '../automations/review-intelligence.js';
import { inventoryForecasting } from '../automations/inventory-forecast.js';
import { productOptimization } from '../automations/product-optimization.js';
import { initAIService } from '../services/ai-service.js';

export interface AutomationTrigger {
  type: 'webhook' | 'schedule' | 'manual' | 'event';
  source: string;
  data: any;
}

export class AutomationOrchestrator {
  private automations: Map<string, any>;
  private activeWorkflows: Map<string, any>;
  
  constructor() {
    this.automations = new Map();
    this.activeWorkflows = new Map();
    this.registerAutomations();
    this.initializeAIService();
  }
  
  private initializeAIService() {
    const provider = process.env.AI_PROVIDER || 'fake';
    const apiKey = process.env.AI_API_KEY;
    const model = process.env.AI_MODEL;
    
    initAIService({
      provider: provider as any,
      apiKey,
      model
    });
    
    logger.info({ provider }, 'AI Service initialized');
  }
  
  private registerAutomations() {
    // Register all automation handlers
    this.automations.set('order_created', this.handleOrderCreated.bind(this));
    this.automations.set('cart_abandoned', this.handleCartAbandoned.bind(this));
    this.automations.set('review_submitted', this.handleReviewSubmitted.bind(this));
    this.automations.set('inventory_check', this.handleInventoryCheck.bind(this));
    this.automations.set('product_updated', this.handleProductUpdated.bind(this));
    
    logger.info('Automation handlers registered');
  }
  
  async processAutomation(trigger: AutomationTrigger) {
    logger.info({ type: trigger.type, source: trigger.source }, 'Processing automation');
    
    try {
      // Check if automation is enabled
      const isEnabled = await this.isAutomationEnabled(trigger.source);
      if (!isEnabled) {
        logger.info({ source: trigger.source }, 'Automation is disabled');
        return { skipped: true, reason: 'disabled' };
      }
      
      // Get handler for this automation
      const handler = this.automations.get(trigger.source);
      if (!handler) {
        logger.warn({ source: trigger.source }, 'No handler found for automation');
        return { error: 'No handler found' };
      }
      
      // Create workflow instance
      const workflowId = this.generateWorkflowId();
      this.activeWorkflows.set(workflowId, {
        id: workflowId,
        trigger,
        startTime: new Date(),
        status: 'running'
      });
      
      // Execute automation
      const result = await handler(trigger.data);
      
      // Update workflow status
      this.activeWorkflows.set(workflowId, {
        ...this.activeWorkflows.get(workflowId),
        endTime: new Date(),
        status: 'completed',
        result
      });
      
      // Log execution
      await this.logExecution(workflowId, trigger, result);
      
      return result;
      
    } catch (error) {
      logger.error({ error, trigger }, 'Automation failed');
      
      // Update workflow status
      const workflowId = Array.from(this.activeWorkflows.keys()).pop();
      if (workflowId) {
        this.activeWorkflows.set(workflowId, {
          ...this.activeWorkflows.get(workflowId),
          endTime: new Date(),
          status: 'failed',
          error: error.message
        });
      }
      
      throw error;
    }
  }
  
  private async handleOrderCreated(data: any) {
    logger.info({ orderId: data.id }, 'Handling order created automation');
    
    return await orderProcessor.processNewOrder({
      orderId: data.id,
      customerEmail: data.email,
      orderTotal: data.total_price,
      items: data.line_items?.map((item: any) => ({
        title: item.title,
        quantity: item.quantity,
        price: item.price
      })) || [],
      customerData: data.customer
    });
  }
  
  private async handleCartAbandoned(data: any) {
    logger.info({ cartToken: data.token }, 'Handling cart abandoned automation');
    
    return await cartRecovery.processAbandonedCart({
      cartToken: data.token,
      email: data.email,
      totalValue: data.total_price,
      items: data.line_items?.map((item: any) => ({
        title: item.title,
        quantity: item.quantity,
        price: item.price
      })) || [],
      abandonedAt: new Date(data.updated_at),
      customerHistory: data.customer
    });
  }
  
  private async handleReviewSubmitted(data: any) {
    logger.info({ reviewId: data.id }, 'Handling review submitted automation');
    
    return await reviewIntelligence.analyzeReview({
      reviewId: data.id,
      productId: data.product_id,
      customerEmail: data.email,
      rating: data.rating,
      title: data.title,
      content: data.body,
      verified: data.verified || false,
      createdAt: new Date(data.created_at)
    });
  }
  
  private async handleInventoryCheck(data: any) {
    logger.info('Handling inventory check automation');
    
    return await inventoryForecasting.forecastInventory();
  }
  
  private async handleProductUpdated(data: any) {
    logger.info({ productId: data.id }, 'Handling product updated automation');
    
    return await productOptimization.optimizeProduct({
      id: data.id,
      title: data.title,
      description: data.body_html,
      tags: data.tags?.split(',') || [],
      price: parseFloat(data.variants?.[0]?.price || 0),
      compareAtPrice: parseFloat(data.variants?.[0]?.compare_at_price || 0),
      vendor: data.vendor,
      category: data.product_type,
      images: data.images?.map((img: any) => img.src) || [],
      variants: data.variants?.map((v: any) => ({
        title: v.title,
        price: parseFloat(v.price),
        inventory: v.inventory_quantity
      })) || []
    });
  }
  
  private async isAutomationEnabled(source: string): Promise<boolean> {
    const config = await prisma.automationConfig.findUnique({
      where: { key: source }
    });
    
    return config?.enabled ?? true; // Default to enabled
  }
  
  private generateWorkflowId(): string {
    return `wf_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
  
  private async logExecution(workflowId: string, trigger: AutomationTrigger, result: any) {
    await prisma.workflowExecution.create({
      data: {
        workflowId,
        trigger: trigger.source,
        triggerData: trigger.data,
        result,
        status: result.success ? 'completed' : 'failed',
        executedAt: new Date()
      }
    });
  }
  
  async getActiveWorkflows() {
    return Array.from(this.activeWorkflows.values());
  }
  
  async getAutomationStats() {
    const executions = await prisma.workflowExecution.findMany({
      where: {
        executedAt: {
          gte: new Date(Date.now() - 24 * 60 * 60 * 1000) // Last 24 hours
        }
      }
    });
    
    const stats = {
      total: executions.length,
      successful: executions.filter(e => e.status === 'completed').length,
      failed: executions.filter(e => e.status === 'failed').length,
      byType: {} as Record<string, number>
    };
    
    executions.forEach(e => {
      stats.byType[e.trigger] = (stats.byType[e.trigger] || 0) + 1;
    });
    
    return stats;
  }
  
  async toggleAutomation(key: string, enabled: boolean) {
    await prisma.automationConfig.upsert({
      where: { key },
      update: { enabled },
      create: { key, enabled }
    });
    
    logger.info({ key, enabled }, 'Automation toggled');
    return { key, enabled };
  }
  
  // Method to integrate with n8n when needed
  async triggerN8nWorkflow(workflowId: string, data: any) {
    logger.info({ workflowId }, 'Triggering n8n workflow for external integration');
    
    // This is where you'd call n8n webhook when needed for:
    // - Gmail integration
    // - Complex multi-API orchestrations
    // - External service integrations
    
    const webhookUrl = process.env.N8N_WEBHOOK_URL;
    if (!webhookUrl) {
      logger.warn('n8n webhook URL not configured');
      return { skipped: true, reason: 'n8n not configured' };
    }
    
    try {
      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          workflowId,
          data,
          timestamp: new Date().toISOString()
        })
      });
      
      const result = await response.json();
      
      logger.info({ workflowId, result }, 'n8n workflow triggered successfully');
      return result;
      
    } catch (error) {
      logger.error({ error, workflowId }, 'Failed to trigger n8n workflow');
      throw error;
    }
  }
}

// Singleton instance
export const orchestrator = new AutomationOrchestrator();