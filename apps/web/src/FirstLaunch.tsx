import { useTranslation } from 'react-i18next';
import { Choice } from './Choice';
import { useSettings } from './settings';

export function FirstLaunch() {
  const { t } = useTranslation();
  const s = useSettings();
  return (
    <div className="welcome">
      <div className="card">
        <h1>{t('fl.title')}</h1>
        <p className="muted">{t('app.tagline')}</p>
        <Choice label={t('fl.language')} value={s.lang} options={['en', 'fa'] as const} labels={{ en: 'English', fa: 'فارسی' }} onChange={(lang) => s.update({ lang })} />
        <Choice label={t('fl.theme')} value={s.theme} options={['system', 'light', 'dark'] as const} onChange={(theme) => s.update({ theme })} />
        <Choice label={t('fl.motion')} value={s.motion} options={['full', 'reduced', 'off'] as const} onChange={(motion) => s.update({ motion })} />
        <Choice label={t('fl.data')} value={s.data} options={['normal', 'low'] as const} hint={t('fl.dataHint')} onChange={(data) => s.update({ data })} />
        <Choice label={t('fl.role')} value={s.role} options={['dm', 'player'] as const} onChange={(role) => s.update({ role })} />
        <button className="primary" onClick={() => s.update({ onboarded: true })}>{t('fl.start')}</button>
      </div>
    </div>
  );
}
