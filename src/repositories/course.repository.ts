import { db } from '@/database/db';
import type { Course, ID } from '@/types';
import type { IBaseRepository } from './base.repository';

export class CourseRepository implements IBaseRepository<Course> {
  async getById(id: ID) { return db.courses.get(id); }
  async getAll() { return db.courses.toArray(); }
  async getActive() { return db.courses.filter((c) => c.isActive).first(); }
  async create(course: Course) { await db.courses.add(course); return course.id; }
  async update(id: ID, changes: Partial<Course>) { await db.courses.update(id, changes); }
  async delete(id: ID) { await db.courses.delete(id); }
  async deleteAll() { await db.courses.clear(); }
  async setActive(id: ID) {
    await db.courses.toCollection().modify({ isActive: false });
    await db.courses.update(id, { isActive: true });
  }
}
export const courseRepository = new CourseRepository();
