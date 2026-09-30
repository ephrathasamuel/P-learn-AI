import { db } from '@/database/db';
import type { DayProgress, StudySession, StudyStreak, ID } from '@/types';
import type { IBaseRepository } from './base.repository';

export class ProgressRepository implements IBaseRepository<DayProgress> {
  async getById(id: ID) { return db.dayProgress.get(id); }
  async getAll() { return db.dayProgress.toArray(); }
  async getByDay(dayId: ID) { return db.dayProgress.where('dayId').equals(dayId).first(); }
  async getByCourse(courseId: ID) { return db.dayProgress.where('courseId').equals(courseId).toArray(); }
  async getCompleted(courseId: ID) { return db.dayProgress.where('courseId').equals(courseId).and(p => p.isCompleted).toArray(); }
  async create(entity: DayProgress) { await db.dayProgress.add(entity); return entity.id; }
  async update(id: ID, changes: Partial<DayProgress>) { await db.dayProgress.update(id, changes); }
  async delete(id: ID) { await db.dayProgress.delete(id); }
  async deleteAll() { await db.dayProgress.clear(); }
  async deleteByCourse(courseId: ID) { await db.dayProgress.where('courseId').equals(courseId).delete(); }
  async getActiveSession(courseId: ID) { return db.studySessions.where('courseId').equals(courseId).and(s => s.isActive).first(); }
  async createSession(session: StudySession) { await db.studySessions.add(session); return session.id; }
  async updateSession(id: ID, changes: Partial<StudySession>) { await db.studySessions.update(id, changes); }
  async getStreak(userId: ID) { return db.studyStreak.where('userId').equals(userId).first(); }
  async upsertStreak(streak: StudyStreak) { await db.studyStreak.put(streak); }
}
export const progressRepository = new ProgressRepository();
