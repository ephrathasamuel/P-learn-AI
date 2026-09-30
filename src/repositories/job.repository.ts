import { db } from '@/database/db';
import type { JobPosting, SkillFrequency, CareerGap, ID } from '@/types';
import type { IBaseRepository } from './base.repository';

export class JobRepository implements IBaseRepository<JobPosting> {
  async getById(id: ID) { return db.jobPostings.get(id); }
  async getAll() { return db.jobPostings.toArray(); }
  async create(entity: JobPosting) { await db.jobPostings.add(entity); return entity.id; }
  async update(id: ID, changes: Partial<JobPosting>) { await db.jobPostings.update(id, changes); }
  async delete(id: ID) { await db.jobPostings.delete(id); }
  async deleteAll() { await db.jobPostings.clear(); }
  async getRecent(limit = 50) {
    return db.jobPostings.orderBy('collectedAt').reverse().limit(limit).toArray();
  }
  async getSkillFrequencies(): Promise<SkillFrequency[]> {
    const jobs = await db.jobPostings.toArray();
    const skillCount: Record<string, number> = {};
    for (const job of jobs) {
      for (const skill of [...job.skills, ...job.technologies]) {
        const key = skill.toLowerCase().trim();
        skillCount[key] = (skillCount[key] ?? 0) + 1;
      }
    }
    const total = jobs.length || 1;
    return Object.entries(skillCount)
      .map(([skill, count]) => ({ skill, count, percentage: Math.round((count / total) * 100) }))
      .sort((a, b) => b.count - a.count);
  }
}
export const jobRepository = new JobRepository();

export class CareerGapRepository {
  async getAll() { return db.careerGaps.toArray(); }
  async getByUser(userId: ID) { return db.careerGaps.where('userId').equals(userId).toArray(); }
  async getByCourse(courseId: ID) { return db.careerGaps.where('courseId').equals(courseId).toArray(); }
  async create(entity: CareerGap) { await db.careerGaps.add(entity); return entity.id; }
  async deleteByUser(userId: ID) { await db.careerGaps.where('userId').equals(userId).delete(); }
}
export const careerGapRepository = new CareerGapRepository();
