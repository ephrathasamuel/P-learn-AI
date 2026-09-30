export interface AIMessage { role: 'user' | 'assistant' | 'system'; content: string; }
export interface AICompletionOptions { temperature?: number; maxTokens?: number; }
export interface AICompletionResult { content: string; model: string; provider: string; }
export interface AIProvider {
  name: string;
  isAvailable(): Promise<boolean>;
  getModels(): Promise<string[]>;
  complete(messages: AIMessage[], options?: AICompletionOptions): Promise<AICompletionResult>;
  streamComplete?(messages: AIMessage[], onChunk: (chunk: string) => void, options?: AICompletionOptions): Promise<void>;
}
