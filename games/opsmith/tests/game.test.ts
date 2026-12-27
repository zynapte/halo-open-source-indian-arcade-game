import { createRng, evaluate, type Op } from '@halo/game-utils';
import { describe, expect, it } from 'vitest';
import { RUN } from '../src/config';
import { generate, paramsFor } from '../src/logic/generate';
import {
  advance,
  createGame,
  isCorrect,
  left,
  place,
  tapGap,
  tick,
  useHint,
  type GameState,
} from '../src/logic/game';
import { restoreRun, serializeRun } from '../src/logic/persistence';

describe('generate', () => {
  it('always builds a puzzle its own answer solves', () => {
    for (let level = 1; level <= 14; level += 1) {
      for (let n = 0; n < 25; n += 1) {
        const p = generate(level, createRng(`t:${level}:${n}`));
        expect(evaluate(p.numbers, p.solution)).toBe(p.target);
        expect(p.target).toBeGreaterThanOrEqual(1);
        expect(p.solution.length).toBe(p.numbers.length - 1);
        expect(p.solution.every((op) => p.ops.includes(op))).toBe(true);
      }
    }
  });

  it('is the same for the same seed and different for another', () => {
    const a = generate(5, createRng('x'));
    expect(generate(5, createRng('x'))).toEqual(a);
    expect(generate(5, createRng('y'))).not.toEqual(a);
  });

  it('adds gaps and signs, then limits each sign to the answer', () => {
    expect(paramsFor(1)).toMatchObject({ gaps: 2, limited: false });
    expect(paramsFor(1).ops).toEqual(['+', '-']);
    expect(paramsFor(10)).toMatchObject({ gaps: 4, limited: true });
    expect(paramsFor(10).ops).toContain('/');
    const limited = generate(8, createRng('l'));
    expect(limited.pool).not.toBeNull();
    const total = Object.values(limited.pool ?? {}).reduce((a, b) => a + (b ?? 0), 0);
    expect(total).toBe(limited.solution.length);
  });
});

function solve(state: GameState): GameState {
  let s = state;
  for (const op of s.puzzle.solution) s = place(s, op).state;
  return s;
}

describe('rules', () => {
  it('fills the gaps in order, empties a gap on tap, and solves when the sum matches', () => {
    let s = createGame('classic', 'seed');
    s = place(s, s.puzzle.solution[0] as Op).state;
    expect(s.fills[0]).toBe(s.puzzle.solution[0]);
    s = tapGap(s, 0).state;
    expect(s.fills[0]).toBeNull();
    expect(tapGap(s, 99).events).toEqual([]);
    const solved = solve(createGame('classic', 'seed'));
    expect(isCorrect(solved)).toBe(true);
    expect(solved.run.phase).toBe('solved');
    expect(solved.run.score).toBeGreaterThan(0);
  });

  const sample = (pool: Partial<Record<Op, number>> | null): GameState => {
    const base = createGame('classic', 'seed');
    const puzzle = {
      numbers: [2, 3, 4],
      target: 9,
      solution: ['+', '+'] as Op[],
      ops: ['+', '-', '*'] as Op[],
      pool,
    };
    return { ...base, puzzle, fills: [null, null], selected: 0 };
  };

  it('a wrong answer clears the gaps and costs a mistake; three end the run', () => {
    let s = sample(null);
    for (let strike = 1; strike <= RUN.maxStrikes; strike += 1) {
      s = place(place(s, '-').state, '-').state;
      expect(s.run.strikes).toBe(strike);
      if (strike < RUN.maxStrikes) {
        expect(s.fills).toEqual([null, null]);
        expect(s.run.phase).toBe('playing');
      }
    }
    expect(s.run.phase).toBe('over');
    expect(s.run.overReason).toBe('strikes');
  });

  it('any answer that adds up counts, not only the stored one', () => {
    const base = sample(null);
    const puzzle = { ...base.puzzle, numbers: [2, 2, 2], target: 6 };
    const other = place(place({ ...base, puzzle }, '+').state, '*').state; // 2 + 2 * 2 = 6
    expect(other.run.phase).toBe('solved');
  });

  it('limits a sign to what the tray holds', () => {
    let s = sample({ '+': 1, '-': 1 });
    s = place(s, '+').state;
    expect(left(s, '+')).toBe(0);
    expect(left(s, '-')).toBe(1);
    expect(place(s, '+').events).toEqual([]);
    expect(place(s, '*').events).toEqual([]);
    expect(place(s, '-').events.map((e) => e.type)).toContain('wrong');
  });

  it('a hint fixes one gap and halves the points', () => {
    const plain = solve(createGame('classic', 'seed'));
    let s = createGame('classic', 'seed');
    s = useHint(s).state;
    expect(s.run.hints).toBe(RUN.hintsStart - 1);
    expect(s.run.assisted).toBe(true);
    while (s.run.phase === 'playing' && s.run.hints > 0) s = useHint(s).state;
    if (s.run.phase === 'solved') expect(s.run.score).toBeLessThan(plain.run.score);
  });

  it('advances after a solve, and Blitz and Daily end as they should', () => {
    const next = advance(solve(createGame('classic', 'seed'))).state;
    expect(next.run.level).toBe(2);
    expect(next.run.phase).toBe('playing');
    const blitz = {
      ...createGame('blitz', 's'),
      run: { ...createGame('blitz', 's').run, timeLeftMs: 100 },
    };
    expect(tick(blitz, 300).state.run.overReason).toBe('time');
    let daily = createGame('daily', 'day');
    for (let i = 0; i < RUN.dailyPuzzles; i += 1) daily = advance(solve(daily)).state;
    expect(daily.run.overReason).toBe('done');
    expect(daily.run.solved).toBe(RUN.dailyPuzzles);
  });
});

describe('persistence', () => {
  it('round-trips a run and rebuilds the same puzzle', () => {
    let s = createGame('classic', 'abc');
    s = place(s, s.puzzle.solution[0] as Op).state;
    const back = restoreRun(JSON.parse(JSON.stringify(serializeRun(s))));
    expect(back?.puzzle).toEqual(s.puzzle);
    expect(back?.fills).toEqual(s.fills);
  });

  it('rejects corrupt data', () => {
    const good = serializeRun(createGame('classic', 'abc'));
    expect(restoreRun(null)).toBeNull();
    expect(restoreRun({ ...good, version: 2 } as never)).toBeNull();
    expect(restoreRun({ ...good, fills: ['+'] })).toBeNull();
    expect(restoreRun({ ...good, fills: ['x', 'y'] as never })).toBeNull();
    expect(restoreRun({ ...good, run: { ...good.run, mode: 'nope' } })).toBeNull();
  });
});

describe('lives modes', () => {
  it('sets the mistakes a Classic run allows from the lives mode', () => {
    expect(createGame('classic', 'seed').run.strikeLimit).toBe(3);
    expect(createGame('classic', 'seed', 'hardcore').run.strikeLimit).toBe(1);
    expect(createGame('classic', 'seed', 'relaxed').run.strikeLimit).toBe(5);
  });
});
