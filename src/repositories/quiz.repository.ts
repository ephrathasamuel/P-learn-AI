import { db } from '@/database/db';
import type { Quiz, QuizQuestion, QuizAttempt, ID } from '@/types';

export class QuizRepository {
  // Quiz CRUD
  async getById(id: ID) { return db.quizzes.get(id); }
  async getByDay(dayId: ID) { return db.quizzes.where('dayId').equals(dayId).first(); }
  async create(entity: Quiz) { await db.quizzes.add(entity); return entity.id; }
  async update(id: ID, changes: Partial<Quiz>) { await db.quizzes.update(id, changes); }
  async getByCourse(courseId: ID) { return db.quizzes.where('courseId').equals(courseId).toArray(); }
  // Questions
  async getQuestions(quizId: ID) { return db.quizQuestions.where('quizId').equals(quizId).sortBy('order'); }
  async createQuestion(entity: QuizQuestion) { await db.quizQuestions.add(entity); }
  // Attempts
  async createAttempt(entity: QuizAttempt) { await db.quizAttempts.add(entity); return entity.id; }
  async updateAttempt(id: ID, changes: Partial<QuizAttempt>) { await db.quizAttempts.update(id, changes); }
  async getAttempt(id: ID) { return db.quizAttempts.get(id); }
  async getAttemptsByQuiz(quizId: ID) { return db.quizAttempts.where('quizId').equals(quizId).sortBy('startedAt'); }
}

export const quizRepository = new QuizRepository();
