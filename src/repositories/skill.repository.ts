import { db } from '@/database/db';
import type { Skill, SkillStatus, SkillCategory, ID } from '@/types';
import type { IBaseRepository } from './base.repository';

export class SkillRepository implements IBaseRepository<Skill> {
  async getById(id: ID) { return db.skills.get(id); }
  async getAll() { return db.skills.toArray(); }
  async getByCourse(courseId: ID) { return db.skills.where('courseId').equals(courseId).toArray(); }
  async getByStatus(courseId: ID, status: SkillStatus) { return db.skills.where('courseId').equals(courseId).and(s => s.status === status).toArray(); }
  async getByCategory(courseId: ID, category: SkillCategory) { return db.skills.where('courseId').equals(courseId).and(s => s.category === category).toArray(); }
  async findByName(courseId: ID, name: string) { return db.skills.where('courseId').equals(courseId).and(s => s.name.toLowerCase() === name.toLowerCase()).first(); }
  async create(entity: Skill) { await db.skills.add(entity); return entity.id; }
  async update(id: ID, changes: Partial<Skill>) { await db.skills.update(id, { ...changes, updatedAt: new Date().toISOString() }); }
  async delete(id: ID) { await db.skills.delete(id); }
  async deleteAll() { await db.skills.clear(); }
  async deleteByCourse(courseId: ID) { await db.skills.where('courseId').equals(courseId).delete(); }
}
export const skillRepository = new SkillRepository();
