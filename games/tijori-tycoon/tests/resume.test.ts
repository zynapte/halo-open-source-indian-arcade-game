import { describe, expect, it } from 'vitest';
import { createRng, packRun, unpackRun } from '@halo/game-utils';
import { advance, createGame, decide } from '../src/logic/game';

const reload = <S extends object>(state: S, fresh: (mode: string, seed: string) => S): S => {
  const json = JSON.stringify(packRun({ mode: 'classic', seed: 'r', elapsedMs: 1, state }));
  return unpackRun(JSON.parse(json), fresh)!.state;
};

const fresh = () => createGame('classic', createRng('r'));

const tick = (state: ReturnType<typeof fresh>, i: number) => {
  if (i % 50 === 0) decide(state, i % 100 === 0, createRng('r'));
  return advance(state, 40, createRng('r'));
};

describe('resume', () => {
  it('plays on exactly as if the run had never stopped', () => {
    const straight = fresh();
    for (let i = 0; i < 600; i += 1) tick(straight, i);
    let resumed = fresh();
    for (let i = 0; i < 600; i += 1) {
      if (i % 97 === 0) resumed = reload(resumed, fresh);
      tick(resumed, i);
    }
    expect(resumed).toEqual(straight);
    expect(straight).not.toEqual(fresh());
  });
});
