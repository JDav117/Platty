import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { withViewTransition } from '../utils/viewTransition';

const systemPrefersDark = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches;

// El tema arranca en el del sistema operativo y solo se fija cuando la
// persona lo cambia a mano.
export const useUIStore = create(
  persist(
    (set, get) => ({
      theme: null,
      sidebarOpen: false,
      resolvedTheme: () => get().theme || (systemPrefersDark() ? 'dark' : 'light'),
      toggleTheme: () => {
        const next = get().resolvedTheme() === 'dark' ? 'light' : 'dark';
        withViewTransition(() => {
          document.documentElement.classList.toggle('dark', next === 'dark');
          set({ theme: next });
        });
      },
      setSidebarOpen: (o) => set({ sidebarOpen: o }),
    }),
    { name: 'platty-ui', partialize: (s) => ({ theme: s.theme }) }
  )
);
