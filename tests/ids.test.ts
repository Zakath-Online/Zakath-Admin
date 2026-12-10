import { describe, expect, it } from 'vitest';
import { assertId, isUid, isWaitlistId } from '@/server/ids';

describe('ids allowed in Firestore paths', () => {
  it('accepts our ids', () => {
    expect(assertId('5ca38474-514c-4d97-b2d4-7813b1a9f7c7')).toBe(true);
    expect(isUid('b61UATatEkGxnxR1GiNDvXBEqNON')).toBe(true);
    expect(isWaitlistId('a'.repeat(64))).toBe(true);
  });

  it.each(['../keys/x', 'a/b', '', 'x'.repeat(129)])('rejects %j', (value) => {
    expect(assertId(value)).toBe(false);
    expect(isUid(value)).toBe(false);
    expect(isWaitlistId(value)).toBe(false);
  });
});
