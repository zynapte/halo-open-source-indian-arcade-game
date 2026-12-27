import { describe, it, expect } from 'vitest';
import { createRng } from '@halo/game-utils';
import { createGame, applyMove, undoMove } from '../src/logic/game';

describe('2048 game state', () => {
  const makeRng = () => createRng('test-2048-rng');

  it('initializes fresh board with 2 tiles', () => {
    const game = createGame('classic', makeRng());
    expect(game.tiles.length).toBe(2);
    expect(game.score).toBe(0);
    expect(game.status).toBe('playing');
  });

  it('applies move, adds score, and spawns new tile', () => {
    const rng = makeRng();
    const game = createGame('classic', rng);
    game.tiles = [
      { id: 1, value: 2, row: 0, col: 0 },
      { id: 2, value: 2, row: 0, col: 1 },
    ];
    game.nextId = 3;

    const outcome = applyMove(game, 'left', rng);
    expect(outcome.moved).toBe(true);
    expect(outcome.gained).toBe(4);
    expect(outcome.state.score).toBe(4);
    // 1 merged + 1 spawned = 2
    expect(outcome.state.tiles.length).toBe(2);
  });

  it('supports undo', () => {
    const rng = makeRng();
    const game = createGame('classic', rng);
    game.tiles = [
      { id: 1, value: 2, row: 0, col: 0 },
      { id: 2, value: 2, row: 0, col: 1 },
    ];
    game.undosLeft = 3;

    const outcome = applyMove(game, 'left', rng);
    expect(outcome.state.score).toBe(4);

    const undone = undoMove(outcome.state);
    expect(undone).toBeDefined();
    expect(undone?.score).toBe(0);
    expect(undone?.tiles.length).toBe(2);
  });
});
