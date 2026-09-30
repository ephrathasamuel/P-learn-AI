import type { AIProvider, AIMessage, AICompletionOptions, AICompletionResult } from '@/ai/types';
export class MockAIProvider implements AIProvider {
  name = 'mock';
  async isAvailable() { return true; }
  async getModels() { return ['mock-model']; }
  async complete(messages: AIMessage[], _options?: AICompletionOptions): Promise<AICompletionResult> {
    const last = messages[messages.length - 1]?.content ?? '';
    let response = "I'm your P-Learn AI tutor (offline demo mode). ";
    if (last.toLowerCase().includes('explain')) response += 'Start Ollama to get real explanations: `ollama run qwen2.5-coder`';
    else if (last.toLowerCase().includes('quiz')) response += 'Quiz generation requires a local AI model. Start Ollama to enable this.';
    else response += 'Local AI (Ollama) is unavailable. Study progress, tasks, and curriculum all work offline.';
    return { content: response, model: 'mock-model', provider: 'mock' };
  }
}
