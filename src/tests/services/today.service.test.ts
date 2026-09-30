import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import type { Course, StudyDay, Task } from '@/types';
import { generateId, now } from '@/utils/id';

function makeCourse(overrides: Partial<Course> = {}): Course {
  return { id: generateId(), title: 'Test Course', description: 'A test', provider: 'Test', originalDocumentName: null, originalDocumentContent: null, importStatus: 'confirmed', importedAt: now(), updatedAt: now(), version: 1, isActive: false, totalModules: 0, totalWeeks: 0, totalDays: 0, estimatedHours: 0, ...overrides };
}

function makeStudyDay(overrides: Partial<StudyDay> = {}): StudyDay {
  return { id: generateId(), courseId: 'c1', moduleId: 'm1', weekId: 'w1', dayNumber: 1, weekDayNumber: 1, title: 'Day 1', topic: 'Test Topic', description: '', confidenceScore: 'high', confidenceReason: '', learningObjectives: [], estimatedMinutes: 60, skills: [], scheduledDate: null, originalScheduledDate: null, isAssessment: false, isMilestone: false, createdAt: now(), ...overrides };
}

function makeTask(overrides: Partial<Task> = {}): Task {
  return { id: generateId(), courseId: 'c1', dayId: 'd1', title: 'Task 1', description: '', status: 'not_started', isCurriculumTask: false, order: 1, estimatedMinutes: 10, timeSpentMinutes: 0, notes: '', completedAt: null, createdAt: now(), updatedAt: now(), ...overrides };
}

describe('TodayService', () => {
  let todayService: typeof import('@/services/today.service').todayService;
  let db: import('@/database/db').PLearnDatabase;
  let courseRepository: typeof import('@/repositories/course.repository').courseRepository;
  let studyDayRepository: typeof import('@/repositories/study-day.repository').studyDayRepository;
  let taskRepository: typeof import('@/repositories/task.repository').taskRepository;
  let progressRepository: typeof import('@/repositories/progress.repository').progressRepository;

  beforeEach(async () => {
    const dbM = await import('@/database/db');
    const repoC = await import('@/repositories/course.repository');
    const repoD = await import('@/repositories/study-day.repository');
    const repoT = await import('@/repositories/task.repository');
    const repoP = await import('@/repositories/progress.repository');
    const srv = await import('@/services/today.service');
    
    db = dbM.db;
    courseRepository = repoC.courseRepository;
    studyDayRepository = repoD.studyDayRepository;
    taskRepository = repoT.taskRepository;
    progressRepository = repoP.progressRepository;
    todayService = srv.todayService;
    
    await db.courses.clear();
    await db.studyDays.clear();
    await db.tasks.clear();
    await db.dayProgress.clear();
    await db.studyStreak.clear();
  });

  afterEach(async () => {
    await db.courses.clear();
    await db.studyDays.clear();
    await db.tasks.clear();
    await db.dayProgress.clear();
    await db.studyStreak.clear();
  });

  it('getTodayData returns null day when no days in DB', async () => {
    const course = makeCourse({ id: 'c1' });
    await courseRepository.create(course);
    const data = await todayService.getTodayData('c1');
    expect(data.day).toBeNull();
    expect(data.course?.id).toBe('c1');
  });

  it('getTodayData returns the first non-completed day', async () => {
    const course = makeCourse({ id: 'c1' });
    await courseRepository.create(course);
    
    const day1 = makeStudyDay({ id: 'd1', courseId: 'c1', dayNumber: 1 });
    const day2 = makeStudyDay({ id: 'd2', courseId: 'c1', dayNumber: 2 });
    await studyDayRepository.create(day1);
    await studyDayRepository.create(day2);

    // mark day1 as completed
    await progressRepository.create({
      id: 'p1', courseId: 'c1', dayId: 'd1', weekId: 'w1', moduleId: 'm1',
      completedTaskCount: 1, totalTaskCount: 1, completionPercentage: 100,
      timeSpentMinutes: 10, startedAt: now(), completedAt: now(),
      isCompleted: true, quizScore: null, notes: '', updatedAt: now()
    });

    const data = await todayService.getTodayData('c1');
    expect(data.day?.id).toBe('d2');
  });

  it('markTaskComplete updates task status to completed and updates progress', async () => {
    const course = makeCourse({ id: 'c1' });
    await courseRepository.create(course);
    const day = makeStudyDay({ id: 'd1', courseId: 'c1' });
    await studyDayRepository.create(day);
    const task = makeTask({ id: 't1', courseId: 'c1', dayId: 'd1' });
    await taskRepository.create(task);

    // getTodayData will create initial progress
    await todayService.getTodayData('c1');

    await todayService.markTaskComplete('t1', 'd1', 'c1');
    const updatedTask = await taskRepository.getById('t1');
    expect(updatedTask?.status).toBe('completed');
    expect(updatedTask?.completedAt).not.toBeNull();
    
    const progress = await progressRepository.getByDay('d1');
    expect(progress?.completedTaskCount).toBe(1);
    expect(progress?.isCompleted).toBe(true);
  });

  it('markTaskIncomplete updates task status back to not_started', async () => {
    const task = makeTask({ id: 't1', courseId: 'c1', dayId: 'd1', status: 'completed' });
    await taskRepository.create(task);
    await progressRepository.create({
      id: 'p1', courseId: 'c1', dayId: 'd1', weekId: 'w1', moduleId: 'm1',
      completedTaskCount: 1, totalTaskCount: 1, completionPercentage: 100,
      timeSpentMinutes: 10, startedAt: now(), completedAt: now(),
      isCompleted: true, quizScore: null, notes: '', updatedAt: now()
    });

    await todayService.markTaskIncomplete('t1', 'd1', 'c1');
    const updatedTask = await taskRepository.getById('t1');
    expect(updatedTask?.status).toBe('not_started');
    expect(updatedTask?.completedAt).toBeNull();
    
    const progress = await progressRepository.getByDay('d1');
    expect(progress?.completedTaskCount).toBe(0);
    expect(progress?.isCompleted).toBe(false);
  });

  it('logStudyTime increments timeSpentMinutes on DayProgress', async () => {
    await progressRepository.create({
      id: 'p1', courseId: 'c1', dayId: 'd1', weekId: 'w1', moduleId: 'm1',
      completedTaskCount: 0, totalTaskCount: 1, completionPercentage: 0,
      timeSpentMinutes: 10, startedAt: now(), completedAt: null,
      isCompleted: false, quizScore: null, notes: '', updatedAt: now()
    });

    await todayService.logStudyTime('d1', 'c1', 15);
    const progress = await progressRepository.getByDay('d1');
    expect(progress?.timeSpentMinutes).toBe(25);
  });
});
