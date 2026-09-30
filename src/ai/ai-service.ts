import type { AIProvider, AIMessage, AICompletionOptions, AICompletionResult } from './types';
import { OllamaProvider } from './providers/ollama.provider';
import { MockAIProvider } from './providers/mock.provider';

class AIService {
  private provider: AIProvider;
  private fallback: AIProvider;
  private _isAvailable = false;
  constructor() { this.provider = new OllamaProvider(); this.fallback = new MockAIProvider(); }
  configure(baseUrl: string, model: string) { this.provider = new OllamaProvider(baseUrl, model); }
  async checkAvailability() { this._isAvailable = await this.provider.isAvailable(); return this._isAvailable; }
  get isAvailable() { return this._isAvailable; }
  async complete(messages: AIMessage[], options?: AICompletionOptions): Promise<AICompletionResult> {
    const ok = await this.provider.isAvailable();
    if (ok) return this.provider.complete(messages, options);
    this._isAvailable = false;
    return this.fallback.complete(messages, options);
  }
  async streamComplete(messages: AIMessage[], onChunk: (chunk: string) => void, options?: AICompletionOptions) {
    const ok = await this.provider.isAvailable();
    if (ok && this.provider.streamComplete) return this.provider.streamComplete(messages, onChunk, options);
    const r = await this.fallback.complete(messages, options); onChunk(r.content);
  }
  async getAvailableModels() { return this.provider.getModels(); }
}
export const aiService = new AIService();
