import { generateId, now } from '@/utils/id';
import type { Quiz, QuizQuestion, QuizAttempt, QuizQuestionType } from '@/types';
import { quizRepository } from '@/repositories/quiz.repository';
import { aiService } from '@/ai/ai-service';
import { DAILY_TOPICS } from '@/data/daily-lessons';

class QuizService {
  async generateQuiz(dayId: string, courseId: string, topic: string, objectives: string[]): Promise<Quiz> {
    const existing = await quizRepository.getByDay(dayId);
    if (existing) return existing;

    const prompt = `Generate a 5-question multiple choice quiz about "${topic}".
Objectives covered: ${objectives.join(', ')}.
Return ONLY a JSON array (no markdown, no explanation) with exactly 5 objects:
[{"questionText": "...", "questionType": "multiple_choice", "options": ["A", "B", "C", "D"], "correctAnswer": "A", "explanation": "..."}]`;

    let parsedQuestions: any[] = [];
    try {
      const response = await aiService.complete([{ role: 'user', content: prompt }]);
      const clean = response.content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      parsedQuestions = JSON.parse(clean);
    } catch (e) {
      console.error('Failed to parse AI quiz response', e);
      const known = DAILY_TOPICS.find(t => t.lessons.some(l => l.title.toLowerCase() === topic.toLowerCase()));
      parsedQuestions = known ? known.lessons.map(l => ({ questionText: l.question, questionType: 'multiple_choice', options: l.options, correctAnswer: l.options[l.correctIndex], explanation: l.explanation })) : [
        { questionText: `What is the main concept covered in ${topic}?`, questionType: 'multiple_choice', options: ['Core principles', 'Advanced patterns', 'Edge cases', 'All of the above'], correctAnswer: 'All of the above', explanation: `${topic} covers all these areas.` },
        { questionText: `Which of the following best describes ${topic}?`, questionType: 'multiple_choice', options: ['A programming concept', 'A design pattern', 'A framework feature', 'A data structure'], correctAnswer: 'A programming concept', explanation: `${topic} is fundamentally a programming concept.` },
        { questionText: `When would you use ${topic} in a project?`, questionType: 'multiple_choice', options: ['Always', 'When it solves a specific problem', 'Never', 'Only in production'], correctAnswer: 'When it solves a specific problem', explanation: 'Best practices guide when to apply any concept.' },
      ];
    }

    const quiz: Quiz = {
      id: generateId(), courseId, dayId, weekId: 'unknown', moduleId: 'unknown',
      title: `${topic} Quiz`, description: `Test your knowledge on ${topic}`,
      difficulty: 'medium', questionCount: parsedQuestions.length,
      attemptCount: 0, bestScore: 0, lastAttemptAt: null, createdAt: now()
    };
    await quizRepository.create(quiz);

    for (let i = 0; i < parsedQuestions.length; i++) {
      const q = parsedQuestions[i];
      const question: QuizQuestion = {
        id: generateId(), quizId: quiz.id, order: i, questionText: q.questionText,
        questionType: q.questionType as QuizQuestionType, options: q.options || null,
        correctAnswer: q.correctAnswer, explanation: q.explanation || '',
        tags: [], points: 1
      };
      await quizRepository.createQuestion(question);
    }

    return quiz;
  }

  async getQuizForDay(dayId: string): Promise<{ quiz: Quiz; questions: QuizQuestion[] } | null> {
    const quiz = await quizRepository.getByDay(dayId);
    if (!quiz) return null;
    const questions = await quizRepository.getQuestions(quiz.id);
    return { quiz, questions };
  }

  async startAttempt(quizId: string, courseId: string, dayId: string): Promise<QuizAttempt> {
    const attempt: QuizAttempt = {
      id: generateId(), quizId, courseId, dayId,
      answers: {}, score: 0, maxScore: 0, percentage: 0,
      passed: false, timeTakenSeconds: 0,
      startedAt: now(), completedAt: null
    };
    await quizRepository.createAttempt(attempt);
    return attempt;
  }

  async submitAttempt(attemptId: string, quizId: string, answers: Record<string, string>): Promise<QuizAttempt> {
    const questions = await quizRepository.getQuestions(quizId);
    let score = 0;
    let maxScore = 0;
    for (const q of questions) {
      maxScore += q.points;
      if (answers[q.id] === q.correctAnswer) {
        score += q.points;
      }
    }

    const percentage = maxScore > 0 ? (score / maxScore) * 100 : 0;
    const passed = percentage >= 70;
    
    const attempt = await quizRepository.getAttempt(attemptId);
    if (!attempt) throw new Error('Attempt not found');
    
    const timeTaken = Math.floor((new Date().getTime() - new Date(attempt.startedAt).getTime()) / 1000);
    
    const updates: Partial<QuizAttempt> = {
      answers, score, maxScore, percentage, passed, timeTakenSeconds: timeTaken, completedAt: now()
    };
    await quizRepository.updateAttempt(attemptId, updates);
    
    const quiz = await quizRepository.getById(quizId);
    if (quiz) {
      await quizRepository.update(quizId, {
        attemptCount: quiz.attemptCount + 1,
        bestScore: Math.max(quiz.bestScore, percentage),
        lastAttemptAt: now()
      });
    }

    return { ...attempt, ...updates };
  }

  async getAttemptHistory(quizId: string): Promise<QuizAttempt[]> {
    return quizRepository.getAttemptsByQuiz(quizId);
  }
}

export const quizService = new QuizService();
