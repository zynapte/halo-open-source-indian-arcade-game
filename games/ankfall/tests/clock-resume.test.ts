import { createRng } from '@halo/game-utils';
import { describe, expect, it } from 'vitest';
import { createGame, tick } from '../src/logic/game';
import { restoreRun, serializeRun } from '../src/logic/persistence';

const FRAME_MS = 1000 / 60;

describe('resume after real frame steps', () => {
  it('keeps a run whose clocks are not whole numbers', () => {
    const rng = createRng('s');
    let state = createGame('classic', 's', rng);
    for (let i = 0; i < 100; i += 1) state = tick(state, FRAME_MS, false, rng).state;
    expect(Number.isInteger(state.elapsedMs)).toBe(false);
    expect(restoreRun(JSON.parse(JSON.stringify(serializeRun(state))))).toEqual(state);
  });
});
