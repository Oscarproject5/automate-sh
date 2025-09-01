import { AIProvider } from './base.js';

// Placeholder for OpenAI integration; implement when key is provided
export class OpenAIProvider implements AIProvider {
  constructor(private apiKey: string) {}

  async generateText({ prompt, maxTokens = 256 }: { prompt: string; maxTokens?: number }): Promise<string> {
    // Intentionally left as a stub for this MVP; wire your SDK here
    // to call your preferred OpenAI model.
    // Example (pseudo):
    // const client = new OpenAI({ apiKey: this.apiKey });
    // const res = await client.chat.completions.create({ model: 'gpt-4o-mini', messages: [{ role: 'user', content: prompt }], max_tokens: maxTokens });
    // return res.choices[0].message.content ?? '';
    return `OPENAI_STUB_OUTPUT: ${prompt.slice(0, 160)}...`;
  }
}

