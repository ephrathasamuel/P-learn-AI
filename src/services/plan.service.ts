import { addDays } from '@/services/cards.service';

export interface PlannedDay { date: string; titles: string[]; }

const toUtc = (d: string) => { const [y, m, day] = d.split('-').map(Number); return Date.UTC(y, m - 1, day); };
export const daysBetween = (from: string, to: string) => Math.round((toUtc(to) - toUtc(from)) / 86_400_000);

/** Spreads lessons evenly from today to the day before the exam. */
export function planLessons(titles: string[], today: string, examDate: string): PlannedDay[] {
  const days = daysBetween(today, examDate);
  if (days < 1) return [];
  const plan = new Map<string, string[]>();
  titles.forEach((title, i) => {
    const date = addDays(today, Math.floor((i * days) / titles.length));
    plan.set(date, [...(plan.get(date) ?? []), title]);
  });
  return [...plan].map(([date, t]) => ({ date, titles: t }));
}
