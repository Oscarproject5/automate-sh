export interface AIProvider {
  generateText(input: { prompt: string; maxTokens?: number }): Promise<string>;
}

