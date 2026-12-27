import { createRng } from '@halo/game-utils';
import { describe, expect, it } from 'vitest';
import { getLevelConfig } from '../src/logic/levels';
import {
  applyPour,
  calculatePourCount,
  generatePuzzle,
  isPuzzleSolved,
  mixedness,
} from '../src/logic/puzzle';
import type { TubeState } from '../src/logic/types';

const hash = (tubes: TubeState[]): string =>
  tubes
    .map((t) => t.segments.join())
    .sort()
    .join('|');

/** Every position one pour away. */
const nextPositions = (tubes: TubeState[]): TubeState[][] =>
  tubes.flatMap((from) =>
    tubes
      .filter((to) => calculatePourCount(from, to) > 0)
      .map((to) => applyPour(tubes, from.id, to.id)!.tubes),
  );

/** Depth-first search over forward pours; small puzzles only. */
function solvable(start: TubeState[]): boolean {
  const seen = new Set<string>();
  const stack = [start];
  while (stack.length > 0 && seen.size < 200_000) {
    const tubes = stack.pop()!;
    if (isPuzzleSolved(tubes)) return true;
    for (const next of nextPositions(tubes)) {
      if (seen.has(hash(next))) continue;
      seen.add(hash(next));
      stack.push(next);
    }
  }
  return false;
}

const build = (level: number, seed: string): TubeState[] =>
  generatePuzzle(getLevelConfig(level), createRng(seed + level));

describe('endless water sort levels', () => {
  it('can always be solved', () => {
    for (const level of [1, 2, 4, 6, 9, 12, 16, 20]) {
      for (const seed of ['a', 'b', 'c'])
        expect([level, solvable(build(level, seed))]).toEqual([level, true]);
    }
  }, 60_000);

  it('never loses or adds liquid, and starts unsolved', () => {
    for (const level of [1, 30, 50, 100, 500]) {
      const tubes = build(level, 's');
      const { colors } = getLevelConfig(level);
      const all = tubes.flatMap((t) => t.segments);
      expect(all.length).toBe(colors * 4);
      expect(new Set(all).size).toBe(colors);
      expect(isPuzzleSolved(tubes)).toBe(false);
    }
  });

  it('gets more jumbled as levels rise', () => {
    const mean = (level: number): number =>
      ['a', 'b', 'c', 'd'].reduce((sum, s) => sum + mixedness(build(level, s)), 0) / 4;
    const values = [1, 6, 12, 20, 30, 40, 50].map(mean);
    expect(values).toEqual([...values].sort((a, b) => a - b));
  });
});
