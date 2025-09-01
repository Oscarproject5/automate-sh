import { getAIService } from '../services/ai-service.js';
import { logger } from '../logger.js';
import { prisma } from '../db.js';

export interface ReviewData {
  reviewId: string;
  productId: string;
  customerEmail: string;
  rating: number;
  title: string;
  content: string;
  verified: boolean;
  createdAt: Date;
}

export class ReviewIntelligence {
  async analyzeReview(review: ReviewData) {
    logger.info({ reviewId: review.reviewId }, 'Analyzing review with AI');
    
    try {
      // Step 1: AI Analysis
      const aiService = getAIService();
      const analysis = await aiService.analyzeReview(review);
      const insights = JSON.parse(analysis.content);
      
      // Step 2: Process sentiment
      await this.processSentiment(review, insights.sentimentScore);
      
      // Step 3: Extract actionable insights
      await this.extractInsights(review.productId, insights);
      
      // Step 4: Generate response if needed
      if (review.rating <= 3 || insights.sentimentScore < 50) {
        await this.generateResponse(review, insights.suggestedResponse);
      }
      
      // Step 5: Check for fake review patterns
      if (insights.fakeReviewProbability > 0.7) {
        await this.flagSuspiciousReview(review, insights.fakeReviewProbability);
      }
      
      // Step 6: Update product intelligence
      await this.updateProductIntelligence(review.productId, insights);
      
      // Log automation
      await prisma.automationLog.create({
        data: {
          type: 'review_analysis',
          entityId: review.reviewId,
          status: 'completed',
          result: insights,
          createdAt: new Date()
        }
      });
      
      return {
        success: true,
        reviewId: review.reviewId,
        insights
      };
      
    } catch (error) {
      logger.error({ error, reviewId: review.reviewId }, 'Review analysis failed');
      throw error;
    }
  }
  
  private async processSentiment(review: ReviewData, sentimentScore: number) {
    let category = 'neutral';
    if (sentimentScore >= 70) category = 'positive';
    else if (sentimentScore <= 30) category = 'negative';
    
    await prisma.reviewSentiment.create({
      data: {
        reviewId: review.reviewId,
        productId: review.productId,
        sentimentScore,
        category,
        rating: review.rating,
        analyzedAt: new Date()
      }
    });
    
    // Alert for negative reviews
    if (category === 'negative') {
      await this.createNegativeReviewAlert(review, sentimentScore);
    }
  }
  
  private async extractInsights(productId: string, insights: any) {
    // Store key topics and issues
    for (const topic of insights.keyTopics) {
      await prisma.productInsight.create({
        data: {
          productId,
          type: 'customer_topic',
          insight: topic,
          frequency: 1,
          createdAt: new Date()
        }
      });
    }
    
    // Store improvement suggestions
    if (insights.productInsights) {
      await prisma.productInsight.create({
        data: {
          productId,
          type: 'improvement',
          insight: insights.productInsights,
          frequency: 1,
          createdAt: new Date()
        }
      });
    }
  }
  
  private async generateResponse(review: ReviewData, suggestedResponse: string) {
    await prisma.reviewResponse.create({
      data: {
        reviewId: review.reviewId,
        response: suggestedResponse,
        status: 'pending_approval',
        generatedAt: new Date()
      }
    });
    
    // Queue for manual approval
    await prisma.approvalQueue.create({
      data: {
        type: 'review_response',
        entityId: review.reviewId,
        content: suggestedResponse,
        priority: review.rating <= 2 ? 'high' : 'medium',
        createdAt: new Date()
      }
    });
  }
  
  private async flagSuspiciousReview(review: ReviewData, probability: number) {
    logger.warn({ reviewId: review.reviewId, probability }, 'Suspicious review detected');
    
    await prisma.alert.create({
      data: {
        type: 'fake_review',
        severity: 'medium',
        title: `Potentially fake review detected`,
        description: `Review ${review.reviewId} has ${(probability * 100).toFixed(0)}% fake probability`,
        metadata: { reviewId: review.reviewId, probability },
        createdAt: new Date()
      }
    });
    
    // Mark review for manual verification
    await prisma.reviewFlag.create({
      data: {
        reviewId: review.reviewId,
        reason: 'suspected_fake',
        probability,
        status: 'pending_review',
        flaggedAt: new Date()
      }
    });
  }
  
  private async updateProductIntelligence(productId: string, insights: any) {
    // Aggregate sentiment for product
    const sentiments = await prisma.reviewSentiment.findMany({
      where: { productId },
      select: { sentimentScore: true }
    });
    
    const avgSentiment = sentiments.length > 0
      ? sentiments.reduce((sum, s) => sum + s.sentimentScore, 0) / sentiments.length
      : insights.sentimentScore;
    
    // Update or create product intelligence summary
    await prisma.productIntelligence.upsert({
      where: { productId },
      update: {
        averageSentiment: avgSentiment,
        totalReviews: { increment: 1 },
        lastAnalyzed: new Date()
      },
      create: {
        productId,
        averageSentiment: avgSentiment,
        totalReviews: 1,
        topIssues: insights.keyTopics,
        improvements: [insights.productInsights],
        lastAnalyzed: new Date()
      }
    });
  }
  
  private async createNegativeReviewAlert(review: ReviewData, sentimentScore: number) {
    await prisma.alert.create({
      data: {
        type: 'negative_review',
        severity: review.rating === 1 ? 'high' : 'medium',
        title: `Negative review for product`,
        description: `Customer gave ${review.rating} stars with ${sentimentScore}% sentiment`,
        metadata: { 
          reviewId: review.reviewId,
          productId: review.productId,
          rating: review.rating,
          sentimentScore
        },
        createdAt: new Date()
      }
    });
  }
  
  async aggregateProductReviews(productId: string) {
    // Get all insights for product
    const insights = await prisma.productInsight.findMany({
      where: { productId },
      orderBy: { frequency: 'desc' },
      take: 10
    });
    
    const intelligence = await prisma.productIntelligence.findUnique({
      where: { productId }
    });
    
    return {
      productId,
      intelligence,
      topInsights: insights,
      recommendations: this.generateRecommendations(insights, intelligence)
    };
  }
  
  private generateRecommendations(insights: any[], intelligence: any) {
    const recommendations = [];
    
    if (intelligence?.averageSentiment < 50) {
      recommendations.push('Consider product improvements based on negative feedback');
    }
    
    const commonIssues = insights.filter(i => i.type === 'customer_topic' && i.frequency > 3);
    if (commonIssues.length > 0) {
      recommendations.push(`Address recurring issues: ${commonIssues.map(i => i.insight).join(', ')}`);
    }
    
    return recommendations;
  }
}

export const reviewIntelligence = new ReviewIntelligence();