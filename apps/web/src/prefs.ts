import { isRtl } from '@tt/shared';
import { useEffect } from 'react';
import i18n from './i18n';
import { useSettings } from './settings';

/** Mirrors settings onto <html> so CSS (and the future map renderer) can react to them. */
export function useApplyPrefs() {
  const { lang, theme, motion, data } = useSettings();
  useEffect(() => {
    const el = document.documentElement;
    el.lang = lang;
    el.dir = isRtl(lang) ? 'rtl' : 'ltr';
    if (theme === 'system') el.removeAttribute('data-theme'); else el.dataset.theme = theme;
    el.dataset.motion = data === 'low' ? 'off' : motion;
    el.dataset.data = data;
    void i18n.changeLanguage(lang);
  }, [lang, theme, motion, data]);
}
