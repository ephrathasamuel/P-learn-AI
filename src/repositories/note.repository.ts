import { db } from '@/database/db';
import type { Note, EntityType, ID } from '@/types';
import type { IBaseRepository } from './base.repository';

export class NoteRepository implements IBaseRepository<Note> {
  async getById(id: ID) { return db.notes.get(id); }
  async getAll() { return db.notes.toArray(); }
  async getByEntity(entityType: EntityType, entityId: ID) { return db.notes.where('entityId').equals(entityId).and(n => n.entityType === entityType).toArray(); }
  async getByCourse(courseId: ID) { return db.notes.where('courseId').equals(courseId).toArray(); }
  async search(courseId: ID, query: string) {
    const lower = query.toLowerCase();
    return db.notes.where('courseId').equals(courseId).filter(n => n.content.toLowerCase().includes(lower) || n.title.toLowerCase().includes(lower)).toArray();
  }
  async create(entity: Note) { await db.notes.add(entity); return entity.id; }
  async update(id: ID, changes: Partial<Note>) { await db.notes.update(id, { ...changes, updatedAt: new Date().toISOString() }); }
  async delete(id: ID) { await db.notes.delete(id); }
  async deleteAll() { await db.notes.clear(); }
}
export const noteRepository = new NoteRepository();
