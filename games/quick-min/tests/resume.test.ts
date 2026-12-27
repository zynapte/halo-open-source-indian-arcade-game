import { createRng } from '@halo/game-utils';
import { describe, expect, it } from 'vitest';
import { QuickMinState } from '../src/logic/game-state';
import { packQuickMin, resumeQuickMin, unpackQuickMin } from '../src/snapshot';

const rng = () => createRng('r');
const play = (state: QuickMinState, i: number) => {
  if (i % 7 === 0) state.pick(state.cards.find((c) => c.isLowest)!.id);
  state.tick(100);
};

const reload = (state: QuickMinState): QuickMinState => {
  const run = { mode: 'rush', seed: 'r', elapsedMs: 1 };
  const json = JSON.stringify(packQuickMin(run, state));
  return resumeQuickMin(unpackQuickMin(JSON.parse(json), rng)!, rng());
};

describe('resume', () => {
  it('deals the same cards and keeps the same score as a run that never stopped', () => {
    const straight = new QuickMinState('rush', rng());
    let resumed = new QuickMinState('rush', rng());
    for (let i = 0; i < 300; i += 1) {
      play(straight, i);
      if (i % 41 === 0) resumed = reload(resumed);
      play(resumed, i);
    }
    expect(resumed.round).toBeGreaterThan(5);
    expect(resumed.cards).toEqual(straight.cards);
    expect(resumed.score).toBe(straight.score);
  });

  it('drops broken data', () => {
    expect(unpackQuickMin({ mode: 'rush', seed: 'r', elapsedMs: 0, state: {} }, rng)).toBeNull();
  });
});
