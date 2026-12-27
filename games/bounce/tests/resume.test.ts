import { describe, expect, it } from 'vitest';
import { createRng, packRun, unpackRun } from '@halo/game-utils';
import { advance, createGame } from '../src/logic/game';

const reload = <S extends object>(state: S, fresh: (mode: string, seed: string) => S): S => {
  const json = JSON.stringify(packRun({ mode: 'classic', seed: 'r', elapsedMs: 1, state }));
  return unpackRun(JSON.parse(json), fresh)!.state;
};

const fresh = () => createGame('classic', 'r', createRng('r'));

describe('resume', () => {
  it('plays on exactly as if the run had never stopped', () => {
    const straight = fresh();
    for (let i = 0; i < 600; i += 1)
      advance(straight, { targetX: (i % 90) + 5, dtMs: 16, viewH: 140 }, createRng('r'));
    let resumed = fresh();
    for (let i = 0; i < 600; i += 1) {
      if (i % 97 === 0) resumed = reload(resumed, fresh);
      advance(resumed, { targetX: (i % 90) + 5, dtMs: 16, viewH: 140 }, createRng('r'));
    }
    expect(resumed).toEqual(straight);
    expect(straight).not.toEqual(fresh());
  });
});
