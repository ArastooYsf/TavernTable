import { useTranslation } from 'react-i18next';
import { Choice } from './Choice';
import { useSettings } from './settings';

export function SettingsPanel({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const s = useSettings();
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <section className="sheet" role="dialog" aria-modal="true" aria-label={t('settings.title')} onClick={(e) => e.stopPropagation()}>
        <h2>{t('settings.title')}</h2>
        <Choice label={t('fl.language')} value={s.lang} options={['en', 'fa'] as const} labels={{ en: 'English', fa: 'فارسی' }} onChange={(lang) => s.update({ lang })} />
        <Choice label={t('fl.theme')} value={s.theme} options={['system', 'light', 'dark'] as const} onChange={(theme) => s.update({ theme })} />
        <Choice label={t('fl.motion')} value={s.motion} options={['full', 'reduced', 'off'] as const} onChange={(motion) => s.update({ motion })} />
        <Choice label={t('fl.data')} value={s.data} options={['normal', 'low'] as const} hint={t('fl.dataHint')} onChange={(data) => s.update({ data })} />
        <button className="primary" onClick={onClose}>{t('settings.close')}</button>
      </section>
    </div>
  );
}
