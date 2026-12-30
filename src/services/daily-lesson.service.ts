import { DAILY_TOPICS, type DailyLesson, type DailyTopic } from '@/data/daily-lessons';

/** A missed question returns this many days later. */
export const RETURN_AFTER_DAYS = 2;

export interface DailyEntry {
  day: number;
  /** null means every lesson in the topic is finished. */
  lessonIndex: number | null;
  answerIndex: number | null;
  /** The day the question was first missed, or null for a new lesson. */
  returnedFromDay: number | null;
}

export interface MissedQuestion { lessonIndex: number; fromDay: number; dueDay: number; }

export interface DailyState {
  topicId: string;
  nextLessonIndex: number;
  missed: MissedQuestion[];
  entries: DailyEntry[];
}

export type DayResult = 'right' | 'wrong' | null;

export class DailyLessonService {
  getTopic(topicId: string): DailyTopic {
    return DAILY_TOPICS.find(t => t.id === topicId) ?? DAILY_TOPICS[0];
  }

  start(topicId: string): DailyState {
    return {
      topicId: this.getTopic(topicId).id, nextLessonIndex: 1, missed: [],
      entries: [{ day: 1, lessonIndex: 0, answerIndex: null, returnedFromDay: null }],
    };
  }

  current(state: DailyState): DailyEntry { return state.entries[state.entries.length - 1]; }

  getLesson(state: DailyState, entry: DailyEntry): DailyLesson | null {
    return entry.lessonIndex === null ? null : this.getTopic(state.topicId).lessons[entry.lessonIndex];
  }

  result(state: DailyState, entry: DailyEntry): DayResult {
    const lesson = this.getLesson(state, entry);
    if (!lesson || entry.answerIndex === null) return null;
    return entry.answerIndex === lesson.correctIndex ? 'right' : 'wrong';
  }

  answer(state: DailyState, answerIndex: number): DailyState {
    const entry = this.current(state);
    if (entry.lessonIndex === null || entry.answerIndex !== null) return state;
    const answered = { ...entry, answerIndex };
    const next = { ...state, entries: [...state.entries.slice(0, -1), answered] };
    return this.result(next, answered) === 'wrong' ? this.addMissed(next, answered) : next;
  }

  nextDay(state: DailyState): DailyState {
    const entry = this.current(state);
    if (entry.lessonIndex === null) return state;
    const s = entry.answerIndex === null ? this.addMissed(state, entry) : state;
    const day = entry.day + 1;
    const hasNew = s.nextLessonIndex < this.getTopic(s.topicId).lessons.length;
    const due = s.missed.find(m => m.dueDay <= day) ?? (hasNew ? undefined : s.missed[0]);

    if (due) {
      return {
        ...s, missed: s.missed.filter(m => m !== due),
        entries: [...s.entries, { day, lessonIndex: due.lessonIndex, answerIndex: null, returnedFromDay: due.fromDay }],
      };
    }
    return {
      ...s, nextLessonIndex: hasNew ? s.nextLessonIndex + 1 : s.nextLessonIndex,
      entries: [...s.entries, { day, lessonIndex: hasNew ? s.nextLessonIndex : null, answerIndex: null, returnedFromDay: null }],
    };
  }

  /** One result per day, for the class page. */
  results(state: DailyState, days: number): DayResult[] {
    const out: DayResult[] = Array(days).fill(null);
    state.entries.forEach(e => { if (e.day <= days) out[e.day - 1] = this.result(state, e); });
    return out;
  }

  private addMissed(state: DailyState, entry: DailyEntry): DailyState {
    if (entry.lessonIndex === null) return state;
    return { ...state, missed: [...state.missed, { lessonIndex: entry.lessonIndex, fromDay: entry.day, dueDay: entry.day + RETURN_AFTER_DAYS }] };
  }
}
export const dailyLessonService = new DailyLessonService();
