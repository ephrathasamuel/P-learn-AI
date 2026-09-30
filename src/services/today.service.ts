import { courseRepository } from '@/repositories/course.repository';
import { progressRepository } from '@/repositories/progress.repository';
import { studyDayRepository } from '@/repositories/study-day.repository';
import { taskRepository } from '@/repositories/task.repository';
import type { Course, DayProgress, StudyDay, StudyStreak, Task } from '@/types';

export interface TodayData {
  day: StudyDay | null;
  tasks: Task[];
  progress: DayProgress | null;
  course: Course | null;
  dayNumber: number;
  weekNumber: number;
  totalDays: number;
  completedDays: number;
  currentStreak: number;
}

class TodayService {
  async getTodayData(courseId: string): Promise<TodayData> {
    const course = await courseRepository.getById(courseId);
    const allDays = await studyDayRepository.getByCourse(courseId);
    const completedProgresses = await progressRepository.getCompleted(courseId);
    const completedDayIds = new Set(completedProgresses.map((p) => p.dayId));

    // Find the first non-completed day
    let currentDay = allDays.find((d) => !completedDayIds.has(d.id));
      // All days completed — currentDay stays undefined naturally


    let tasks: Task[] = [];
    let progress: DayProgress | null = null;
    let dayNumber = 0;
    let weekNumber = 0;

    if (currentDay) {
      tasks = await taskRepository.getByDay(currentDay.id);
      tasks.sort((a, b) => a.order - b.order);
      const existingProgress = await progressRepository.getByDay(currentDay.id);
      if (existingProgress) {
        progress = existingProgress;
      } else {
        progress = {
          id: crypto.randomUUID(),
          courseId,
          dayId: currentDay.id,
          weekId: currentDay.weekId,
          moduleId: currentDay.moduleId,
          completedTaskCount: 0,
          totalTaskCount: tasks.length,
          completionPercentage: 0,
          timeSpentMinutes: 0,
          startedAt: new Date().toISOString(),
          completedAt: null,
          isCompleted: false,
          quizScore: null,
          notes: '',
          updatedAt: new Date().toISOString(),
        };
        await progressRepository.create(progress);
      }
      dayNumber = currentDay.dayNumber;
      weekNumber = currentDay.weekDayNumber; // Assuming weekDayNumber or we can map weekId?
    }

    const streak = await this.getStreak('default-user');

    return {
      day: currentDay || null,
      tasks,
      progress,
      course: course || null,
      dayNumber,
      weekNumber,
      totalDays: course?.totalDays || 0,
      completedDays: completedProgresses.length,
      currentStreak: streak?.currentStreak || 0,
    };
  }

  async markTaskComplete(taskId: string, dayId: string, courseId: string): Promise<void> {
    await taskRepository.updateStatus(taskId, 'completed');
    await taskRepository.update(taskId, { completedAt: new Date().toISOString() });
    await this.updateDayProgress(dayId, courseId);
  }

  async markTaskIncomplete(taskId: string, dayId: string, courseId: string): Promise<void> {
    await taskRepository.updateStatus(taskId, 'not_started');
    await taskRepository.update(taskId, { completedAt: null });
    await this.updateDayProgress(dayId, courseId);
  }

  private async updateDayProgress(dayId: string, _courseId: string): Promise<void> {
    const tasks = await taskRepository.getByDay(dayId);
    const completedTasks = tasks.filter((t) => t.status === 'completed');
    const isCompleted = tasks.length > 0 && completedTasks.length === tasks.length;
    
    let progress = await progressRepository.getByDay(dayId);
    
    if (progress) {
      await progressRepository.update(progress.id, {
        completedTaskCount: completedTasks.length,
        totalTaskCount: tasks.length,
        completionPercentage: tasks.length > 0 ? (completedTasks.length / tasks.length) * 100 : 0,
        isCompleted,
        completedAt: isCompleted && !progress.isCompleted ? new Date().toISOString() : progress.completedAt,
        updatedAt: new Date().toISOString(),
      });
      if (isCompleted && !progress.isCompleted) {
        await this.updateStreak('default-user');
      }
    }
  }

  async logStudyTime(dayId: string, _courseId: string, minutes: number): Promise<void> {
    let progress = await progressRepository.getByDay(dayId);
    if (progress) {
      await progressRepository.update(progress.id, {
        timeSpentMinutes: progress.timeSpentMinutes + minutes,
        updatedAt: new Date().toISOString(),
      });
    }
  }

  async skipToNextDay(courseId: string): Promise<void> {
    const data = await this.getTodayData(courseId);
    if (data.day && data.progress) {
      await progressRepository.update(data.progress.id, {
        isCompleted: true,
        completedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    }
  }

  async getStreak(userId: string): Promise<StudyStreak | undefined> {
    return progressRepository.getStreak(userId);
  }

  async updateStreak(userId: string): Promise<void> {
    let streak = await progressRepository.getStreak(userId);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    if (!streak) {
      streak = {
        id: crypto.randomUUID(),
        userId,
        currentStreak: 1,
        longestStreak: 1,
        lastStudyDate: today.toISOString(),
        totalStudyDays: 1,
        totalStudyMinutes: 0,
        updatedAt: now.toISOString(),
      };
      await progressRepository.upsertStreak(streak);
      return;
    }

    if (streak.lastStudyDate) {
      const lastStudy = new Date(streak.lastStudyDate);
      const diffTime = Math.abs(today.getTime() - lastStudy.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 

      if (diffDays === 1) {
        streak.currentStreak += 1;
        if (streak.currentStreak > streak.longestStreak) {
          streak.longestStreak = streak.currentStreak;
        }
        streak.totalStudyDays += 1;
      } else if (diffDays > 1) {
        streak.currentStreak = 1;
        streak.totalStudyDays += 1;
      }
    } else {
      streak.currentStreak = 1;
      streak.totalStudyDays = 1;
    }

    streak.lastStudyDate = today.toISOString();
    streak.updatedAt = now.toISOString();

    await progressRepository.upsertStreak(streak);
  }
}

export const todayService = new TodayService();
