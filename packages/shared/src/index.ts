import en from './locales/en.json';
import fa from './locales/fa.json';

export type Lang = 'en' | 'fa';
export type Theme = 'system' | 'light' | 'dark';
export type MotionMode = 'full' | 'reduced' | 'off';
export type DataMode = 'normal' | 'low';
export type Role = 'dm' | 'player';

export const locales = { en, fa } as const;
export const isRtl = (l: Lang) => l === 'fa';

export * from './pack';
