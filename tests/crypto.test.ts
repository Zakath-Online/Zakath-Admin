import { describe, expect, it } from 'vitest';
import { decryptJson, encryptJson, importSecretKey } from '@/server/crypto';

const secret = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))));

describe('cookie sealing', () => {
  it('round-trips a value', async () => {
    const key = await importSecretKey(secret);
    const sealed = await encryptJson(key, { state: 's' }, 'ctx');
    expect(sealed.startsWith('v1.')).toBe(true);
    expect(await decryptJson(key, sealed, 'ctx')).toEqual({ state: 's' });
  });

  it('rejects a value sealed for another context', async () => {
    const key = await importSecretKey(secret);
    const sealed = await encryptJson(key, 1, 'a');
    await expect(decryptJson(key, sealed, 'b')).rejects.toThrow();
  });

  it('rejects a secret of the wrong length', async () => {
    await expect(importSecretKey(btoa('short'))).rejects.toThrow(/32 bytes/);
  });
});
