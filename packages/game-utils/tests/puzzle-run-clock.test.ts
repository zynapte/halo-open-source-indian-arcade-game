import { describe, expect, it } from 'vitest';
import {
  createRun,
  restoreRunFields,
  saveRunFields,
  tickRun,
  type RunConfig,
} from '../src/puzzle-run';

const FRAME_MS = 1000 / 60;
const CFG: RunConfig = {
  maxStrikes: 3,
  blitzMs: 60_000,
  blitzSolveMs: 3000,
  blitzWrongMs: 5000,
  dailyPuzzles: 5,
  dailyWrongPenalty: 10,
  hintsStart: 3,
  hintsBlitz: 1,
  assistedShare: 0.5,
  basePoints: 100,
  perLevelPoints: 10,
  speedMax: 100,
  speedPerSecond: 2,
  streakStep: 0.1,
  streakCap: 5,
};

describe('resume after real frame steps', () => {
  it.each(['classic', 'blitz'])('keeps a %s run whose clocks are not whole numbers', (mode) => {
    let run = createRun(mode, 's', CFG);
    for (let i = 0; i < 100; i += 1) run = tickRun(run, FRAME_MS);
    const saved = JSON.parse(JSON.stringify(saveRunFields(run)));
    expect(restoreRunFields(saved, CFG)).toEqual(run);
  });
});
