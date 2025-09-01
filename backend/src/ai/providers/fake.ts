import { AIProvider } from './base.js';

export class FakeAI implements AIProvider {
  async generateText({ prompt }: { prompt: string }): Promise<string> {
    return `FAKE_AI_OUTPUT: ${prompt.slice(0, 160)}...`;
  }
}

