import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { cardsService, localDate, type Card, type CardDraft, type Material, type Rating } from '@/services/cards.service';
import { generateId } from '@/utils/id';

interface CardsStore {
  materials: Material[];
  cards: Card[];
  addMaterial: (title: string, text: string) => string;
  removeMaterial: (id: string) => void;
  addCards: (materialId: string, drafts: CardDraft[]) => void;
  rate: (cardId: string, rating: Rating) => void;
}

const BIOLOGY: Material = {
  id: 'sample-biology', title: 'Biology notes (sample)',
  text: 'Photosynthesis is the process by which green plants use light to make food.\nChlorophyll is the green pigment that takes in light energy.\nGlucose is the sugar that plants make and use for energy.\nStomata are the small openings in a leaf that let gases in and out.\nOxygen is the gas that plants release during photosynthesis.',
};

export const useCardsStore = create<CardsStore>()(
  persist(
    (set) => ({
      materials: [BIOLOGY],
      cards: [],
      addMaterial: (title, text) => {
        const id = generateId();
        set((s) => ({ materials: [{ id, title, text }, ...s.materials] }));
        return id;
      },
      removeMaterial: (id) => set((s) => ({
        materials: s.materials.filter(m => m.id !== id), cards: s.cards.filter(c => c.materialId !== id),
      })),
      addCards: (materialId, drafts) => set((s) => {
        const have = new Set(s.cards.filter(c => c.materialId === materialId).map(c => c.prompt));
        const fresh = drafts.filter(d => !have.has(d.prompt)).map((d): Card => ({
          ...d, id: generateId(), materialId, intervalDays: 0, dueDate: localDate(), reviews: 0,
        }));
        return { cards: [...s.cards, ...fresh] };
      }),
      rate: (cardId, rating) => set((s) => ({
        cards: s.cards.map(c => (c.id === cardId ? cardsService.rate(c, rating) : c)),
      })),
    }),
    { name: 'plearn-cards-store', partialize: (s) => ({ materials: s.materials, cards: s.cards }) }
  )
);
