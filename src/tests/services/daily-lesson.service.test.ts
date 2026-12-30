import { describe, it, expect } from 'vitest';
import { DAILY_TOPICS } from '@/data/daily-lessons';
import { dailyLessonService as svc } from '@/services/daily-lesson.service';

describe('DailyLessonService', () => {
  it('returns a missed question two days later', () => {
    let s = svc.answer(svc.start('algebra'), 0);
    s = svc.answer(svc.nextDay(s), 1);
    s = svc.nextDay(s);
    expect(svc.current(s)).toEqual({ day: 3, lessonIndex: 0, answerIndex: null, returnedFromDay: 1 });
  });

  it('treats a skipped question as missed', () => {
    const s = svc.nextDay(svc.nextDay(svc.start('algebra')));
    expect(svc.current(s).returnedFromDay).toBe(1);
  });

  it('does not let an answer be changed', () => {
    const s = svc.answer(svc.start('algebra'), 1);
    expect(svc.answer(s, 0)).toBe(s);
  });

  it('finishes each topic after its last lesson', () => {
    for (const topic of DAILY_TOPICS) {
      let s = svc.start(topic.id);
      for (const lesson of topic.lessons) s = svc.nextDay(svc.answer(s, lesson.correctIndex));
      expect(svc.current(s).lessonIndex).toBeNull();
      expect(svc.results(s, 30).filter(r => r === 'right')).toHaveLength(topic.lessons.length);
    }
  });
});
