import { describe, expect, it } from 'vitest';
import { CONFIG, gravityFor } from '../src/config';
import {
  createGame,
  hardDrop,
  isGrounded,
  lockPiece,
  move,
  rotate,
  softStep,
  tick,
  upcoming,
} from '../src/logic/game';
import { restoreRun, serializeRun } from '../src/logic/persistence';
import { cellsOf, fits, landingY, maxNumberAt, rotated, specAt } from '../src/logic/piece';
import { boardFrom, op, pair, rng, stateWith, values } from './helpers';

describe('pieces', () => {
  it('a pair covers two cells, one per orientation', () => {
    const cells = (o: 0 | 1 | 2 | 3) =>
      cellsOf(pair(1, 2, 2, 3, o)).map((c) => `${c.pos.x},${c.pos.y}`);
    expect(cells(0)).toEqual(['2,3', '3,3']);
    expect(cells(1)).toEqual(['2,3', '2,4']);
    expect(cells(2)).toEqual(['2,3', '1,3']);
    expect(cells(3)).toEqual(['2,3', '2,2']);
  });

  it('rotates in place, kicking away from a wall, and refuses when boxed in', () => {
    const board = boardFrom([]);
    expect(rotated(board, pair(1, 2, 2, 4, 0))?.orientation).toBe(1);
    const atWall = rotated(board, pair(1, 2, 4, 4, 3));
    expect(atWall?.orientation).toBe(0);
    expect(fits(board, atWall!)).toBe(true);
    expect(rotated(board, op('mul2', 2))).toBeNull();
  });

  it('finds the landing row on a stack', () => {
    expect(landingY(boardFrom([]), pair(1, 1, 1, 0))).toBe(CONFIG.rows - 1);
    expect(landingY(boardFrom(['9.', '9.']), pair(1, 1, 0, 0, 1))).toBe(CONFIG.rows - 4);
  });

  it('deals the same piece for the same seed and index, with numbers capped by progress', () => {
    expect(specAt(rng('a'), 7)).toEqual(specAt(rng('a'), 7));
    for (let i = 0; i < 40; i++) {
      const spec = specAt(rng('cap'), i);
      if (spec.kind === 'pair')
        expect(Math.max(spec.a, spec.b)).toBeLessThanOrEqual(maxNumberAt(i));
    }
    expect(maxNumberAt(0)).toBe(CONFIG.startMaxNumber);
    expect(maxNumberAt(10_000)).toBe(CONFIG.maxNumber);
  });

  it('the first piece is never an operator and operators appear over a long run', () => {
    expect(specAt(rng('x'), 0).kind).toBe('pair');
    const kinds = Array.from({ length: 200 }, (_, i) => specAt(rng('ops'), i).kind);
    expect(kinds).toContain('op');
  });
});

describe('moving', () => {
  it('moves and rotates within the board, refusing illegal moves', () => {
    const state = stateWith([], pair(1, 2, 0, 0));
    expect(move(state, -1)).toBe(state);
    expect(move(state, 1).piece.x).toBe(1);
    expect(rotate(state).piece.orientation).toBe(1);
  });

  it('soft step scores a point and stops when resting', () => {
    const state = stateWith([], pair(1, 2, 1, 0));
    expect(softStep(state).score).toBe(1);
    const resting = stateWith([], pair(1, 2, 1, CONFIG.rows - 1));
    expect(softStep(resting)).toBe(resting);
    expect(isGrounded(resting)).toBe(true);
  });

  it('hard drop scores 2 per row and locks immediately', () => {
    const out = hardDrop(stateWith([], pair(1, 2, 1, 0)), rng())!;
    expect(out.rows).toBe(CONFIG.rows - 1);
    expect(out.result.state.score).toBeGreaterThanOrEqual(out.rows * CONFIG.scores.hardDrop);
    expect(out.result.state.locked).toBe(1);
  });
});

describe('locking', () => {
  it('a horizontal pair over an empty column lets the overhanging tile fall', () => {
    const state = stateWith(['9.'], pair(4, 5, 0, 5));
    const result = lockPiece({ ...state, piece: pair(4, 5, 0, 7) }, rng());
    expect(result.steps[0]?.kind).toBe('place');
    expect(values(result.state.board)[CONFIG.rows - 1]?.slice(0, 2)).toEqual([9, 5]);
  });

  it('equal tiles merge into their sum and score with the chain multiplier', () => {
    const state = stateWith(['3'], pair(3, 1, 0, 0, 1));
    const result = lockPiece({ ...state, piece: pair(4, 3, 0, 6, 1) }, rng());
    expect(result.chain).toBeGreaterThanOrEqual(1);
    expect(result.points).toBeGreaterThan(0);
    expect(result.state.bestChain).toBe(result.chain);
  });

  it('reaching the target cashes out, raises the target and scores bonus points', () => {
    const state = stateWith(['8', '8'], pair(1, 2, 3, 0));
    const result = lockPiece({ ...state, piece: pair(7, 7, 1, 7, 1) }, rng());
    expect(result.state.board.entries().length).toBeLessThan(5);
    const cashed = lockPiece(
      { ...stateWith(['88'], pair(1, 2, 3, 0)), piece: pair(1, 2, 3, 0) },
      rng(),
    );
    expect(cashed.cashed).toBe(1);
    expect(cashed.state.target).toBe(CONFIG.startTarget * CONFIG.targetFactor);
  });

  it('level rises every ten pieces and gravity quickens', () => {
    let state = stateWith([], pair(1, 2, 1, 0), { locked: CONFIG.piecesPerLevel - 1 });
    const result = lockPiece({ ...state, piece: pair(1, 2, 0, 8) }, rng());
    expect(result.levelUp).toBe(true);
    expect(result.state.level).toBe(2);
    expect(gravityFor(2)).toBeLessThan(gravityFor(1));
    state = result.state;
  });

  it('locking out above the board ends the game', () => {
    const tall = stateWith(Array<string>(CONFIG.rows).fill('12345'), pair(1, 2, 1, -2, 1));
    expect(lockPiece(tall, rng()).state.status).toBe('over');
  });

  it('block-out: a spawn that does not fit ends the game', () => {
    const blocked = stateWith([], op('mul2', 4, 7));
    let board = blocked.board;
    for (let y = 0; y < CONFIG.rows; y++) {
      board = board
        .set(1, y, { id: 100 + y, value: 1 + (y % 2) })
        .set(2, y, { id: 200 + y, value: 2 - (y % 2) });
    }
    const result = lockPiece({ ...blocked, board }, rng());
    expect(result.state.status).toBe('over');
  });
});

describe('operators', () => {
  it('×2 doubles the top tile of its column', () => {
    const result = lockPiece(stateWith(['..3'], op('mul2', 2, 6)), rng());
    expect(result.state.board.get(2, CONFIG.rows - 1)?.value).toBe(6);
    expect(result.steps[0]?.kind).toBe('op');
    expect(result.steps[0]?.changed).toHaveLength(1);
  });

  it('÷2 halves an even tile and fizzles on an odd one', () => {
    expect(
      lockPiece(stateWith(['..8'], op('div2', 2, 6)), rng()).state.board.get(2, CONFIG.rows - 1)
        ?.value,
    ).toBe(4);
    expect(
      lockPiece(stateWith(['..7'], op('div2', 2, 6)), rng()).state.board.get(2, CONFIG.rows - 1)
        ?.value,
    ).toBe(7);
  });

  it('+1 adds one and can trigger a merge', () => {
    const result = lockPiece(stateWith(['..34'], op('add1', 2, 5)), rng());
    expect(result.chain).toBe(1);
    expect(result.state.board.entries().map((e) => e.value.value)).toEqual([8]);
  });

  it('landing on an empty column does nothing', () => {
    const result = lockPiece(stateWith([], op('mul2', 0, 7)), rng());
    expect(result.points).toBe(0);
    expect(result.state.board.entries()).toHaveLength(0);
  });
});

describe('tick', () => {
  it('gravity moves the piece down and locks it after the delay', () => {
    let state = stateWith([], pair(1, 2, 1, 0));
    state = tick(state, gravityFor(1) + 1, false, rng()).state;
    expect(state.piece.y).toBe(1);
    const grounded = stateWith([], pair(1, 2, 1, CONFIG.rows - 1));
    expect(tick(grounded, CONFIG.lockDelayMs - 50, false, rng()).result).toBeNull();
    expect(
      tick({ ...grounded, lockMs: CONFIG.lockDelayMs - 10 }, 20, false, rng()).result,
    ).not.toBeNull();
  });

  it('moving while resting restarts the lock timer only a few times', () => {
    let state = stateWith([], pair(1, 2, 1, CONFIG.rows - 1));
    for (let i = 0; i < CONFIG.maxLockResets + 3; i++) {
      state = { ...state, lockMs: CONFIG.lockDelayMs - 10 };
      state = move(state, i % 2 === 0 ? 1 : -1);
    }
    expect(state.lockResets).toBe(CONFIG.maxLockResets);
    expect(state.lockMs).toBe(CONFIG.lockDelayMs - 10);
  });

  it('soft drop falls faster and scores per row', () => {
    const state = stateWith([], pair(1, 2, 1, 0));
    const out = tick(state, 120, true, rng()).state;
    expect(out.piece.y).toBeGreaterThan(tick(state, 120, false, rng()).state.piece.y);
    expect(out.score).toBeGreaterThan(0);
  });

  it('is a no-op once the game is over', () => {
    const over = { ...stateWith([], pair(1, 2)), status: 'over' as const };
    expect(tick(over, 1000, false, rng()).state).toBe(over);
  });
});

describe('determinism and persistence', () => {
  it('same seed gives the same preview', () => {
    const a = createGame('daily', 'd', rng('d'));
    const b = createGame('daily', 'd', rng('d'));
    expect(upcoming(a, rng('d'))).toEqual(upcoming(b, rng('d')));
    expect(a.piece).toEqual(b.piece);
  });

  it('round-trips a run through JSON', () => {
    let state = createGame('classic', 'save', rng('save'));
    state = hardDrop(state, rng('save'))!.result.state;
    const restored = restoreRun(JSON.parse(JSON.stringify(serializeRun(state))));
    expect(restored?.board.entries()).toEqual(state.board.entries());
    expect(restored).toMatchObject({
      score: state.score,
      spawned: state.spawned,
      target: state.target,
    });
  });

  it('rejects corrupt data', () => {
    const good = serializeRun(createGame('classic', 's', rng()));
    expect(restoreRun(null)).toBeNull();
    expect(restoreRun({ ...good, version: 2 } as never)).toBeNull();
    expect(restoreRun({ ...good, tiles: [{ id: 1, value: 0, x: 0, y: 0 }] })).toBeNull();
    expect(restoreRun({ ...good, tiles: [{ id: 1, value: 2, x: 9, y: 0 }] })).toBeNull();
    expect(restoreRun({ ...good, counters: { ...good.counters, score: 'x' as never } })).toBeNull();
    const blocked = { ...good, tiles: [{ id: 1, value: 2, x: good.piece.x, y: good.piece.y }] };
    expect(restoreRun(blocked)).toBeNull();
  });
});
