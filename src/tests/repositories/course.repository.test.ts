import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import type { Course } from '@/types';
import { generateId, now } from '@/utils/id';

function makeCourse(overrides: Partial<Course> = {}): Course {
  return { id: generateId(), title: 'Test Course', description: 'A test', provider: 'Test', originalDocumentName: null, originalDocumentContent: null, importStatus: 'confirmed', importedAt: now(), updatedAt: now(), version: 1, isActive: false, totalModules: 0, totalWeeks: 0, totalDays: 0, estimatedHours: 0, ...overrides };
}

describe('CourseRepository', () => {
  let courseRepository: import('@/repositories/course.repository').CourseRepository;
  let db: import('@/database/db').PLearnDatabase;

  beforeEach(async () => {
    const dbM = await import('@/database/db');
    const repoM = await import('@/repositories/course.repository');
    db = dbM.db; courseRepository = repoM.courseRepository;
    await db.courses.clear();
  });

  afterEach(async () => { await db.courses.clear(); });

  it('creates and retrieves a course', async () => {
    const c = makeCourse({ title: 'My Course' });
    await courseRepository.create(c);
    const found = await courseRepository.getById(c.id);
    expect(found?.title).toBe('My Course');
  });

  it('updates a course', async () => {
    const c = makeCourse();
    await courseRepository.create(c);
    await courseRepository.update(c.id, { title: 'Updated' });
    expect((await courseRepository.getById(c.id))?.title).toBe('Updated');
  });

  it('deletes a course', async () => {
    const c = makeCourse();
    await courseRepository.create(c);
    await courseRepository.delete(c.id);
    expect(await courseRepository.getById(c.id)).toBeUndefined();
  });

  it('sets active course exclusively', async () => {
    const c1 = makeCourse({ isActive: false });
    const c2 = makeCourse({ isActive: true });
    await courseRepository.create(c1); await courseRepository.create(c2);
    await courseRepository.setActive(c1.id);
    expect((await courseRepository.getById(c1.id))?.isActive).toBe(true);
    expect((await courseRepository.getById(c2.id))?.isActive).toBe(false);
  });

  it('getAll returns all', async () => {
    await courseRepository.create(makeCourse()); await courseRepository.create(makeCourse());
    expect((await courseRepository.getAll()).length).toBe(2);
  });

  it('getActive returns the active course', async () => {
    await courseRepository.create(makeCourse({ title: 'Active', isActive: true }));
    expect((await courseRepository.getActive())?.title).toBe('Active');
  });
});
