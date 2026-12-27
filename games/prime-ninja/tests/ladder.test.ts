import { packRun, unpackRun } from '@halo/game-utils';
import { expect, it } from 'vitest';
import { atLevel, createGame } from '../src/logic/game';

it('a run started high keeps its start level through a save', () => {
  const state = atLevel(createGame('classic', 's'), 105);
  const saved = JSON.parse(
    JSON.stringify(packRun({ mode: 'classic', seed: 's', elapsedMs: 1, state })),
  );
  expect(unpackRun(saved, (mode) => createGame(mode, 's'))?.state.startLevel).toBe(105);
});
