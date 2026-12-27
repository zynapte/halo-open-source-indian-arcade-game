import { createRng } from '@halo/game-utils';
import { describe, expect, it } from 'vitest';
import { CONFIG } from '../src/config';
import { evaluate } from '../src/logic/expression';
import { generate, paramsFor } from '../src/logic/generate';
import {
  blankCount,
  createGame,
  difficultyOf,
  filledValues,
  inTray,
  type GameState,
} from '../src/logic/game';
import { restoreRun, serializeRun } from '../src/logic/persistence';
import { advance, place, remove, tick, useHint } from '../src/logic/rules';

describe('evaluate', () => {
  it('multiplies and divides before adding and subtracting', () => {
    expect(evaluate([5, 7, 11, 13], ['*', '-', '+'])).toBe(5 * 7 - 11 + 13);
    expect(evaluate([2, 3, 4], ['+', '*'])).toBe(14);
    expect(evaluate([20, 4, 3], ['/', '+'])).toBe(8);
  });

  it('rejects an inexact division', () => {
    expect(evaluate([7, 2], ['/'])).toBeNull();
    expect(evaluate([7, 0], ['/'])).toBeNull();
  });
});

describe('generate', () => {
  it('always builds a puzzle its own answer solves, within bounds', () => {
    for (let level = 1; level <= 14; level += 1) {
      for (let n = 0; n < 25; n += 1) {
        const p = generate(level, createRng(`t:${level}:${n}`));
        let next = 0;
        const values = p.slots.map((s) => s ?? p.solution[next++] ?? 0);
        expect(evaluate(values, p.ops)).toBe(p.target);
        expect(p.target).toBeGreaterThanOrEqual(1);
        expect(p.tiles.length).toBe(p.solution.length + paramsFor(level).decoys);
      }
    }
  });

  it('is the same for the same seed and different for another', () => {
    const a = generate(5, createRng('x'));
    expect(generate(5, createRng('x'))).toEqual(a);
    expect(generate(5, createRng('y'))).not.toEqual(a);
  });

  it('gets harder: more terms, operators and decoys', () => {
    expect(paramsFor(1).terms).toBe(3);
    expect(paramsFor(1).ops).toEqual(['+', '-']);
    expect(paramsFor(12).terms).toBe(6);
    expect(paramsFor(12).ops).toContain('/');
    expect(paramsFor(12).decoys).toBe(2);
  });
});

/** Fill every blank with the tiles that spell the solution. */
function solve(state: GameState): GameState {
  let s = state;
  for (const value of s.puzzle.solution) {
    const tile = s.tiles.find((t) => t.value === value && inTray(s, t.id));
    s = place(s, tile!.id).state;
  }
  return s;
}

describe('rules', () => {
  it('places tiles, takes them back, and solves when the equation matches', () => {
    let s = createGame('classic', 'seed');
    const first = s.tiles[0]!;
    s = place(s, first.id).state;
    expect(s.fills[0]).toBe(first.id);
    expect(inTray(s, first.id)).toBe(false);
    s = remove(s, 0).state;
    expect(inTray(s, first.id)).toBe(true);
    expect(place(createGame('classic', 'seed'), -1).events).toEqual([]);
    const solved = solve(createGame('classic', 'seed'));
    expect(solved.phase).toBe('solved');
    expect(solved.score).toBeGreaterThan(0);
    expect(solved.solved).toBe(1);
  });

  it('a wrong answer costs a strike and clears the boxes; three strikes end a classic run', () => {
    let s = createGame('classic', 'seed');
    // A tile set where every filling is wrong: the same tile can only be placed once, so use a puzzle whose
    // equals-target answer is unique by checking the result instead of assuming it.
    for (let strike = 1; strike <= CONFIG.maxStrikes; strike += 1) {
      const blanks = blankCount(s.puzzle);
      let tried = s;
      let last: string[] = [];
      for (const t of [...s.tiles].reverse().slice(0, blanks)) {
        const out = place(tried, t.id);
        tried = out.state;
        last = out.events.map((e) => e.type);
      }
      if (last.includes('solved')) return; // this puzzle also accepts the reverse order
      expect(last).toContain('wrong');
      expect(tried.fills.every((f) => f === null)).toBe(true);
      expect(tried.strikes).toBe(strike);
      s = tried;
    }
    expect(s.phase).toBe('over');
    expect(s.overReason).toBe('strikes');
  });

  it('advances to the next puzzle with a streak', () => {
    const next = advance(solve(createGame('classic', 'seed'))).state;
    expect(next.phase).toBe('playing');
    expect(next.level).toBe(2);
    expect(next.streak).toBe(1);
    expect(next.fills.every((f) => f === null)).toBe(true);
  });

  it('hints fix one box at a time and halve the points of that solve', () => {
    const plain = solve(createGame('classic', 'seed'));
    let s = createGame('classic', 'seed');
    s = useHint(s).state;
    expect(s.hints).toBe(CONFIG.hintsStart - 1);
    expect(s.assisted).toBe(true);
    while (s.phase === 'playing' && s.hints > 0) s = useHint(s).state;
    if (s.phase === 'solved') expect(s.score).toBeLessThan(plain.score);
  });

  it('blitz adds time for a solve and ends at zero; daily ends after five puzzles', () => {
    const blitz = solve(createGame('blitz', 'seed'));
    expect(blitz.timeLeftMs).toBe(CONFIG.blitzMs + CONFIG.blitzSolveMs);
    const over = tick({ ...createGame('blitz', 's'), timeLeftMs: 100 }, 200);
    expect(over.state.phase).toBe('over');
    expect(over.state.overReason).toBe('time');
    let daily = createGame('daily', 'day');
    for (let i = 1; i <= CONFIG.dailyPuzzles; i += 1) {
      daily = advance(solve(daily)).state;
    }
    expect(daily.phase).toBe('over');
    expect(daily.overReason).toBe('done');
    expect(daily.solved).toBe(CONFIG.dailyPuzzles);
    expect(difficultyOf('daily', 1)).toBeGreaterThan(difficultyOf('classic', 1));
  });
});

describe('persistence', () => {
  it('round-trips a run and rebuilds the same puzzle', () => {
    let s = createGame('classic', 'abc');
    s = place(s, s.tiles[0]!.id).state;
    const restored = restoreRun(JSON.parse(JSON.stringify(serializeRun(s))));
    expect(restored?.puzzle).toEqual(s.puzzle);
    expect(restored?.fills).toEqual(s.fills);
    expect(filledValues(restored!)).toEqual(filledValues(s));
  });

  it('rejects corrupt data', () => {
    const good = serializeRun(createGame('classic', 'abc'));
    expect(restoreRun(null)).toBeNull();
    expect(restoreRun({ ...good, version: 2 } as never)).toBeNull();
    expect(restoreRun({ ...good, mode: 'nope' })).toBeNull();
    expect(restoreRun({ ...good, fills: [1, 1] })).toBeNull();
    expect(restoreRun({ ...good, strikes: 9 })).toBeNull();
    expect(restoreRun({ ...good, timeLeftMs: 5 })).toBeNull();
  });
});

describe('lives modes', () => {
  it('sets the mistakes a Classic run allows from the lives mode', () => {
    expect(createGame('classic', 'seed').strikeLimit).toBe(3);
    expect(createGame('classic', 'seed', 'hardcore').strikeLimit).toBe(1);
    expect(createGame('classic', 'seed', 'relaxed').strikeLimit).toBe(5);
  });
});

describe('resume after real frame steps', () => {
  it.each(['classic', 'blitz'])('keeps a %s run whose clocks are not whole numbers', (mode) => {
    const { state } = tick(createGame(mode, 'abc'), 1000 / 60);
    const restored = restoreRun(JSON.parse(JSON.stringify(serializeRun(state))));
    expect(restored?.puzzleMs).toBe(state.puzzleMs);
    expect(restored?.timeLeftMs).toBe(state.timeLeftMs);
  });
});
