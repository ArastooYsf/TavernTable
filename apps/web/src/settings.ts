import type { DataMode, Lang, MotionMode, Role, Theme } from '@tt/shared';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface Settings {
  lang: Lang; theme: Theme; motion: MotionMode; data: DataMode; role: Role; onboarded: boolean;
}
type Store = Settings & { update: (p: Partial<Settings>) => void };

const reduce = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const guessLang = (): Lang => (typeof navigator !== 'undefined' && navigator.language.startsWith('fa') ? 'fa' : 'en');

export const useSettings = create<Store>()(
  persist(
    (set) => ({
      lang: guessLang(), theme: 'system', motion: reduce ? 'off' : 'full', data: 'normal', role: 'player', onboarded: false,
      update: (p) => set(p),
    }),
    { name: 'tt-settings' },
  ),
);
