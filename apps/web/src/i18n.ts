import { locales } from '@tt/shared';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { useSettings } from './settings';

i18n.use(initReactI18next).init({
  resources: { en: { translation: locales.en }, fa: { translation: locales.fa } },
  lng: useSettings.getState().lang,
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
});
export default i18n;
