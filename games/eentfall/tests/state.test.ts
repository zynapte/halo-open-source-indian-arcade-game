import { describe, expect, it } from 'vitest';
import { createRng } from '@halo/game-utils';
import { CONFIG, getGravityMs, levelForLines } from '../src/config';
import { PieceBag } from '../src/logic/bag';
import { createEmptyGrid } from '../src/logic/board';
import { GameState } from '../src/logic/state';
import { gridFrom, newState, piece, setup } from './helpers';

describe('PieceBag', () => {
  it('deals every piece once per seven', () => {
    const bag = new PieceBag(createRng('bag'));
    for (let round = 0; round < 5; round++) {
      const seven = Array.from({ length: 7 }, () => bag.next());
      expect(new Set(seven).size).toBe(7);
    }
  });

  it('peek matches what next() returns and consumes nothing', () => {
    const bag = new PieceBag(createRng('peek'));
    const preview = bag.peek(10);
    expect(bag.peek(10)).toEqual(preview);
    expect(Array.from({ length: 10 }, () => bag.next())).toEqual(preview);
  });

  it('is deterministic per seed and survives save/restore', () => {
    const a = new PieceBag(createRng('seed'));
    const b = new PieceBag(createRng('seed'));
    expect(a.peek(14)).toEqual(b.peek(14));
    const saved = a.serialize();
    const c = new PieceBag(createRng('other'));
    c.restore(saved);
    expect(c.peek(5)).toEqual(a.peek(5));
  });
});

describe('levels and gravity', () => {
  it('levels up every ten lines and caps at 15', () => {
    expect(levelForLines(0)).toBe(1);
    expect(levelForLines(9)).toBe(1);
    expect(levelForLines(10)).toBe(2);
    expect(levelForLines(999)).toBe(100);
  });

  it('gets faster with level', () => {
    expect(getGravityMs(15)).toBeLessThan(getGravityMs(1));
  });
});

describe('movement', () => {
  it('moves and refuses to leave the board', () => {
    const state = setup(newState(), createEmptyGrid(), piece('O', 0, 10));
    expect(state.move(-1)).toBe(false);
    expect(state.move(1)).toBe(true);
    expect(state.piece.x).toBe(1);
  });

  it('soft drop scores 1 per cell and stops on the stack', () => {
    const state = setup(newState(), gridFrom(['XXXXXXXXXX']), piece('O', 4, 19));
    expect(state.softDropStep()).toBe(false);
    const open = setup(newState(), createEmptyGrid(), piece('O', 4, 10));
    open.softDropStep();
    expect(open.score).toBe(1);
  });

  it('hard drop scores 2 per cell and locks immediately', () => {
    const state = setup(newState(), createEmptyGrid(), piece('O', 4, 10));
    const { rows, result } = state.hardDrop();
    expect(rows).toBe(10);
    expect(state.score).toBe(20);
    expect(result?.linesCleared).toBe(0);
    expect(state.grid[21]?.[4]).toBe('O');
  });
});

describe('hold', () => {
  it('swaps once per piece and resets after locking', () => {
    const state = newState();
    const first = state.piece.type;
    expect(state.swapHold()).toBe(true);
    expect(state.hold).toBe(first);
    expect(state.swapHold()).toBe(false);
    state.hardDrop();
    expect(state.canHold).toBe(true);
  });

  it('returns the held piece on the next swap', () => {
    const state = newState();
    const first = state.piece.type;
    state.swapHold();
    state.hardDrop();
    state.swapHold();
    expect(state.piece.type).toBe(first);
  });
});

describe('lock delay', () => {
  const grounded = (): GameState => setup(newState(), createEmptyGrid(), piece('O', 4, 20));

  it('locks after the delay when resting', () => {
    const state = grounded();
    expect(state.update(CONFIG.lockDelayMs - 50, false)).toBeNull();
    expect(state.update(100, false)).not.toBeNull();
  });

  it('a move restarts the timer, but only 15 times', () => {
    const state = grounded();
    for (let i = 0; i < CONFIG.maxLockResets; i++) {
      state.update(CONFIG.lockDelayMs - 10, false);
      expect(state.move(i % 2 === 0 ? 1 : -1)).toBe(true);
    }
    state.update(CONFIG.lockDelayMs - 10, false);
    state.move(1);
    expect(state.update(20, false)).not.toBeNull();
  });

  it('falling to a new lowest row refills the resets', () => {
    const state = setup(newState(), createEmptyGrid(), piece('O', 4, 10));
    expect(state.grounded).toBe(false);
    state.update(getGravityMs(1) + 1, false);
    expect(state.piece.y).toBe(11);
  });
});

describe('clearing and scoring in play', () => {
  const nearQuad = () => {
    const rows = [...Array<string>(4).fill('XXXXXXXXX.'), 'X........X'];
    return setup(newState(), gridFrom(rows), piece('I', 7, 14, 1));
  };

  it('a vertical I into the well is a QUAD worth 800 + 2x drop', () => {
    const state = nearQuad();
    const { result } = state.hardDrop();
    expect(result?.linesCleared).toBe(4);
    expect(result?.label).toBe('QUAD');
    expect(state.lines).toBe(4);
    expect(state.backToBack).toBe(true);
  });

  it('the second consecutive four-line clear gets back-to-back and a combo', () => {
    const state = nearQuad();
    state.hardDrop();
    setup(
      state,
      gridFrom([...Array<string>(4).fill('XXXXXXXXX.'), 'X........X']),
      piece('I', 7, 14, 1),
    );
    const before = state.score;
    const { result } = state.hardDrop();
    expect(result?.label).toBe('B2B QUAD');
    expect(result?.points).toBe(Math.floor(800 * 1.5) + 50);
    expect(result?.perfect).toBe(false);
    expect(state.score - before).toBeGreaterThan(1200);
  });

  it('a non-clearing lock resets the combo but keeps back-to-back', () => {
    const state = nearQuad();
    state.hardDrop();
    setup(state, createEmptyGrid(), piece('O', 4, 10));
    state.hardDrop();
    expect(state.combo).toBe(0);
    expect(state.backToBack).toBe(true);
  });

  it('detects a perfect clear', () => {
    const state = setup(newState(), gridFrom(['XXXXXX....']), piece('I', 6, 19));
    const { result } = state.hardDrop();
    expect(result?.perfect).toBe(true);
  });

  it('levels up after ten lines', () => {
    const state = newState();
    for (let i = 0; i < 3; i++) {
      setup(state, gridFrom(Array<string>(4).fill('XXXXXXXXX.')), piece('I', 7, 14, 1));
      state.hardDrop();
    }
    expect(state.lines).toBe(12);
    expect(state.level).toBe(2);
  });
});

describe('endings', () => {
  it('tops out when a piece locks fully above the stack', () => {
    const tall = gridFrom(Array<string>(20).fill('XXXXXXXXX.'));
    const state = setup(newState(), tall, piece('O', 4, 0));
    state.hardDrop();
    expect(state.gameOver).toBe(true);
    expect(state.won).toBe(false);
  });

  it('block-out: a new piece that cannot spawn ends the game', () => {
    const state = setup(
      newState(),
      gridFrom(Array<string>(22).fill('XXXX......')),
      piece('O', 6, 10),
    );
    state.hardDrop();
    expect(state.gameOver).toBe(true);
  });

  it('sprint is won at 40 lines and scored by time', () => {
    const state = newState('sprint');
    state.lines = 36;
    setup(state, gridFrom(Array<string>(4).fill('XXXXXXXXX.')), piece('I', 7, 14, 1));
    state.elapsedMs = 60_000;
    state.hardDrop();
    expect(state.won).toBe(true);
    expect(state.gameOver).toBe(true);
    expect(state.finalScore()).toBe(94_000);
  });

  it('a lost sprint scores by lines', () => {
    const state = newState('sprint');
    state.lines = 12;
    state.gameOver = true;
    expect(state.finalScore()).toBe(1_200);
  });

  it('marathon is endless, so is the daily by lines', () => {
    const marathon = newState('marathon');
    marathon.lines = 146;
    setup(marathon, gridFrom(Array<string>(4).fill('XXXXXXXXX.')), piece('I', 7, 14, 1));
    marathon.hardDrop();
    expect(marathon.won).toBe(false);
    expect(marathon.level).toBe(16);
    const daily = newState('daily');
    daily.lines = 500;
    setup(daily, gridFrom(Array<string>(4).fill('XXXXXXXXX.')), piece('I', 7, 14, 1));
    daily.hardDrop();
    expect(daily.won).toBe(false);
  });

  it('ignores input after game over', () => {
    const state = newState();
    state.gameOver = true;
    expect(state.move(1)).toBe(false);
    expect(state.rotate(1)).toBe(false);
    expect(state.swapHold()).toBe(false);
    expect(state.update(1000, false)).toBeNull();
  });
});

describe('determinism and persistence', () => {
  it('same seed yields the same piece sequence', () => {
    const a = newState('daily', 'tetris:2026-01-01');
    const b = newState('daily', 'tetris:2026-01-01');
    expect(a.next).toEqual(b.next);
    a.hardDrop();
    b.hardDrop();
    expect(a.piece.type).toBe(b.piece.type);
  });

  it('round-trips through JSON', () => {
    const state = newState();
    state.move(1);
    state.hardDrop();
    state.swapHold();
    state.update(250, false);
    const saved = JSON.parse(JSON.stringify(state.serialize()));
    const copy = newState('marathon', 'test');
    expect(copy.restore(saved)).toBe(true);
    expect(copy.grid).toEqual(state.grid);
    expect(copy.piece).toEqual(state.piece);
    expect(copy.hold).toBe(state.hold);
    expect(copy.next).toEqual(state.next);
    expect(copy.score).toBe(state.score);
    expect(copy.elapsedMs).toBe(state.elapsedMs);
  });

  it('rejects corrupt saves and leaves state untouched', () => {
    const state = newState();
    const before = JSON.stringify(state.serialize());
    expect(state.restore(null)).toBe(false);
    expect(state.restore({ grid: [], piece: piece('T', 3, 1) })).toBe(false);
    expect(
      state.restore({
        grid: gridFrom(Array<string>(22).fill('XXXXXXXXXX')),
        piece: piece('T', 3, 1),
      }),
    ).toBe(false);
    expect(JSON.stringify(state.serialize())).toBe(before);
  });
});
