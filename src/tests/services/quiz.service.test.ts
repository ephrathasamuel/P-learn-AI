import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { db } from '@/database/db';
import { quizService } from '@/services/quiz.service';
import { quizRepository } from '@/repositories/quiz.repository';
import { generateId } from '@/utils/id';
import type { Quiz, QuizQuestion, QuizQuestionType } from '@/types';

// Mock AI service
vi.mock('@/ai/ai-service', () => ({
  aiService: {
    complete: vi.fn().mockResolvedValue({
      content: JSON.stringify([
        {
          questionText: 'Test Question',
          questionType: 'multiple_choice',
          options: ['A', 'B', 'C', 'D'],
          correctAnswer: 'A',
          explanation: 'Because A is first.'
        }
      ])
    })
  }
}));

describe('QuizService', () => {
  beforeEach(async () => {
    await db.quizzes.clear();
    await db.quizQuestions.clear();
    await db.quizAttempts.clear();
  });

  afterEach(async () => {
    await db.quizzes.clear();
    await db.quizQuestions.clear();
    await db.quizAttempts.clear();
    vi.clearAllMocks();
  });

  it('getQuizForDay returns null when no quiz exists', async () => {
    const result = await quizService.getQuizForDay('day-1');
    expect(result).toBeNull();
  });

  it('startAttempt creates an attempt with empty answers', async () => {
    const quizId = 'quiz-1';
    const courseId = 'course-1';
    const dayId = 'day-1';
    
    const attempt = await quizService.startAttempt(quizId, courseId, dayId);
    
    expect(attempt).toBeDefined();
    expect(attempt.quizId).toBe(quizId);
    expect(attempt.courseId).toBe(courseId);
    expect(attempt.dayId).toBe(dayId);
    expect(attempt.answers).toEqual({});
    expect(attempt.score).toBe(0);
    expect(attempt.passed).toBe(false);
  });

  it('submitAttempt correctly scores answers and marks passed if >= 70%', async () => {
    const quizId = generateId();
    const courseId = 'course-1';
    const dayId = 'day-1';

    const quiz: Quiz = {
      id: quizId,
      courseId,
      dayId,
      weekId: 'w1',
      moduleId: 'm1',
      title: 'Test Quiz',
      description: 'Desc',
      difficulty: 'easy',
      questionCount: 2,
      attemptCount: 0,
      bestScore: 0,
      lastAttemptAt: null,
      createdAt: new Date().toISOString()
    };
    await quizRepository.create(quiz);

    const q1: QuizQuestion = {
      id: 'q1',
      quizId,
      order: 0,
      questionText: 'Q1',
      questionType: 'multiple_choice' as QuizQuestionType,
      options: ['A', 'B'],
      correctAnswer: 'A',
      explanation: 'Exp',
      tags: [],
      points: 1
    };
    
    const q2: QuizQuestion = {
      id: 'q2',
      quizId,
      order: 1,
      questionText: 'Q2',
      questionType: 'multiple_choice' as QuizQuestionType,
      options: ['C', 'D'],
      correctAnswer: 'C',
      explanation: 'Exp',
      tags: [],
      points: 1
    };
    
    await quizRepository.createQuestion(q1);
    await quizRepository.createQuestion(q2);

    const attempt = await quizService.startAttempt(quizId, courseId, dayId);
    
    // Both correct -> 100% -> Passed
    const submitted = await quizService.submitAttempt(attempt.id, quizId, { 'q1': 'A', 'q2': 'C' });
    
    expect(submitted.score).toBe(2);
    expect(submitted.maxScore).toBe(2);
    expect(submitted.percentage).toBe(100);
    expect(submitted.passed).toBe(true);
  });

  it('submitAttempt marks failed if < 70%', async () => {
    const quizId = generateId();
    const courseId = 'course-1';
    const dayId = 'day-1';

    const quiz: Quiz = {
      id: quizId,
      courseId,
      dayId,
      weekId: 'w1',
      moduleId: 'm1',
      title: 'Test Quiz',
      description: 'Desc',
      difficulty: 'easy',
      questionCount: 2,
      attemptCount: 0,
      bestScore: 0,
      lastAttemptAt: null,
      createdAt: new Date().toISOString()
    };
    await quizRepository.create(quiz);

    const q1: QuizQuestion = {
      id: 'q1',
      quizId,
      order: 0,
      questionText: 'Q1',
      questionType: 'multiple_choice' as QuizQuestionType,
      options: ['A', 'B'],
      correctAnswer: 'A',
      explanation: 'Exp',
      tags: [],
      points: 1
    };
    
    const q2: QuizQuestion = {
      id: 'q2',
      quizId,
      order: 1,
      questionText: 'Q2',
      questionType: 'multiple_choice' as QuizQuestionType,
      options: ['C', 'D'],
      correctAnswer: 'C',
      explanation: 'Exp',
      tags: [],
      points: 1
    };
    
    await quizRepository.createQuestion(q1);
    await quizRepository.createQuestion(q2);

    const attempt = await quizService.startAttempt(quizId, courseId, dayId);
    
    // One correct out of 2 -> 50% -> Failed
    const submitted = await quizService.submitAttempt(attempt.id, quizId, { 'q1': 'A', 'q2': 'D' });
    
    expect(submitted.score).toBe(1);
    expect(submitted.maxScore).toBe(2);
    expect(submitted.percentage).toBe(50);
    expect(submitted.passed).toBe(false);
  });
});
