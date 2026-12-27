import { describe, expect, it } from 'vitest';
import { createRng, unpackRun } from '@halo/game-utils';
import { advance, createGame } from '../src/logic/game';
import { packNinjaRun } from '../src/snapshot';
import type { GameState } from '../src/logic/types';

const VIEW = { w: 390, bottom: 800 };
const fresh = () => createGame('blitz', 'r');
const step = (state: GameState) => advance(state, 16, VIEW, createRng('r'));
const flying = (state: GameState) =>
  state.targets.map((t) => [t.value, t.kind, Math.round(t.x), Math.round(t.y)]);

const reload = (state: GameState): GameState => {
  const json = JSON.stringify(packNinjaRun({ mode: 'blitz', seed: 'r', elapsedMs: 1, state }));
  return unpackRun(JSON.parse(json), fresh)!.state;
};

describe('resume', () => {
  it('throws the same waves as a run that never stopped', () => {
    const straight = fresh();
    let resumed = fresh();
    for (let i = 0; i < 600; i += 1) {
      step(straight);
      if (i % 97 === 0) resumed = reload(resumed);
      step(resumed);
    }
    expect(resumed.wave).toBeGreaterThan(1);
    expect(resumed.wave).toBe(straight.wave);
    expect(flying(resumed)).toEqual(flying(straight));
  });
});
