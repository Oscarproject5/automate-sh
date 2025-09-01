import { getAIService } from '../services/ai-service.js';
import { logger } from '../logger.js';
import { prisma } from '../db.js';

export interface InventoryItem {
  sku: string;
  productId: string;
  currentStock: number;
  salesHistory: Array<{
    date: Date;
    quantity: number;
  }>;
  leadTime: number;
  cost: number;
  price: number;
}

export class InventoryForecasting {
  async forecastInventory() {
    logger.info('Starting inventory forecasting automation');
    
    try {
      // Get all products with inventory data
      const inventory = await this.getInventoryData();
      
      // Analyze each product
      const forecasts = [];
      for (const item of inventory) {
        const forecast = await this.forecastProduct(item);
        forecasts.push(forecast);
      }
      
      // Generate purchase orders for low stock items
      const purchaseOrders = await this.generatePurchaseOrders(forecasts);
      
      // Create alerts for critical items
      await this.createInventoryAlerts(forecasts);
      
      // Update inventory dashboard metrics
      await this.updateDashboardMetrics(forecasts);
      
      return {
        success: true,
        totalProducts: forecasts.length,
        lowStockItems: forecasts.filter(f => f.needsReorder).length,
        purchaseOrders: purchaseOrders.length
      };
      
    } catch (error) {
      logger.error({ error }, 'Inventory forecasting failed');
      throw error;
    }
  }
  
  private async getInventoryData(): Promise<InventoryItem[]> {
    // In production: fetch from Shopify API
    // For now, using mock data
    const products = await prisma.product.findMany({
      include: {
        salesHistory: {
          orderBy: { date: 'desc' },
          take: 90 // Last 90 days
        }
      }
    });
    
    return products.map(p => ({
      sku: p.sku,
      productId: p.id,
      currentStock: p.currentStock || 0,
      salesHistory: p.salesHistory || [],
      leadTime: p.leadTime || 14,
      cost: p.cost || 0,
      price: p.price || 0
    }));
  }
  
  private async forecastProduct(item: InventoryItem) {
    // Prepare historical data for AI
    const historicalData = {
      sku: item.sku,
      currentStock: item.currentStock,
      dailySales: this.calculateDailySales(item.salesHistory),
      weeklyPattern: this.analyzeWeeklyPattern(item.salesHistory),
      monthlyTrend: this.analyzeMonthlyTrend(item.salesHistory),
      leadTime: item.leadTime
    };
    
    // Get AI forecast
    const aiService = getAIService();
    const analysis = await aiService.forecastInventory(historicalData);
    const forecast = JSON.parse(analysis.content);
    
    // Calculate key metrics
    const avgDailySales = historicalData.dailySales;
    const daysOfStock = item.currentStock / avgDailySales;
    const reorderPoint = avgDailySales * item.leadTime * 1.5; // 50% safety buffer
    const needsReorder = item.currentStock <= reorderPoint;
    
    // Store forecast
    await prisma.inventoryForecast.create({
      data: {
        sku: item.sku,
        productId: item.productId,
        currentStock: item.currentStock,
        predictedDemand30Days: forecast.demandForecast?.next30Days || avgDailySales * 30,
        reorderPoint: Math.ceil(reorderPoint),
        optimalStock: forecast.optimalStockLevels?.[item.sku] || reorderPoint * 2,
        daysOfStock: Math.floor(daysOfStock),
        needsReorder,
        seasonalFactor: forecast.seasonalPatterns || 'normal',
        confidence: 0.85,
        forecastDate: new Date()
      }
    });
    
    return {
      sku: item.sku,
      productId: item.productId,
      currentStock: item.currentStock,
      reorderPoint,
      needsReorder,
      daysOfStock,
      forecast,
      suggestedOrderQuantity: this.calculateOrderQuantity(item, forecast)
    };
  }
  
  private calculateDailySales(salesHistory: any[]): number {
    if (salesHistory.length === 0) return 0;
    
    const totalSales = salesHistory.reduce((sum, sale) => sum + sale.quantity, 0);
    const days = salesHistory.length;
    
    return totalSales / days;
  }
  
  private analyzeWeeklyPattern(salesHistory: any[]): Record<string, number> {
    const pattern: Record<string, number> = {
      monday: 0, tuesday: 0, wednesday: 0, thursday: 0,
      friday: 0, saturday: 0, sunday: 0
    };
    
    const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    
    salesHistory.forEach(sale => {
      const dayName = days[new Date(sale.date).getDay()];
      pattern[dayName] += sale.quantity;
    });
    
    return pattern;
  }
  
  private analyzeMonthlyTrend(salesHistory: any[]): string {
    if (salesHistory.length < 30) return 'insufficient_data';
    
    const recent = salesHistory.slice(0, 30).reduce((sum, s) => sum + s.quantity, 0);
    const previous = salesHistory.slice(30, 60).reduce((sum, s) => sum + s.quantity, 0);
    
    if (recent > previous * 1.2) return 'increasing';
    if (recent < previous * 0.8) return 'decreasing';
    return 'stable';
  }
  
  private calculateOrderQuantity(item: InventoryItem, forecast: any): number {
    const targetStock = forecast.optimalStockLevels?.[item.sku] || 
                       item.currentStock * 2;
    const orderQuantity = Math.max(0, targetStock - item.currentStock);
    
    // Round to standard order quantities (dozens, cases, etc.)
    if (orderQuantity > 100) {
      return Math.ceil(orderQuantity / 100) * 100;
    } else if (orderQuantity > 12) {
      return Math.ceil(orderQuantity / 12) * 12;
    }
    
    return orderQuantity;
  }
  
  private async generatePurchaseOrders(forecasts: any[]) {
    const purchaseOrders = [];
    const needsReorder = forecasts.filter(f => f.needsReorder);
    
    // Group by supplier (in production, would group by actual supplier)
    const supplierGroups = this.groupBySupplier(needsReorder);
    
    for (const [supplier, items] of Object.entries(supplierGroups)) {
      const orderItems = items.map((item: any) => ({
        sku: item.sku,
        quantity: item.suggestedOrderQuantity,
        unitCost: 10, // Mock cost
        totalCost: item.suggestedOrderQuantity * 10
      }));
      
      const totalCost = orderItems.reduce((sum, item) => sum + item.totalCost, 0);
      
      const po = await prisma.purchaseOrder.create({
        data: {
          supplier,
          items: orderItems,
          totalCost,
          status: 'draft',
          expectedDelivery: this.calculateExpectedDelivery(14), // 14 day lead time
          createdAt: new Date()
        }
      });
      
      purchaseOrders.push(po);
    }
    
    return purchaseOrders;
  }
  
  private groupBySupplier(items: any[]): Record<string, any[]> {
    // In production: group by actual supplier
    // For now, mock grouping
    return {
      'default_supplier': items
    };
  }
  
  private calculateExpectedDelivery(leadTimeDays: number): Date {
    const delivery = new Date();
    delivery.setDate(delivery.getDate() + leadTimeDays);
    return delivery;
  }
  
  private async createInventoryAlerts(forecasts: any[]) {
    // Critical: less than 3 days of stock
    const critical = forecasts.filter(f => f.daysOfStock < 3);
    
    for (const item of critical) {
      await prisma.alert.create({
        data: {
          type: 'inventory_critical',
          severity: 'critical',
          title: `Critical stock level: ${item.sku}`,
          description: `Only ${item.daysOfStock} days of stock remaining`,
          metadata: {
            sku: item.sku,
            currentStock: item.currentStock,
            daysOfStock: item.daysOfStock
          },
          createdAt: new Date()
        }
      });
    }
    
    // Warning: less than 7 days of stock
    const warning = forecasts.filter(f => f.daysOfStock >= 3 && f.daysOfStock < 7);
    
    for (const item of warning) {
      await prisma.alert.create({
        data: {
          type: 'inventory_warning',
          severity: 'medium',
          title: `Low stock warning: ${item.sku}`,
          description: `${item.daysOfStock} days of stock remaining`,
          metadata: {
            sku: item.sku,
            currentStock: item.currentStock,
            daysOfStock: item.daysOfStock
          },
          createdAt: new Date()
        }
      });
    }
  }
  
  private async updateDashboardMetrics(forecasts: any[]) {
    const metrics = {
      totalProducts: forecasts.length,
      criticalItems: forecasts.filter(f => f.daysOfStock < 3).length,
      lowStockItems: forecasts.filter(f => f.needsReorder).length,
      healthyItems: forecasts.filter(f => f.daysOfStock > 14).length,
      averageDaysOfStock: forecasts.reduce((sum, f) => sum + f.daysOfStock, 0) / forecasts.length
    };
    
    await prisma.dashboardMetric.upsert({
      where: { key: 'inventory_health' },
      update: {
        value: metrics,
        updatedAt: new Date()
      },
      create: {
        key: 'inventory_health',
        value: metrics,
        updatedAt: new Date()
      }
    });
  }
}

export const inventoryForecasting = new InventoryForecasting();