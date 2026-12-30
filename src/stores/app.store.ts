import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface AppState {
  theme: 'light' | 'dark' | 'system'; setTheme: (t: 'light' | 'dark' | 'system') => void;
  activeCourseId: string | null; setActiveCourseId: (id: string | null) => void;
  isAIAvailable: boolean; setAIAvailable: (v: boolean) => void;
  isOnline: boolean; setOnline: (v: boolean) => void;
  isInitialized: boolean; setInitialized: (v: boolean) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      theme: 'light', setTheme: (theme) => set({ theme }),
      activeCourseId: null, setActiveCourseId: (id) => set({ activeCourseId: id }),
      isAIAvailable: false, setAIAvailable: (v) => set({ isAIAvailable: v }),
      isOnline: navigator.onLine, setOnline: (v) => set({ isOnline: v }),
      isInitialized: false, setInitialized: (v) => set({ isInitialized: v }),
    }),
    { name: 'plearn-app-store', partialize: (s) => ({ theme: s.theme, activeCourseId: s.activeCourseId }) }
  )
);
