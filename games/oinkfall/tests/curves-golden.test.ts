import { describe, expect, it } from 'vitest';
import { fallSpeed, goalFor, hammerChance, spawnGap } from '../src/logic/game';
import golden from './curves-golden.json';

/** Characterization test: the difficulty curves for levels 1 to 60, recorded before they moved to `curveAt`. */
describe('difficulty curves (golden)', () => {
  it('match the recorded values', () => {
    const now: Record<string, number[]> = { goal: [], fall: [], spawn: [], hammer: [] };
    for (let level = 1; level <= 60; level += 1) {
      now['goal']?.push(goalFor(level));
      now['fall']?.push(fallSpeed(level));
      now['spawn']?.push(spawnGap(level));
      now['hammer']?.push(hammerChance(level));
    }
    expect(now).toEqual(golden);
  });
});
