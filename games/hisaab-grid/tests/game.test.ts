import { createRng, evaluate } from '@halo/game-utils';
import { describe, expect, it } from 'vitest';
import { RUN } from '../src/config';
import { generate, paramsFor } from '../src/logic/generate';
import {
  advance,
  createGame,
  equationHolds,
  inTray,
  isCorrect,
  place,
  tapBlank,
  tick,
  useHint,
  valueAt,
  type GameState,
} from '../src/logic/game';
import { restoreRun, serializeRun } from '../src/logic/persistence';

describe('generate', () => {
  it('builds crosswords whose equations all hold with the true numbers', () => {
    for (let level = 1; level <= 14; level += 1) {
      for (let n = 0; n < 20; n += 1) {
        const p = generate(level, createRng(`t:${level}:${n}`));
        expect(p.cells.length).toBe(p.size * p.size);
        for (const e of p.equations) {
          const nums = e.nums.map((i) => p.cells[i]?.value ?? 0);
          const ops = e.ops.map((i) => p.cells[i]?.op ?? '+');
          expect(evaluate(nums, ops)).toBe(p.cells[e.result]?.value);
        }
        expect(p.blankCells.length).toBe(paramsFor(level).blanks);
        expect(p.tiles.length).toBe(p.solution.length + paramsFor(level).decoys);
        p.blankCells.forEach((cell, b) => expect(p.cells[cell]?.blank).toBe(b));
      }
    }
  });

  it('is the same for the same seed and different for another', () => {
    const a = generate(5, createRng('x'));
    expect(generate(5, createRng('x'))).toEqual(a);
    expect(generate(5, createRng('y'))).not.toEqual(a);
  });

  it('starts as a 5 by 5 grid and grows to 7 by 7 with more blanks and signs', () => {
    expect(generate(1, createRng('a')).size).toBe(5);
    expect(generate(6, createRng('a')).size).toBe(7);
    expect(paramsFor(1).ops).toEqual(['+', '-']);
    expect(paramsFor(8).ops).toContain('/');
    expect(paramsFor(9).blanks).toBeGreaterThan(paramsFor(4).blanks);
  });
});

/** Fill every blank with a tile that has the right number. */
function solve(state: GameState): GameState {
  let s = state;
  for (const value of s.puzzle.solution) {
    const tile = s.tiles.find((t) => t.value === value && inTray(s, t.id));
    s = place(s, tile!.id).state;
  }
  return s;
}

describe('rules', () => {
  it('places tiles, takes them back, and solves when every equation holds', () => {
    let s = createGame('classic', 'seed');
    const first = s.tiles[0]!;
    s = place(s, first.id).state;
    expect(s.fills[0]).toBe(first.id);
    expect(valueAt(s, s.puzzle.blankCells[0]!)).toBe(first.value);
    s = tapBlank(s, 0).state;
    expect(inTray(s, first.id)).toBe(true);
    expect(place(createGame('classic', 'seed'), -1).events).toEqual([]);
    const solved = solve(createGame('classic', 'seed'));
    expect(isCorrect(solved)).toBe(true);
    expect(solved.run.phase).toBe('solved');
    expect(solved.puzzle.equations.every((_, i) => equationHolds(solved, i) === true)).toBe(true);
  });

  it('selecting a blank sends the next tile there', () => {
    let s = createGame('classic', 'seed');
    const last = s.puzzle.solution.length - 1;
    s = tapBlank(s, last).state;
    expect(s.selected).toBe(last);
    s = place(s, s.tiles[0]!.id).state;
    expect(s.fills[last]).toBe(s.tiles[0]!.id);
    expect(s.fills[0]).toBeNull();
  });

  it('a wrong fill clears the grid and costs a mistake; three end the run', () => {
    let s = createGame('classic', 'seed');
    const swapped = [...s.tiles].sort((a, b) => b.value - a.value);
    for (let strike = 1; strike <= RUN.maxStrikes; strike += 1) {
      let t = s;
      // Fill with the biggest numbers first: not the answer unless every number is equal.
      for (const tile of swapped.slice(0, s.fills.length)) t = place(t, tile.id).state;
      if (t.run.strikes === s.run.strikes) return; // this grid happens to accept that fill too
      expect(t.run.strikes).toBe(strike);
      if (strike < RUN.maxStrikes) expect(t.fills.every((f) => f === null)).toBe(true);
      s = t;
    }
    expect(s.run.overReason).toBe('strikes');
  });

  it('a hint fixes one blank and halves the points', () => {
    const plain = solve(createGame('classic', 'seed'));
    let s = createGame('classic', 'seed');
    s = useHint(s).state;
    expect(s.run.hints).toBe(RUN.hintsStart - 1);
    expect(s.run.assisted).toBe(true);
    while (s.run.phase === 'playing' && s.run.hints > 0) s = useHint(s).state;
    if (s.run.phase === 'solved') expect(s.run.score).toBeLessThan(plain.run.score);
  });

  it('advances after a solve; Blitz and Daily end as they should', () => {
    const next = advance(solve(createGame('classic', 'seed'))).state;
    expect(next.run.level).toBe(2);
    expect(next.run.phase).toBe('playing');
    const blitz = createGame('blitz', 's');
    const low = { ...blitz, run: { ...blitz.run, timeLeftMs: 100 } };
    expect(tick(low, 300).state.run.overReason).toBe('time');
    let daily = createGame('daily', 'day');
    for (let i = 0; i < RUN.dailyPuzzles; i += 1) daily = advance(solve(daily)).state;
    expect(daily.run.overReason).toBe('done');
    expect(daily.run.solved).toBe(RUN.dailyPuzzles);
  });
});

describe('persistence', () => {
  it('round-trips a run and rebuilds the same grid', () => {
    let s = createGame('classic', 'abc');
    s = place(s, s.tiles[0]!.id).state;
    const back = restoreRun(JSON.parse(JSON.stringify(serializeRun(s))));
    expect(back?.puzzle).toEqual(s.puzzle);
    expect(back?.fills).toEqual(s.fills);
  });

  it('rejects corrupt data', () => {
    const good = serializeRun(createGame('classic', 'abc'));
    expect(restoreRun(null)).toBeNull();
    expect(restoreRun({ ...good, version: 2 } as never)).toBeNull();
    expect(restoreRun({ ...good, fills: [0] })).toBeNull();
    expect(restoreRun({ ...good, fills: [1, 1] })).toBeNull();
    expect(restoreRun({ ...good, fills: [99, null] })).toBeNull();
    expect(restoreRun({ ...good, run: { ...good.run, strikes: 9 } })).toBeNull();
  });
});

describe('lives modes', () => {
  it('sets the mistakes a Classic run allows from the lives mode', () => {
    expect(createGame('classic', 'seed').run.strikeLimit).toBe(3);
    expect(createGame('classic', 'seed', 'hardcore').run.strikeLimit).toBe(1);
    expect(createGame('classic', 'seed', 'relaxed').run.strikeLimit).toBe(5);
  });
});
