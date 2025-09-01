import { config } from '../config.js';
import type { AIProvider } from './providers/base.js';
import { FakeAI } from './providers/fake.js';
import { OpenAIProvider } from './providers/openai.js';

let provider: AIProvider;

export function getAI(): AIProvider {
  if (!provider) {
    switch (config.ai.provider) {
      case 'openai':
        provider = new OpenAIProvider(config.ai.openaiKey);
        break;
      default:
        provider = new FakeAI();
    }
  }
  return provider;
}

