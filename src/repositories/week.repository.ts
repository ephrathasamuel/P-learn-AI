import { db } from '@/database/db';
import type { Week, ID } from '@/types';
import type { IBaseRepository } from './base.repository';

export class WeekRepository implements IBaseRepository<Week> {
  async getById(id: ID) { return db.weeks.get(id); }
  async getAll() { return db.weeks.toArray(); }
  async getByCourse(courseId: ID) { return db.weeks.where('courseId').equals(courseId).toArray(); }
  async getByModule(moduleId: ID) { return db.weeks.where('moduleId').equals(moduleId).sortBy('weekNumber'); }
  async create(entity: Week) { await db.weeks.add(entity); return entity.id; }
  async update(id: ID, changes: Partial<Week>) { await db.weeks.update(id, changes); }
  async delete(id: ID) { await db.weeks.delete(id); }
  async deleteAll() { await db.weeks.clear(); }
  async deleteByCourse(courseId: ID) { await db.weeks.where('courseId').equals(courseId).delete(); }
}
export const weekRepository = new WeekRepository();
