import { logger } from '../logger.js';

export interface AIServiceConfig {
  provider: 'openai' | 'claude' | 'fake';
  apiKey?: string;
  model?: string;
}

export interface AIResponse {
  content: string;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  metadata?: Record<string, any>;
}

export class AIService {
  private config: AIServiceConfig;

  constructor(config: AIServiceConfig) {
    this.config = config;
  }

  async analyzeOrder(orderData: any): Promise<AIResponse> {
    logger.info({ orderId: orderData.id }, 'Analyzing order with AI');
    
    if (this.config.provider === 'fake') {
      return this.fakeAnalysis('order', orderData);
    }

    const prompt = `Analyze this Shopify order and provide:
    1. Fraud risk score (0-100)
    2. Customer lifetime value prediction
    3. Personalized thank you message
    4. Next purchase prediction
    5. Upsell recommendations
    
    Order data: ${JSON.stringify(orderData)}`;

    return this.callAI(prompt);
  }

  async generateCartRecovery(cartData: any): Promise<AIResponse> {
    logger.info({ cartId: cartData.token }, 'Generating cart recovery content');
    
    if (this.config.provider === 'fake') {
      return this.fakeAnalysis('cart', cartData);
    }

    const prompt = `Generate cart recovery strategy for abandoned cart:
    1. Abandonment reason analysis
    2. Personalized recovery message
    3. Optimal discount percentage
    4. Best send time
    5. Channel recommendation (email/SMS)
    
    Cart data: ${JSON.stringify(cartData)}`;

    return this.callAI(prompt);
  }

  async analyzeReview(reviewData: any): Promise<AIResponse> {
    logger.info({ reviewId: reviewData.id }, 'Analyzing review with AI');
    
    if (this.config.provider === 'fake') {
      return this.fakeAnalysis('review', reviewData);
    }

    const prompt = `Analyze this product review:
    1. Sentiment score (0-100)
    2. Key topics/issues mentioned
    3. Suggested response
    4. Product improvement insights
    5. Fake review probability
    
    Review: ${JSON.stringify(reviewData)}`;

    return this.callAI(prompt);
  }

  async forecastInventory(inventoryData: any): Promise<AIResponse> {
    logger.info('Forecasting inventory with AI');
    
    if (this.config.provider === 'fake') {
      return this.fakeAnalysis('inventory', inventoryData);
    }

    const prompt = `Forecast inventory needs based on:
    1. Predict demand for next 30 days
    2. Identify seasonal patterns
    3. Suggest reorder points
    4. Recommend optimal stock levels
    5. Flag at-risk items
    
    Historical data: ${JSON.stringify(inventoryData)}`;

    return this.callAI(prompt);
  }

  async optimizeProduct(productData: any): Promise<AIResponse> {
    logger.info({ productId: productData.id }, 'Optimizing product with AI');
    
    if (this.config.provider === 'fake') {
      return this.fakeAnalysis('product', productData);
    }

    const prompt = `Optimize this product listing:
    1. SEO-optimized title
    2. Compelling description
    3. Relevant tags
    4. Dynamic pricing suggestion
    5. Bundle recommendations
    
    Product: ${JSON.stringify(productData)}`;

    return this.callAI(prompt);
  }

  async classifyCustomerIntent(message: string): Promise<AIResponse> {
    logger.info('Classifying customer intent');
    
    if (this.config.provider === 'fake') {
      return {
        content: JSON.stringify({
          intent: 'order_status',
          confidence: 0.89,
          sentiment: 'neutral',
          urgency: 'medium',
          suggestedResponse: 'I can help you track your order. Please provide your order number.'
        }),
        metadata: { provider: 'fake' }
      };
    }

    const prompt = `Classify customer support message:
    1. Intent category
    2. Confidence score
    3. Sentiment
    4. Urgency level
    5. Suggested response
    
    Message: ${message}`;

    return this.callAI(prompt);
  }

  private async callAI(prompt: string): Promise<AIResponse> {
    if (this.config.provider === 'openai') {
      return this.callOpenAI(prompt);
    } else if (this.config.provider === 'claude') {
      return this.callClaude(prompt);
    }
    
    return this.fakeAnalysis('generic', { prompt });
  }

  private async callOpenAI(prompt: string): Promise<AIResponse> {
    // OpenAI implementation
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.config.apiKey}`
      },
      body: JSON.stringify({
        model: this.config.model || 'gpt-4',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.7
      })
    });

    const data = await response.json();
    
    return {
      content: data.choices[0].message.content,
      usage: {
        promptTokens: data.usage.prompt_tokens,
        completionTokens: data.usage.completion_tokens,
        totalTokens: data.usage.total_tokens
      },
      metadata: { provider: 'openai', model: data.model }
    };
  }

  private async callClaude(prompt: string): Promise<AIResponse> {
    // Claude implementation
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': this.config.apiKey!,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: this.config.model || 'claude-3-opus-20240229',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 1024
      })
    });

    const data = await response.json();
    
    return {
      content: data.content[0].text,
      usage: {
        promptTokens: data.usage.input_tokens,
        completionTokens: data.usage.output_tokens,
        totalTokens: data.usage.input_tokens + data.usage.output_tokens
      },
      metadata: { provider: 'claude', model: data.model }
    };
  }

  private fakeAnalysis(type: string, data: any): AIResponse {
    const fakeResponses: Record<string, any> = {
      order: {
        fraudScore: 12,
        customerLTV: '$2,450',
        thankYouMessage: 'Thank you for your order! We appreciate your business.',
        nextPurchasePrediction: '30-45 days',
        upsellRecommendations: ['Premium shipping', 'Extended warranty']
      },
      cart: {
        abandonmentReason: 'High shipping cost',
        recoveryMessage: 'Complete your purchase and get 10% off!',
        optimalDiscount: 10,
        bestSendTime: '2 hours after abandonment',
        channel: 'email'
      },
      review: {
        sentimentScore: 85,
        keyTopics: ['quality', 'fast shipping'],
        suggestedResponse: 'Thank you for your positive feedback!',
        productInsights: 'Customers love the quality',
        fakeReviewProbability: 0.05
      },
      inventory: {
        demandForecast: { next30Days: 450 },
        seasonalPatterns: 'Higher demand in Q4',
        reorderPoints: { sku1: 100, sku2: 50 },
        optimalStockLevels: { sku1: 500, sku2: 250 },
        atRiskItems: ['sku3', 'sku4']
      },
      product: {
        optimizedTitle: 'Premium Organic Cotton T-Shirt - Sustainable Fashion',
        description: 'Experience comfort with our eco-friendly organic cotton tee',
        tags: ['organic', 'sustainable', 'cotton', 't-shirt'],
        dynamicPrice: '$29.99',
        bundleRecommendations: ['matching pants', 'eco-friendly detergent']
      },
      generic: {
        analysis: 'Mock analysis result',
        recommendations: ['Action item 1', 'Action item 2']
      }
    };

    return {
      content: JSON.stringify(fakeResponses[type] || fakeResponses.generic),
      metadata: { provider: 'fake', type }
    };
  }
}

// Singleton instance
let aiService: AIService;

export function initAIService(config: AIServiceConfig) {
  aiService = new AIService(config);
  return aiService;
}

export function getAIService(): AIService {
  if (!aiService) {
    throw new Error('AI Service not initialized');
  }
  return aiService;
}