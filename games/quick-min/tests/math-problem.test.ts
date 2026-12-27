import { describe, expect, it } from 'vitest';
import { createRng } from '@halo/game-utils';
import { generateRoundCards, tierForRound } from '../src/logic/math-problem';

describe('Quick Min math problem generator', () => {
  it('correctly maps round numbers to difficulty tiers', () => {
    expect(tierForRound(1)).toBe(1);
    expect(tierForRound(3)).toBe(1);
    expect(tierForRound(4)).toBe(2);
    expect(tierForRound(8)).toBe(2);
    expect(tierForRound(9)).toBe(3);
    expect(tierForRound(14)).toBe(3);
    expect(tierForRound(15)).toBe(4);
    expect(tierForRound(30)).toBe(4);
  });

  it('generates cards with strictly unique values and exactly one lowest card', () => {
    const rng = createRng('test-seed-123');

    for (let round = 1; round <= 25; round++) {
      const cards = generateRoundCards(rng, round);
      expect(cards.length).toBeGreaterThanOrEqual(4);

      const values = cards.map((c) => c.value);
      const uniqueValues = new Set(values);
      expect(uniqueValues.size).toBe(values.length);

      const minVal = Math.min(...values);
      const lowestCards = cards.filter((c) => c.isLowest);
      expect(lowestCards.length).toBe(1);
      expect(lowestCards[0]!.value).toBe(minVal);
    }
  });

  it('produces deterministic output with identical seed', () => {
    const rng1 = createRng('seed-alpha');
    const rng2 = createRng('seed-alpha');

    const cards1 = generateRoundCards(rng1, 5);
    const cards2 = generateRoundCards(rng2, 5);

    expect(cards1).toEqual(cards2);
  });
});
