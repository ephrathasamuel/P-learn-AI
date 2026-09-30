// NEVER import this file directly in components. Use repositories only.
import Dexie, { type Table } from 'dexie';
import type {
  UserProfile, Course, CourseModule, Week, StudyDay, Task,
  DayProgress, StudySession, StudyStreak, Skill, VideoResource,
  PracticeResource, Project, Note, AIMessage, AIConversation,
  Quiz, QuizQuestion, QuizAttempt, JobPosting, CareerGap, AppSettings,
} from '@/types';

export class PLearnDatabase extends Dexie {
  users!: Table<UserProfile>;
  courses!: Table<Course>;
  modules!: Table<CourseModule>;
  weeks!: Table<Week>;
  studyDays!: Table<StudyDay>;
  tasks!: Table<Task>;
  dayProgress!: Table<DayProgress>;
  studySessions!: Table<StudySession>;
  studyStreak!: Table<StudyStreak>;
  skills!: Table<Skill>;
  videoResources!: Table<VideoResource>;
  practiceResources!: Table<PracticeResource>;
  projects!: Table<Project>;
  notes!: Table<Note>;
  aiMessages!: Table<AIMessage>;
  aiConversations!: Table<AIConversation>;
  quizzes!: Table<Quiz>;
  quizQuestions!: Table<QuizQuestion>;
  quizAttempts!: Table<QuizAttempt>;
  jobPostings!: Table<JobPosting>;
  careerGaps!: Table<CareerGap>;
  settings!: Table<AppSettings>;

  constructor() {
    super('PLearnAI');
    this.version(2).stores({
      users: 'id, name',
      courses: 'id, title, isActive, importStatus',
      modules: 'id, courseId, order',
      weeks: 'id, courseId, moduleId, weekNumber',
      studyDays: 'id, courseId, moduleId, weekId, dayNumber, scheduledDate',
      tasks: 'id, courseId, dayId, status, isCurriculumTask, order',
      dayProgress: 'id, courseId, dayId, weekId, moduleId, isCompleted',
      studySessions: 'id, courseId, dayId, isActive, startedAt',
      studyStreak: 'id, userId',
      skills: 'id, courseId, name, category, status',
      videoResources: 'id, dayId, courseId',
      practiceResources: 'id, category, *topics',
      projects: 'id, courseId, dayId, difficulty, status',
      notes: 'id, courseId, entityType, entityId, *tags',
      aiMessages: 'id, conversationId, role, createdAt',
      aiConversations: 'id, courseId, dayId',
      quizzes: 'id, courseId, dayId',
      quizQuestions: 'id, quizId, questionType',
      quizAttempts: 'id, quizId, dayId, courseId, completedAt',
      jobPostings: 'id, title, collectedAt',
      careerGaps: 'id, userId, courseId, priority',
      settings: 'id',
    });
  }
}

export const db = new PLearnDatabase();
