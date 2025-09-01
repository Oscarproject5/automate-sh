import { getAIService } from '../services/ai-service.js';
import { logger } from '../logger.js';
import { prisma } from '../db.js';

export interface ProductData {
  id: string;
  title: string;
  description: string;
  tags: string[];
  price: number;
  compareAtPrice?: number;
  vendor: string;
  category: string;
  images: string[];
  seoTitle?: string;
  seoDescription?: string;
  variants?: Array<{
    title: string;
    price: number;
    inventory: number;
  }>;
  analytics?: {
    views: number;
    addToCart: number;
    purchases: number;
    conversionRate: number;
  };
}

export class ProductOptimization {
  async optimizeProduct(product: ProductData) {
    logger.info({ productId: product.id }, 'Optimizing product with AI');
    
    try {
      // Step 1: AI Analysis and Optimization
      const aiService = getAIService();
      const optimization = await aiService.optimizeProduct(product);
      const suggestions = JSON.parse(optimization.content);
      
      // Step 2: Optimize SEO elements
      const seoOptimized = await this.optimizeSEO(product, suggestions);
      
      // Step 3: Dynamic pricing analysis
      const pricingStrategy = await this.analyzePricing(product, suggestions);
      
      // Step 4: Generate bundle recommendations
      const bundles = await this.generateBundles(product, suggestions);
      
      // Step 5: Create A/B test variants
      await this.createABTestVariants(product, suggestions);
      
      // Step 6: Update product listing
      await this.updateProductListing(product.id, seoOptimized, pricingStrategy);
      
      // Log optimization
      await prisma.automationLog.create({
        data: {
          type: 'product_optimization',
          entityId: product.id,
          status: 'completed',
          result: {
            suggestions,
            seoOptimized,
            pricingStrategy,
            bundles
          },
          createdAt: new Date()
        }
      });
      
      return {
        success: true,
        productId: product.id,
        optimizations: {
          seo: seoOptimized,
          pricing: pricingStrategy,
          bundles
        }
      };
      
    } catch (error) {
      logger.error({ error, productId: product.id }, 'Product optimization failed');
      throw error;
    }
  }
  
  private async optimizeSEO(product: ProductData, suggestions: any) {
    const optimized = {
      title: suggestions.optimizedTitle || product.title,
      description: suggestions.description || product.description,
      tags: suggestions.tags || product.tags,
      seoTitle: this.generateSEOTitle(suggestions.optimizedTitle || product.title),
      seoDescription: this.generateSEODescription(suggestions.description || product.description),
      keywords: this.extractKeywords(suggestions)
    };
    
    // Store SEO optimization
    await prisma.seoOptimization.create({
      data: {
        productId: product.id,
        originalTitle: product.title,
        optimizedTitle: optimized.title,
        originalDescription: product.description,
        optimizedDescription: optimized.description,
        tags: optimized.tags,
        keywords: optimized.keywords,
        createdAt: new Date()
      }
    });
    
    return optimized;
  }
  
  private generateSEOTitle(title: string): string {
    // Ensure SEO title is under 60 characters
    if (title.length <= 60) return title;
    
    const truncated = title.substring(0, 57) + '...';
    return truncated;
  }
  
  private generateSEODescription(description: string): string {
    // Ensure SEO description is under 160 characters
    if (description.length <= 160) return description;
    
    const truncated = description.substring(0, 157) + '...';
    return truncated;
  }
  
  private extractKeywords(suggestions: any): string[] {
    const keywords = [];
    
    if (suggestions.tags) {
      keywords.push(...suggestions.tags);
    }
    
    // Extract keywords from title
    if (suggestions.optimizedTitle) {
      const titleWords = suggestions.optimizedTitle
        .toLowerCase()
        .split(' ')
        .filter((word: string) => word.length > 3);
      keywords.push(...titleWords);
    }
    
    return [...new Set(keywords)]; // Remove duplicates
  }
  
  private async analyzePricing(product: ProductData, suggestions: any) {
    const suggestedPrice = parseFloat(
      suggestions.dynamicPrice?.replace(/[^0-9.]/g, '') || product.price
    );
    
    // Calculate pricing strategy
    const strategy = {
      currentPrice: product.price,
      suggestedPrice,
      priceChange: ((suggestedPrice - product.price) / product.price * 100).toFixed(2),
      reasoning: this.getPricingReasoning(product, suggestedPrice),
      competitorAnalysis: await this.analyzeCompetitorPricing(product),
      elasticity: this.calculatePriceElasticity(product)
    };
    
    // Store pricing analysis
    await prisma.pricingAnalysis.create({
      data: {
        productId: product.id,
        currentPrice: product.price,
        suggestedPrice,
        strategy: strategy.reasoning,
        competitorAverage: strategy.competitorAnalysis.average,
        priceElasticity: strategy.elasticity,
        analyzedAt: new Date()
      }
    });
    
    return strategy;
  }
  
  private getPricingReasoning(product: ProductData, suggestedPrice: number): string {
    const priceDiff = suggestedPrice - product.price;
    
    if (Math.abs(priceDiff) < 1) {
      return 'Current pricing is optimal';
    } else if (priceDiff > 0) {
      return 'Premium positioning opportunity identified based on product quality and market demand';
    } else {
      return 'Price reduction recommended to improve conversion rate';
    }
  }
  
  private async analyzeCompetitorPricing(product: ProductData) {
    // In production: fetch competitor data via API or web scraping
    // For now, mock analysis
    return {
      average: product.price * 1.1,
      min: product.price * 0.8,
      max: product.price * 1.5,
      position: 'competitive'
    };
  }
  
  private calculatePriceElasticity(product: ProductData): number {
    if (!product.analytics) return 1.0;
    
    // Simple elasticity calculation based on conversion rate
    const baseElasticity = 1.0;
    const conversionFactor = product.analytics.conversionRate / 0.02; // 2% baseline
    
    return baseElasticity * conversionFactor;
  }
  
  private async generateBundles(product: ProductData, suggestions: any) {
    const bundleRecommendations = suggestions.bundleRecommendations || [];
    
    // Find complementary products
    const complementaryProducts = await this.findComplementaryProducts(product);
    
    const bundles = bundleRecommendations.map((recommendation: string) => ({
      name: `${product.title} Bundle`,
      mainProduct: product.id,
      bundleItems: [recommendation],
      discount: 10, // 10% bundle discount
      estimatedValue: this.calculateBundleValue(product.price, complementaryProducts)
    }));
    
    // Store bundle recommendations
    for (const bundle of bundles) {
      await prisma.bundleRecommendation.create({
        data: {
          productId: product.id,
          bundleName: bundle.name,
          bundleItems: bundle.bundleItems,
          discount: bundle.discount,
          estimatedValue: bundle.estimatedValue,
          createdAt: new Date()
        }
      });
    }
    
    return bundles;
  }
  
  private async findComplementaryProducts(product: ProductData) {
    // In production: use purchase history to find frequently bought together
    // For now, return mock data
    return [
      { id: 'comp1', title: 'Complementary Product 1', price: 19.99 },
      { id: 'comp2', title: 'Complementary Product 2', price: 29.99 }
    ];
  }
  
  private calculateBundleValue(mainPrice: number, complementary: any[]): number {
    const totalValue = mainPrice + complementary.reduce((sum, p) => sum + p.price, 0);
    return totalValue * 0.9; // 10% discount
  }
  
  private async createABTestVariants(product: ProductData, suggestions: any) {
    const variants = [
      {
        name: 'control',
        title: product.title,
        description: product.description,
        price: product.price
      },
      {
        name: 'optimized_title',
        title: suggestions.optimizedTitle || product.title,
        description: product.description,
        price: product.price
      },
      {
        name: 'optimized_description',
        title: product.title,
        description: suggestions.description || product.description,
        price: product.price
      },
      {
        name: 'optimized_price',
        title: product.title,
        description: product.description,
        price: parseFloat(suggestions.dynamicPrice?.replace(/[^0-9.]/g, '') || product.price)
      }
    ];
    
    // Create A/B test
    await prisma.productABTest.create({
      data: {
        productId: product.id,
        testName: 'product_optimization',
        variants,
        status: 'active',
        startDate: new Date(),
        endDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000) // 14 days
      }
    });
  }
  
  private async updateProductListing(
    productId: string,
    seoOptimized: any,
    pricingStrategy: any
  ) {
    // Update product with optimizations
    await prisma.product.update({
      where: { id: productId },
      data: {
        title: seoOptimized.title,
        description: seoOptimized.description,
        tags: seoOptimized.tags,
        seoTitle: seoOptimized.seoTitle,
        seoDescription: seoOptimized.seoDescription,
        suggestedPrice: pricingStrategy.suggestedPrice,
        lastOptimized: new Date()
      }
    });
    
    // In production: sync with Shopify API
    logger.info({ productId }, 'Product listing updated with optimizations');
  }
  
  async batchOptimizeProducts(limit: number = 10) {
    // Get products that haven't been optimized recently
    const products = await prisma.product.findMany({
      where: {
        OR: [
          { lastOptimized: null },
          { 
            lastOptimized: {
              lt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) // 30 days ago
            }
          }
        ]
      },
      take: limit
    });
    
    const results = [];
    for (const product of products) {
      try {
        const result = await this.optimizeProduct(product as any);
        results.push(result);
      } catch (error) {
        logger.error({ error, productId: product.id }, 'Failed to optimize product');
      }
    }
    
    return {
      optimized: results.length,
      products: results
    };
  }
}

export const productOptimization = new ProductOptimization();