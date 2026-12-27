import { describe, expect, it } from 'vitest';
import { createRun, solveRun, type RunConfig } from '../src';
import golden from './puzzle-run-golden.json';

/**
 * Characterization test: solve scores over a grid of level, streak, solve time and hint use, recorded from the
 * original `solveRun` formula. Any refactor of the scoring must reproduce every number exactly.
 * Re-record tests/puzzle-run-golden.json only for an intended scoring change.
 */
const CONFIGS: Record<string, RunConfig> = {
  small: {
    maxStrikes: 3,
    blitzMs: 90_000,
    blitzSolveMs: 4000,
    blitzWrongMs: 3000,
    dailyPuzzles: 5,
    dailyWrongPenalty: 25,
    hintsStart: 2,
    hintsBlitz: 1,
    assistedShare: 0.5,
    basePoints: 100,
    perLevelPoints: 25,
    speedMax: 100,
    speedPerSecond: 5,
    streakStep: 0.1,
    streakCap: 2,
  },
  fractional: {
    maxStrikes: 5,
    blitzMs: 60_000,
    blitzSolveMs: 2500,
    blitzWrongMs: 1500,
    dailyPuzzles: 7,
    dailyWrongPenalty: 10,
    hintsStart: 3,
    hintsBlitz: 0,
    assistedShare: 0.35,
    basePoints: 37,
    perLevelPoints: 11.5,
    speedMax: 83,
    speedPerSecond: 3.3,
    streakStep: 0.07,
    streakCap: 1.6,
  },
};

const LEVELS = [1, 2, 5, 12, 40];
const STREAKS = [0, 1, 3, 9, 30];
const TIMES = [0, 999, 1000, 7300, 20_000, 120_000];

function record(): Record<string, number> {
  const out: Record<string, number> = {};
  const grid = Object.entries(CONFIGS).flatMap(([name, cfg]) =>
    LEVELS.flatMap((level) =>
      STREAKS.flatMap((streak) =>
        TIMES.flatMap((puzzleMs) =>
          [false, true].map((assisted) => ({ name, cfg, level, streak, puzzleMs, assisted })),
        ),
      ),
    ),
  );
  for (const { name, cfg, level, streak, puzzleMs, assisted } of grid) {
    const run = { ...createRun('classic', 's', cfg), level, streak, puzzleMs, assisted };
    out[`${name}|${level}|${streak}|${puzzleMs}|${assisted}`] = solveRun(run, cfg).points;
  }
  return out;
}

describe('solveRun scoring (golden)', () => {
  it('matches the recorded scores', () => {
    expect(record()).toEqual(golden);
  });
});
