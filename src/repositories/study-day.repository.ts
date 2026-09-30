import { db } from '@/database/db';
import type { StudyDay, ID } from '@/types';
import type { IBaseRepository } from './base.repository';

export class StudyDayRepository implements IBaseRepository<StudyDay> {
  async getById(id: ID) { return db.studyDays.get(id); }
  async getAll() { return db.studyDays.toArray(); }
  async getByCourse(courseId: ID) { return db.studyDays.where('courseId').equals(courseId).sortBy('dayNumber'); }
  async getByWeek(weekId: ID) { return db.studyDays.where('weekId').equals(weekId).sortBy('weekDayNumber'); }
  async getByModule(moduleId: ID) { return db.studyDays.where('moduleId').equals(moduleId).toArray(); }
  async create(entity: StudyDay) { await db.studyDays.add(entity); return entity.id; }
  async update(id: ID, changes: Partial<StudyDay>) { await db.studyDays.update(id, changes); }
  async delete(id: ID) { await db.studyDays.delete(id); }
  async deleteAll() { await db.studyDays.clear(); }
  async deleteByCourse(courseId: ID) { await db.studyDays.where('courseId').equals(courseId).delete(); }
}
export const studyDayRepository = new StudyDayRepository();
