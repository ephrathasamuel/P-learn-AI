import { db } from '@/database/db';
import type { AIConversation, AIMessage, ID } from '@/types';
import type { IBaseRepository } from './base.repository';

export class AIRepository implements IBaseRepository<AIConversation> {
  async getById(id: ID) { return db.aiConversations.get(id); }
  async getAll() { return db.aiConversations.toArray(); }
  async getByCourse(courseId: ID) { return db.aiConversations.where('courseId').equals(courseId).toArray(); }
  async create(entity: AIConversation) { await db.aiConversations.add(entity); return entity.id; }
  async update(id: ID, changes: Partial<AIConversation>) { await db.aiConversations.update(id, changes); }
  async delete(id: ID) { await db.aiConversations.delete(id); }
  async deleteAll() { await db.aiConversations.clear(); }
  async getMessages(conversationId: ID) { return db.aiMessages.where('conversationId').equals(conversationId).sortBy('createdAt'); }
  async addMessage(message: AIMessage) { await db.aiMessages.add(message); return message.id; }
  async deleteMessages(conversationId: ID) { await db.aiMessages.where('conversationId').equals(conversationId).delete(); }
}
export const aiRepository = new AIRepository();
