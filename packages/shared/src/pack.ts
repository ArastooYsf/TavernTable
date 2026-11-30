import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';

/** `.tavern` Session Pack: a zip with manifest.json, campaign.json and content-addressed assets/<sha256>. */
export const PACK_VERSION = 1;
export const MAX_ASSET_BYTES = 64 * 1024 * 1024;

export interface PackAssetMeta { hash: string; mime: string; size: number }
export interface PackManifest { version: number; name: string; createdAt: string; assets: PackAssetMeta[] }
export interface PackInput { name: string; campaign: unknown; assets: { mime: string; bytes: Uint8Array }[] }
export interface PackContent { manifest: PackManifest; campaign: unknown; assets: Map<string, Uint8Array> }

export async function sha256Hex(data: Uint8Array): Promise<string> {
  const d = await crypto.subtle.digest('SHA-256', data as unknown as BufferSource);
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function createPack(input: PackInput): Promise<Uint8Array> {
  const files: Record<string, Uint8Array> = {};
  const metas: PackAssetMeta[] = [];
  for (const a of input.assets) {
    const hash = await sha256Hex(a.bytes);
    if (files['assets/' + hash]) continue; // identical content is stored once
    files['assets/' + hash] = a.bytes;
    metas.push({ hash, mime: a.mime, size: a.bytes.length });
  }
  const manifest: PackManifest = { version: PACK_VERSION, name: input.name, createdAt: new Date().toISOString(), assets: metas };
  files['manifest.json'] = strToU8(JSON.stringify(manifest));
  files['campaign.json'] = strToU8(JSON.stringify(input.campaign));
  return zipSync(files, { level: 6 });
}

export async function readPack(bytes: Uint8Array): Promise<PackContent> {
  const files = unzipSync(bytes, { filter: (f) => f.originalSize <= MAX_ASSET_BYTES });
  if (!files['manifest.json'] || !files['campaign.json']) throw new Error('Not a valid .tavern file');
  const manifest = JSON.parse(strFromU8(files['manifest.json'])) as PackManifest;
  if (manifest.version > PACK_VERSION) throw new Error('This pack was made by a newer version');
  const assets = new Map<string, Uint8Array>();
  for (const m of manifest.assets) {
    const data = files['assets/' + m.hash];
    if (!data) throw new Error('Missing asset ' + m.hash);
    if ((await sha256Hex(data)) !== m.hash) throw new Error('Corrupted asset ' + m.hash);
    assets.set(m.hash, data);
  }
  return { manifest, campaign: JSON.parse(strFromU8(files['campaign.json'])), assets };
}
