import { describe, it, expect } from 'vitest';
import { cardsService, type Card } from '@/services/cards.service';
import { MATHS_TOPICS, mathsService } from '@/services/maths.service';
import { planLessons } from '@/services/plan.service';

const card = (over: Partial<Card> = {}): Card => ({ id: 'a', materialId: 'm', prompt: '____ is x', answer: 'A', intervalDays: 0, dueDate: '2026-12-30', reviews: 0, ...over });

describe('Practice', () => {
  it('makes gap cards from simple sentences', () => {
    expect(cardsService.makeDrafts('An enzyme is a protein that speeds up a reaction. It is useful here.')).toEqual([{ prompt: '____ is a protein that speeds up a reaction', answer: 'Enzyme' }]);
  });
  it('spaces a card further apart when it is remembered', () => {
    const first = cardsService.rate(card(), 'good', '2026-12-30');
    expect(first.dueDate).toBe('2027-01-01');
    expect(cardsService.rate(first, 'good', '2027-01-01').intervalDays).toBe(5);
    expect(cardsService.rate(first, 'again', '2027-01-01').dueDate).toBe('2027-01-01');
  });
  it('gives every maths question four different options', () => {
    for (const t of MATHS_TOPICS) for (let i = 0; i < 500; i++) {
      const q = mathsService.makeQuestion(t.id);
      expect(new Set(q.options).size).toBe(4);
      expect(q.correctIndex >= 0).toBe(true);
    }
  });
  it('plans every lesson before the exam', () => {
    const plan = planLessons(['1', '2', '3', '4', '5'], '2026-12-30', '2027-01-02');
    expect(plan.map(p => p.date)).toEqual(['2026-12-30', '2026-12-31', '2027-01-01']);
    expect(plan.flatMap(p => p.titles)).toHaveLength(5);
  });
});
