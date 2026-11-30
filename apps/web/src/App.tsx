import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FirstLaunch } from './FirstLaunch';
import { Home } from './Home';
import { SettingsPanel } from './SettingsPanel';
import { useApplyPrefs } from './prefs';
import { useSettings } from './settings';

const TABS = [
  ['home', '⌂'], ['map', '▦'], ['sheet', '☰'], ['inventory', '⚒'], ['dice', '⚄'], ['audio', '♪'],
] as const;
type Tab = (typeof TABS)[number][0];

export function App() {
  useApplyPrefs();
  const { t } = useTranslation();
  const onboarded = useSettings((s) => s.onboarded);
  const [tab, setTab] = useState<Tab>('home');
  const [showSettings, setShowSettings] = useState(false);

  if (!onboarded) return <FirstLaunch />;
  return (
    <div className="shell">
      <header className="bar">
        <h1>{t('app.name')}</h1>
        <button className="ghost" aria-label={t('settings.title')} onClick={() => setShowSettings(true)}>⚙</button>
      </header>
      <main className="view">
        {tab === 'home' ? <Home /> : <p className="soon">{t('soon')}</p>}
      </main>
      <nav className="tabs" aria-label="Primary">
        {TABS.map(([id, glyph]) => (
          <button key={id} aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>
            <span aria-hidden>{glyph}</span>{t(`nav.${id}`)}
          </button>
        ))}
      </nav>
      {showSettings && <SettingsPanel onClose={() => setShowSettings(false)} />}
    </div>
  );
}
