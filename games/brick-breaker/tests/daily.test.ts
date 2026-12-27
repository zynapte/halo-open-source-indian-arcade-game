import { createRng } from '@halo/game-utils';
import { describe, expect, it } from 'vitest';
import { createGame } from '../src/logic/game';

const board = (seed: string) => createGame('daily', seed, createRng(seed)).bricks;

describe('daily', () => {
  it('gives the same wall for the same day and not the same one every day', () => {
    expect(board('mon')).toEqual(board('mon'));
    const walls = new Set(['mon', 'tue', 'wed', 'thu', 'fri'].map((s) => JSON.stringify(board(s))));
    expect(walls.size).toBeGreaterThan(1);
  });
});
