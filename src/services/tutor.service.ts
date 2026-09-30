import { generateId, now } from '@/utils/id';
import type { AIConversation, AIMessage as DBMessage } from '@/types';
import type { AIMessage as ProviderMessage } from '@/ai/types';
import { aiService } from '@/ai/ai-service';
import { aiRepository } from '@/repositories/ai.repository';
import { todayService } from '@/services/today.service';

class TutorService {
  private async buildSystemPrompt(courseId: string): Promise<string> {
    const today = await todayService.getTodayData(courseId);
    const topic = today.day?.topic ?? 'general programming';
    const objectives = today.day?.learningObjectives.join(', ') ?? 'none';
    const pendingTasks = today.tasks.filter(t => t.status !== 'completed').map(t => t.title).join(', ');
    const completedTasks = today.tasks.filter(t => t.status === 'completed').map(t => t.title).join(', ');
    const courseName = today.course?.title ?? 'Software Development';
    const dayNum = today.dayNumber;
    const streak = today.currentStreak;
    return `You are P-Learn AI, a personal programming tutor.\n\nCURRENT CONTEXT:\n- Course: ${courseName}\n- Day ${dayNum} of ${today.totalDays}\n- Today's Topic: ${topic}\n- Objectives: ${objectives}\n- Pending Tasks: ${pendingTasks || 'All done!'}\n- Completed Tasks: ${completedTasks || 'None yet'}\n- Streak: ${streak} day${streak !== 1 ? 's' : ''}\n\nBe encouraging, concise, and practical. Use the Socratic method. Ground explanations in today's topic. Use markdown for code (triple backtick blocks). Keep responses focused. End with a follow-up question.`;
  }

  async createConversation(courseId: string | null, dayId: string | null, title: string): Promise<AIConversation> {
    const conversation: AIConversation = {
      id: generateId(), courseId, dayId, title,
      messageCount: 0, createdAt: now(), updatedAt: now(),
    };
    await aiRepository.create(conversation);
    return conversation;
  }

  async getOrCreateTodayConversation(courseId: string): Promise<AIConversation> {
    const today = await todayService.getTodayData(courseId);
    const dayId = today.day?.id ?? null;
    const conversations = await aiRepository.getByCourse(courseId);
    const existing = dayId ? conversations.find(c => c.dayId === dayId) : null;
    if (existing) return existing;
    const title = `Day ${today.dayNumber}: ${today.day?.topic ?? 'Study Session'}`;
    return this.createConversation(courseId, dayId, title);
  }

  async getMessages(conversationId: string): Promise<DBMessage[]> {
    return aiRepository.getMessages(conversationId);
  }

  async sendMessage(conversationId: string, userText: string, courseId: string): Promise<DBMessage> {
    const systemPrompt = await this.buildSystemPrompt(courseId);
    const userMsg: DBMessage = {
      id: generateId(), conversationId, role: 'user', content: userText,
      sources: [], contextUsed: [], createdAt: now(),
    };
    await aiRepository.addMessage(userMsg);

    const history = await aiRepository.getMessages(conversationId);
    const recent = history.slice(-10);
    const providerMessages: ProviderMessage[] = [
      { role: 'system', content: systemPrompt },
      ...recent.map(m => ({ role: m.role as 'user' | 'assistant', content: m.content })),
    ];

    const result = await aiService.complete(providerMessages);
    const assistantMsg: DBMessage = {
      id: generateId(), conversationId, role: 'assistant', content: result.content,
      sources: [], contextUsed: [], createdAt: now(),
    };
    await aiRepository.addMessage(assistantMsg);

    const conv = await aiRepository.getById(conversationId);
    if (conv) {
      await aiRepository.update(conversationId, { messageCount: conv.messageCount + 2, updatedAt: now() });
    }
    return assistantMsg;
  }

  async streamMessage(
    conversationId: string,
    userText: string,
    courseId: string,
    onChunk: (chunk: string) => void,
  ): Promise<DBMessage> {
    const systemPrompt = await this.buildSystemPrompt(courseId);
    const userMsg: DBMessage = {
      id: generateId(), conversationId, role: 'user', content: userText,
      sources: [], contextUsed: [], createdAt: now(),
    };
    await aiRepository.addMessage(userMsg);

    const history = await aiRepository.getMessages(conversationId);
    const recent = history.slice(-10);
    const providerMessages: ProviderMessage[] = [
      { role: 'system', content: systemPrompt },
      ...recent.map(m => ({ role: m.role as 'user' | 'assistant', content: m.content })),
    ];

    let fullContent = '';
    await aiService.streamComplete(providerMessages, (chunk) => { fullContent += chunk; onChunk(chunk); });

    const assistantMsg: DBMessage = {
      id: generateId(), conversationId, role: 'assistant', content: fullContent,
      sources: [], contextUsed: [], createdAt: now(),
    };
    await aiRepository.addMessage(assistantMsg);

    const conv = await aiRepository.getById(conversationId);
    if (conv) {
      await aiRepository.update(conversationId, { messageCount: conv.messageCount + 2, updatedAt: now() });
    }
    return assistantMsg;
  }

  async clearConversation(conversationId: string): Promise<void> {
    await aiRepository.deleteMessages(conversationId);
    await aiRepository.update(conversationId, { messageCount: 0, updatedAt: now() });
  }

  async deleteConversation(conversationId: string): Promise<void> {
    await aiRepository.deleteMessages(conversationId);
    await aiRepository.delete(conversationId);
  }
}

export const tutorService = new TutorService();
