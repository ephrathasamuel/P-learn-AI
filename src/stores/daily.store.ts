import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { dailyLessonService, type DailyState } from '@/services/daily-lesson.service';

interface DailyStore {
  daily: DailyState;
  chooseTopic: (topicId: string) => void;
  answer: (answerIndex: number) => void;
  nextDay: () => void;
}

export const useDailyStore = create<DailyStore>()(
  persist(
    (set) => ({
      daily: dailyLessonService.start('algebra'),
      chooseTopic: (topicId) => set({ daily: dailyLessonService.start(topicId) }),
      answer: (answerIndex) => set((s) => ({ daily: dailyLessonService.answer(s.daily, answerIndex) })),
      nextDay: () => set((s) => ({ daily: dailyLessonService.nextDay(s.daily) })),
    }),
    { name: 'plearn-daily-store', partialize: (s) => ({ daily: s.daily }) }
  )
);
