import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { generateId } from '@/utils/id';

describe('TutorService', () => {
  beforeEach(async () => {
    const { db } = await import('@/database/db');
    await db.aiConversations.clear();
    await db.aiMessages.clear();
  });

  afterEach(async () => {
    const { db } = await import('@/database/db');
    await db.aiConversations.clear();
    await db.aiMessages.clear();
  });

  it('createConversation saves and returns conversation', async () => {
    const { tutorService } = await import('@/services/tutor.service');
    const conv = await tutorService.createConversation('course-1', 'day-1', 'Test Conversation');
    expect(conv.id).toBeTruthy();
    expect(conv.title).toBe('Test Conversation');
    expect(conv.courseId).toBe('course-1');
    expect(conv.dayId).toBe('day-1');
    expect(conv.messageCount).toBe(0);
  });

  it('getMessages returns empty array for new conversation', async () => {
    const { tutorService } = await import('@/services/tutor.service');
    const conv = await tutorService.createConversation('course-1', null, 'Empty');
    const msgs = await tutorService.getMessages(conv.id);
    expect(msgs).toHaveLength(0);
  });

  it('clearConversation resets messageCount to 0', async () => {
    const { tutorService } = await import('@/services/tutor.service');
    const { db } = await import('@/database/db');
    const conv = await tutorService.createConversation('course-1', null, 'Clear Test');
    await db.aiMessages.add({
      id: generateId(), conversationId: conv.id, role: 'user', content: 'hi',
      sources: [], contextUsed: [], createdAt: new Date().toISOString(),
    });
    await db.aiConversations.update(conv.id, { messageCount: 1 });
    await tutorService.clearConversation(conv.id);
    const msgs = await tutorService.getMessages(conv.id);
    expect(msgs).toHaveLength(0);
    const updated = await db.aiConversations.get(conv.id);
    expect(updated?.messageCount).toBe(0);
  });

  it('deleteConversation removes conversation and messages', async () => {
    const { tutorService } = await import('@/services/tutor.service');
    const { db } = await import('@/database/db');
    const conv = await tutorService.createConversation('course-1', null, 'Delete Test');
    await tutorService.deleteConversation(conv.id);
    const found = await db.aiConversations.get(conv.id);
    expect(found).toBeUndefined();
  });
});
