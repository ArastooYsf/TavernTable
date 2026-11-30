import { describe, expect, it } from 'vitest';
import { createPack, readPack, sha256Hex } from './pack';

describe('session pack', () => {
  it('round-trips and de-duplicates assets', async () => {
    const img = new Uint8Array([1, 2, 3, 4]);
    const bytes = await createPack({ name: 'Test', campaign: { hp: 7 }, assets: [{ mime: 'image/webp', bytes: img }, { mime: 'image/webp', bytes: img }] });
    const out = await readPack(bytes);
    expect(out.manifest.name).toBe('Test');
    expect(out.manifest.assets).toHaveLength(1);
    expect(out.campaign).toEqual({ hp: 7 });
    expect(out.assets.get(await sha256Hex(img))).toEqual(img);
  });
  it('rejects garbage', async () => {
    await expect(readPack(new Uint8Array([1, 2, 3]))).rejects.toThrow();
  });
});
