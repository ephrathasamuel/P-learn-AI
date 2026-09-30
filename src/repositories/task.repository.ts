import { db } from '@/database/db';
import type { Task, TaskStatus, ID } from '@/types';
import type { IBaseRepository } from './base.repository';

export class TaskRepository implements IBaseRepository<Task> {
  async getById(id: ID) { return db.tasks.get(id); }
  async getAll() { return db.tasks.toArray(); }
  async getByDay(dayId: ID) { return db.tasks.where('dayId').equals(dayId).sortBy('order'); }
  async updateStatus(id: ID, status: TaskStatus) {
    const completedAt = status === 'completed' ? new Date().toISOString() : null;
    await db.tasks.update(id, { status, completedAt, updatedAt: new Date().toISOString() });
  }
  async create(entity: Task) { await db.tasks.add(entity); return entity.id; }
  async update(id: ID, changes: Partial<Task>) { await db.tasks.update(id, { ...changes, updatedAt: new Date().toISOString() }); }
  async delete(id: ID) { await db.tasks.delete(id); }
  async deleteAll() { await db.tasks.clear(); }
  async deleteByDay(dayId: ID) { await db.tasks.where('dayId').equals(dayId).delete(); }
  async deleteByCourse(courseId: ID) { await db.tasks.where('courseId').equals(courseId).delete(); }
}
export const taskRepository = new TaskRepository();
