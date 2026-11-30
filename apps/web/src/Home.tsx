import { useLiveQuery } from 'dexie-react-hooks';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { db, exportCampaign, importCampaign } from './db';

export function Home() {
  const { t } = useTranslation();
  const list = useLiveQuery(() => db.campaigns.orderBy('updatedAt').reverse().toArray(), []);
  const [name, setName] = useState('');
  const [err, setErr] = useState('');
  const file = useRef<HTMLInputElement>(null);

  const create = async () => {
    const n = name.trim();
    if (!n) return;
    await db.campaigns.add({ id: crypto.randomUUID(), name: n, updatedAt: Date.now(), data: {} });
    setName('');
  };
  const download = async (id: string) => {
    const c = await db.campaigns.get(id);
    if (!c) return;
    const url = URL.createObjectURL(await exportCampaign(c));
    const a = Object.assign(document.createElement('a'), { href: url, download: `${c.name}.tavern` });
    a.click();
    URL.revokeObjectURL(url);
  };
  const onImport = async (f?: File) => {
    if (!f) return;
    try { setErr(''); await importCampaign(f); } catch (e) { setErr(t('home.importFail', { msg: (e as Error).message })); }
    if (file.current) file.current.value = '';
  };

  return (
    <section>
      <h2>{t('home.campaigns')}</h2>
      <form className="row" onSubmit={(e) => { e.preventDefault(); void create(); }}>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t('home.namePh')} dir="auto" />
        <button className="primary" type="submit">{t('home.new')}</button>
      </form>
      <input ref={file} type="file" accept=".tavern" hidden onChange={(e) => void onImport(e.target.files?.[0])} />
      <button className="ghost" onClick={() => file.current?.click()}>{t('home.import')}</button>
      {err && <p role="alert" className="error">{err}</p>}
      {list?.length === 0 && <p className="muted">{t('home.empty')}</p>}
      <ul className="list">
        {list?.map((c) => (
          <li key={c.id}>
            <strong dir="auto">{c.name}</strong>
            <span className="grow" />
            <button className="ghost" onClick={() => void download(c.id)}>{t('home.export')}</button>
            <button className="ghost danger" onClick={() => void db.campaigns.delete(c.id)}>{t('home.delete')}</button>
          </li>
        ))}
      </ul>
    </section>
  );
}
