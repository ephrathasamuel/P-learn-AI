export interface CardDraft { prompt: string; answer: string; }

export interface Card extends CardDraft {
  id: string;
  materialId: string;
  /** Days until the next review. 0 means the card is new or was forgotten. */
  intervalDays: number;
  /** Local date, YYYY-MM-DD. */
  dueDate: string;
  reviews: number;
}

export interface Material { id: string; title: string; text: string; }

export type Rating = 'again' | 'hard' | 'good' | 'easy';

export interface ChoiceQuestion { question: string; options: string[]; correctIndex: number; explanation: string; }

export const GAP = '____';

export function localDate(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split('-').map(Number);
  return localDate(new Date(y, m - 1, d + days));
}

export function shuffle<T>(items: T[], random: () => number = Math.random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

class CardsService {
  /** Makes fill-the-gap cards from simple sentences. No AI is used. */
  makeDrafts(text: string): CardDraft[] {
    const seen = new Set<string>();
    const drafts: CardDraft[] = [];
    for (const raw of text.split(/\n+|(?<=[.!?])\s+/)) {
      const line = raw.trim().replace(/^[-•*]\s+/, '').replace(/[.!?]+$/, '');
      const sentence = line.match(/^(.{2,50}?)\s+(is|are|means|was|were)\s+(.{4,})$/i);
      const term = line.match(/^([^:]{2,50}):\s*(.{4,})$/);
      let draft: CardDraft | null = null;
      if (term) draft = { prompt: `${GAP}: ${term[2]}`, answer: term[1].trim() };
      else if (sentence && !/^(it|this|that|these|those|they|he|she|there|we|you)$/i.test(sentence[1])) {
        draft = { prompt: `${GAP} ${sentence[2].toLowerCase()} ${sentence[3]}`, answer: sentence[1].replace(/^(an?|the)\s+/i, '') };
      }
      if (!draft || seen.has(draft.prompt)) continue;
      seen.add(draft.prompt);
      drafts.push({ ...draft, answer: draft.answer[0].toUpperCase() + draft.answer.slice(1) });
    }
    return drafts;
  }

  rate(card: Card, rating: Rating, today = localDate()): Card {
    const i = card.intervalDays;
    const next = {
      again: 0,
      hard: Math.max(1, Math.round(i * 1.2)),
      good: i === 0 ? 2 : Math.round(i * 2.5),
      easy: i === 0 ? 4 : Math.round(i * 3.5),
    }[rating];
    return { ...card, intervalDays: next, dueDate: addDays(today, next), reviews: card.reviews + 1 };
  }

  due(cards: Card[], today = localDate()): Card[] { return cards.filter(c => c.dueDate <= today); }

  /** Needs cards with at least two different answers. */
  makeQuiz(cards: Card[], count = 5, random: () => number = Math.random): ChoiceQuestion[] {
    const answers = [...new Set(cards.map(c => c.answer))];
    if (answers.length < 2) return [];
    return shuffle(cards, random).slice(0, count).map(card => {
      const wrong = shuffle(answers.filter(a => a !== card.answer), random).slice(0, 3);
      const options = shuffle([card.answer, ...wrong], random);
      return { question: card.prompt, options, correctIndex: options.indexOf(card.answer), explanation: card.prompt.replace(GAP, card.answer) + '.' };
    });
  }
}
export const cardsService = new CardsService();
