import { describe, expect, it } from 'vitest';
import { createRng } from '@halo/game-utils';
import { CONFIG } from '../src/config';
import { findRuns, hasMoves, plain } from '../src/logic/board';
import { creditClear, goalProgress, levelBonus, levelWon } from '../src/logic/goals';
import { advanceLevel, createState, isOver, refillSeed, spendMove } from '../src/logic/game';
import { levelSpec } from '../src/logic/levels';
import { restoreRun, serializeRun } from '../src/logic/persistence';
import type { GameState } from '../src/logic/types';

const rng = (s = 'j') => createRng(s);
const journey = (): GameState => createState('journey', 'j', rng());

describe('level plans', () => {
  it('plans the same level the same way every time', () => {
    expect(levelSpec(7)).toEqual(levelSpec(7));
    expect(levelSpec(0).level).toBe(1);
  });

  it('gives every level winnable-looking goals and a sensible setup', () => {
    for (let n = 1; n <= 60; n += 1) {
      const s = levelSpec(n);
      expect(s.goals.length).toBeGreaterThan(0);
      expect(s.moves).toBeGreaterThanOrEqual(16);
      expect(s.moves).toBeLessThanOrEqual(30);
      expect(s.kinds).toBeGreaterThanOrEqual(4);
      expect(s.kinds).toBeLessThanOrEqual(CONFIG.kinds);
      for (const g of s.goals) {
        expect(g.target).toBeGreaterThan(0);
        if (g.type === 'collect') expect(g.kind).toBeLessThan(s.kinds);
        if (g.type === 'jelly') expect(g.target).toBe(s.jelly.length);
      }
      expect(new Set(s.jelly).size).toBe(s.jelly.length);
      expect(s.jelly.every((i) => i >= 0 && i < CONFIG.cols * CONFIG.rows)).toBe(true);
    }
  });

  it('teaches one idea at a time early, then mixes goals and widens the palette', () => {
    expect(levelSpec(1).goals.map((g) => g.type)).toEqual(['score']);
    expect(levelSpec(2).goals.map((g) => g.type)).toEqual(['collect']);
    expect(levelSpec(3).goals.map((g) => g.type)).toEqual(['jelly']);
    expect(levelSpec(4).goals.map((g) => g.type)).toEqual(['collect', 'score']);
    expect(levelSpec(1).kinds).toBe(4);
    expect(levelSpec(12).kinds).toBe(6);
    const target = (n: number) => levelSpec(n).goals.find((g) => g.type === 'score')?.target ?? 0;
    expect(target(25)).toBeGreaterThan(target(1));
  });
});

describe('journey state', () => {
  it('starts on level 1 with a playable matchless board of the right palette', () => {
    const s = journey();
    expect(s.level).toBe(1);
    expect(findRuns(s.board)).toHaveLength(0);
    expect(hasMoves(s.board)).toBe(true);
    expect(Math.max(...s.board.map((c) => c?.kind ?? 0))).toBeLessThan(s.kinds);
  });

  it('credits collected sweets, jelly and points toward goals', () => {
    const base = {
      ...journey(),
      goals: [
        { type: 'collect' as const, kind: 1, target: 3, got: 0 },
        { type: 'jelly' as const, target: 2, got: 0 },
        { type: 'score' as const, target: 100 },
      ],
      jelly: journey().jelly.map((_, i) => i < 2),
    };
    const board = base.board.map((c) => c);
    board[0] = plain(1);
    board[1] = plain(1);
    board[2] = plain(2);
    const next = creditClear(base, board, { cells: [0, 1, 2], points: 60, cascade: 2 });
    expect(next.goals[0]).toMatchObject({ got: 2 });
    expect(next.goals[1]).toMatchObject({ got: 2 });
    expect(next.jelly.slice(0, 3)).toEqual([false, false, false]);
    expect(next.levelScore).toBe(60);
    expect(next.bestCascade).toBe(2);
    expect(goalProgress(next.goals[2]!, next.levelScore)).toBeCloseTo(0.6, 9);
    expect(levelWon(next)).toBe(false);
  });

  it('wins when every goal is met, and out of moves without that ends the run', () => {
    const won: GameState = { ...journey(), levelScore: 99999, movesLeft: 0 };
    expect(levelWon(won)).toBe(true);
    expect(isOver(won)).toBe(false);
    const lost: GameState = { ...journey(), movesLeft: 0 };
    expect(isOver(lost)).toBe(true);
    expect(isOver({ ...journey(), movesLeft: 3 })).toBe(false);
  });

  it('moves on to the next level, paying a bonus for leftover moves', () => {
    const s: GameState = { ...journey(), levelScore: 99999, movesLeft: 5, score: 1000 };
    const { state, bonus } = advanceLevel(s, rng());
    expect(bonus).toBe(levelBonus(s));
    expect(bonus).toBe(5 * CONFIG.leftoverMovePoints + CONFIG.levelClearPoints);
    expect(state.level).toBe(2);
    expect(state.score).toBe(1000 + bonus);
    expect(state.levelScore).toBe(0);
    expect(state.movesLeft).toBe(levelSpec(2).moves);
    expect(spendMove(state).movesLeft).toBe(levelSpec(2).moves - 1);
  });

  it('keeps refill streams apart between levels and saves and restores journey runs', () => {
    const a = journey();
    const b = advanceLevel({ ...a, levelScore: 99999 }, rng()).state;
    expect(refillSeed(a)).not.toBe(refillSeed(b));
    expect(restoreRun(serializeRun(a))).toEqual(a);
    expect(restoreRun({ version: 2, state: { ...a, goals: [] } })).toBeNull();
    expect(restoreRun({ version: 2, state: { ...a, jelly: [true] } })).toBeNull();
    expect(restoreRun({ version: 2, state: { ...a, kinds: 9 } })).toBeNull();
  });
});
