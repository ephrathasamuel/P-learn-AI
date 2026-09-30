import type { AIProvider, AIMessage, AICompletionOptions, AICompletionResult } from '@/ai/types';
export class OllamaProvider implements AIProvider {
  name = 'ollama';
  constructor(private readonly baseUrl = 'http://localhost:11434', private readonly model = 'qwen2.5-coder') {}
  async isAvailable() {
    try { const r = await fetch(`${this.baseUrl}/api/tags`, { signal: AbortSignal.timeout(3000) }); return r.ok; }
    catch { return false; }
  }
  async getModels() {
    try {
      const r = await fetch(`${this.baseUrl}/api/tags`);
      if (!r.ok) return [];
      const d = await r.json() as { models: Array<{ name: string }> };
      return d.models.map(m => m.name);
    } catch { return []; }
  }
  async complete(messages: AIMessage[], options?: AICompletionOptions): Promise<AICompletionResult> {
    const r = await fetch(`${this.baseUrl}/api/chat`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: this.model, messages, stream: false, options: { temperature: options?.temperature ?? 0.7, num_predict: options?.maxTokens ?? 1024 } }),
    });
    if (!r.ok) throw new Error(`Ollama API error: ${r.status}`);
    const d = await r.json() as { message: { content: string }; model: string };
    return { content: d.message.content, model: d.model, provider: 'ollama' };
  }
  async streamComplete(messages: AIMessage[], onChunk: (chunk: string) => void, options?: AICompletionOptions) {
    const r = await fetch(`${this.baseUrl}/api/chat`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: this.model, messages, stream: true, options: { temperature: options?.temperature ?? 0.7 } }),
    });
    if (!r.ok || !r.body) throw new Error(`Ollama streaming error: ${r.status}`);
    const reader = r.body.getReader(); const decoder = new TextDecoder();
    while (true) {
      const { done, value } = await reader.read(); if (done) break;
      for (const line of decoder.decode(value).split('\n').filter(Boolean)) {
        try { const p = JSON.parse(line) as { message?: { content: string }; done: boolean }; if (p.message?.content) onChunk(p.message.content); } catch { /* partial */ }
      }
    }
  }
}
