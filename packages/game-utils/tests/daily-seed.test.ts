import { describe, it, expect } from 'vitest';
import { dailySeed, randomSeed } from '../src/daily-seed';

describe('dailySeed', () => {
  it('formats correctly with zero-padded months and days', () => {
    const d1 = new Date(2026, 0, 5); // Jan 5, 2026
    expect(dailySeed('math-tetris', d1)).toBe('math-tetris:2026-01-05');

    const d2 = new Date(2026, 11, 25); // Dec 25, 2026
    expect(dailySeed('sandbox', d2)).toBe('sandbox:2026-12-25');
  });

  it('randomSeed generates 8 hex chars', () => {
    const seed = randomSeed();
    expect(seed).toMatch(/^[0-9a-f]{8}$/);
  });
});
