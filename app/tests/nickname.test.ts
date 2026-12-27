import { describe, expect, it, vi } from 'vitest';
import { generateNickname, nicknameFor } from '../src/boot/nickname';

describe('public nickname', () => {
  it('stays within 20 characters for any word pair', () => {
    const rng = vi.spyOn(Math, 'random').mockReturnValue(0.999999);
    const last = generateNickname();
    rng.mockReturnValue(0);
    expect(Math.max(last.length, generateNickname().length)).toBeLessThanOrEqual(20);
    rng.mockRestore();
  });

  it('is fixed per account and passes the board rules', () => {
    expect(nicknameFor('uid-1')).toBe(nicknameFor('uid-1'));
    for (const uid of ['a', 'uid-1', 'Xy9'.repeat(20)]) {
      expect(nicknameFor(uid)).toMatch(/^[A-Za-z]+[0-9]{2}$/);
      expect(nicknameFor(uid).length).toBeLessThanOrEqual(20);
    }
  });
});
