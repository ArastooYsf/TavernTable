import Dexie, { type Table } from 'dexie';

export interface Campaign { id: string; name: string; updatedAt: number; data: unknown }
export interface AssetRow { hash: string; mime: string; blob: Blob }

class TavernDB extends Dexie {
  campaigns!: Table<Campaign, string>;
  assets!: Table<AssetRow, string>;
  constructor() {
    super('tavern-table');
    this.version(1).stores({ campaigns: 'id, updatedAt', assets: 'hash' });
  }
}
export const db = new TavernDB();

export async function exportCampaign(c: Campaign): Promise<Blob> {
  const { createPack } = await import('@tt/shared');
  const bytes = await createPack({ name: c.name, campaign: c.data, assets: [] }); // assets arrive with the map milestone
  return new Blob([bytes as BlobPart], { type: 'application/zip' });
}

export async function importCampaign(file: File): Promise<void> {
  const { readPack } = await import('@tt/shared');
  const pack = await readPack(new Uint8Array(await file.arrayBuffer()));
  await db.transaction('rw', db.campaigns, db.assets, async () => {
    for (const m of pack.manifest.assets) {
      await db.assets.put({ hash: m.hash, mime: m.mime, blob: new Blob([pack.assets.get(m.hash)! as BlobPart], { type: m.mime }) });
    }
    await db.campaigns.add({ id: crypto.randomUUID(), name: pack.manifest.name, updatedAt: Date.now(), data: pack.campaign });
  });
}
