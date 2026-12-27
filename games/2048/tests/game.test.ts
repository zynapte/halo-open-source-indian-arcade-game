import { describe, expect, it } from 'vitest';
import { createRng } from '@halo/game-utils';
import {
  applyMove,
  continuePlaying,
  createGame,
  finish,
  highestTile,
  undoMove,
} from '../src/logic/game';
import type { Direction, GameState } from '../src/logic/types';
import { restoreRun, serializeRun } from '../src/persistence';

const DIRECTIONS: Direction[] = ['left', 'up', 'right', 'down'];

/** Play a fixed cycle of moves and return the final state. */
function play(seed: string, moves: number, mode = 'classic'): GameState {
  const rng = createRng(seed);
  let state = createGame(mode, rng);
  for (let i = 0; i < moves && state.status === 'playing'; i++) {
    state = applyMove(state, DIRECTIONS[i % 4] as Direction, rng).state;
  }
  return state;
}

describe('createGame', () => {
  it('starts with two tiles of value 2 or 4 on distinct cells', () => {
    const state = createGame('classic', createRng('start'));
    expect(state.tiles).toHaveLength(2);
    const cells = new Set(state.tiles.map((t) => `${t.row},${t.col}`));
    expect(cells.size).toBe(2);
    state.tiles.forEach((t) => expect([2, 4]).toContain(t.value));
  });

  it('gives each mode its own undo charges, none for daily', () => {
    expect(createGame('classic', createRng('a')).undosLeft).toBe(3);
    expect(createGame('timed', createRng('a')).undosLeft).toBe(1);
    expect(createGame('daily', createRng('a')).undosLeft).toBe(0);
  });
});

describe('determinism', () => {
  it('the same seed and moves always produce the same board', () => {
    expect(play('daily:2026-01-01', 30)).toEqual(play('daily:2026-01-01', 30));
  });

  it('different seeds diverge', () => {
    expect(play('seed-a', 20).tiles).not.toEqual(play('seed-b', 20).tiles);
  });

  it('undo then replaying the move cannot reroll the next spawn', () => {
    const rng = createRng('reroll');
    const start = createGame('classic', rng);
    const direction = (['left', 'up', 'right', 'down'] as const).find(
      (d) => applyMove(start, d, createRng('reroll')).moved,
    ) as Direction;
    const first = applyMove(start, direction, rng);
    const undone = undoMove(first.state) as GameState;
    const again = applyMove(undone, direction, rng);
    expect(again.state.tiles).toEqual(first.state.tiles);
  });
});

describe('applyMove', () => {
  it('ignores a move that changes nothing and keeps the same state object', () => {
    const rng = createRng('noop');
    const state: GameState = {
      ...createGame('classic', rng),
      tiles: [{ id: 1, value: 2, row: 0, col: 0 }],
    };
    const outcome = applyMove(state, 'left', rng);
    expect(outcome.moved).toBe(false);
    expect(outcome.state).toBe(state);
  });

  it('adds merged values to the score and spawns exactly one tile per move', () => {
    const rng = createRng('score');
    const state: GameState = {
      ...createGame('classic', rng),
      tiles: [
        { id: 1, value: 2, row: 0, col: 0 },
        { id: 2, value: 2, row: 0, col: 1 },
      ],
      nextId: 3,
    };
    const outcome = applyMove(state, 'left', rng);
    expect(outcome.state.score).toBe(4);
    expect(outcome.state.tiles).toHaveLength(2);
    expect(outcome.spawned?.id).toBe(3);
    expect(outcome.state.moves).toBe(1);
  });
});

describe('win flow', () => {
  const nearWin = (rng = createRng('win')): GameState => ({
    ...createGame('classic', rng),
    tiles: [
      { id: 1, value: 1024, row: 0, col: 0 },
      { id: 2, value: 1024, row: 0, col: 1 },
    ],
    nextId: 3,
  });

  it('stops at 2048 until the player continues', () => {
    const rng = createRng('win');
    const won = applyMove(nearWin(rng), 'left', rng).state;
    expect(won.status).toBe('won');
    expect(highestTile(won.tiles)).toBe(2048);
    expect(applyMove(won, 'right', rng).moved).toBe(false);
    expect(continuePlaying(won).status).toBe('playing');
  });

  it('keepPlaying does not trigger the win screen again', () => {
    const rng = createRng('win');
    const resumed = continuePlaying(applyMove(nearWin(rng), 'left', rng).state);
    const next = applyMove(resumed, 'down', rng);
    expect(next.state.status).toBe('playing');
  });

  it('finish banks the run', () => {
    expect(finish(nearWin()).status).toBe('over');
  });
});

describe('undoMove', () => {
  it('restores the previous board and spends one charge', () => {
    const rng = createRng('undo');
    const start = createGame('classic', rng);
    const direction = DIRECTIONS.find(
      (d) => applyMove(start, d, createRng('undo')).moved,
    ) as Direction;
    const moved = applyMove(start, direction, rng).state;
    const undone = undoMove(moved) as GameState;
    expect(undone.tiles).toEqual(start.tiles);
    expect(undone.score).toBe(0);
    expect(undone.undosLeft).toBe(2);
    expect(undone.previous).toBeNull();
  });

  it('is refused without a previous move, without charges, or in daily mode', () => {
    const rng = createRng('undo2');
    expect(undoMove(createGame('classic', rng))).toBeNull();
    const daily = createGame('daily', rng);
    const direction = DIRECTIONS.find(
      (d) => applyMove(daily, d, createRng('undo2')).moved,
    ) as Direction;
    expect(undoMove(applyMove(daily, direction, rng).state)).toBeNull();
  });
});

describe('persistence', () => {
  it('round-trips a run through JSON', () => {
    const state = play('persist', 12);
    const json = JSON.parse(JSON.stringify(serializeRun(state, 1234, 5678)));
    const restored = restoreRun(json);
    expect(restored?.state.tiles).toEqual(state.tiles);
    expect(restored?.state.score).toBe(state.score);
    expect(restored?.elapsedMs).toBe(1234);
    expect(restored?.timeLeftMs).toBe(5678);
  });

  it('rejects corrupt or foreign data', () => {
    expect(restoreRun(null)).toBeNull();
    expect(restoreRun({ version: 2 } as never)).toBeNull();
    expect(restoreRun({ version: 1, state: { tiles: [{ id: 'x' }] } } as never)).toBeNull();
  });
});
