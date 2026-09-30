import { db } from '@/database/db';
import type { CourseModule, ID } from '@/types';
import type { IBaseRepository } from './base.repository';

export class ModuleRepository implements IBaseRepository<CourseModule> {
  async getById(id: ID) { return db.modules.get(id); }
  async getAll() { return db.modules.toArray(); }
  async getByCourse(courseId: ID) { return db.modules.where('courseId').equals(courseId).sortBy('order'); }
  async create(entity: CourseModule) { await db.modules.add(entity); return entity.id; }
  async update(id: ID, changes: Partial<CourseModule>) { await db.modules.update(id, changes); }
  async delete(id: ID) { await db.modules.delete(id); }
  async deleteAll() { await db.modules.clear(); }
  async deleteByCourse(courseId: ID) { await db.modules.where('courseId').equals(courseId).delete(); }
}
export const moduleRepository = new ModuleRepository();
