import { describe, expect, it } from 'vitest';
import {
  createRun,
  difficultyOf,
  nextRun,
  restoreRunFields,
  saveRunFields,
  solveRun,
  spendHint,
  tickRun,
  wrongRun,
  type RunConfig,
} from '../src';

const cfg: RunConfig = {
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
};

describe('puzzle run rules', () => {
  it('scores a solve with speed and streak bonuses, and halves it after a hint', () => {
    const fast = solveRun(createRun('classic', 's', cfg), cfg);
    expect(fast.points).toBe(100 + 25 + 100);
    const slow = solveRun({ ...createRun('classic', 's', cfg), puzzleMs: 30_000 }, cfg);
    expect(slow.points).toBeLessThan(fast.points);
    const streaky = solveRun({ ...createRun('classic', 's', cfg), streak: 4 }, cfg);
    expect(streaky.points).toBeGreaterThan(fast.points);
    const hinted = solveRun(spendHint(createRun('classic', 's', cfg))!, cfg);
    expect(hinted.points).toBe(Math.round(fast.points * 0.5));
  });

  it('wrong answers: strikes in Classic, time in Blitz, points in Daily', () => {
    let run = createRun('classic', 's', cfg);
    for (let i = 1; i < cfg.maxStrikes; i += 1) run = wrongRun(run, cfg).run;
    const last = wrongRun(run, cfg);
    expect(last.over).toBe('strikes');
    expect(last.run.phase).toBe('over');
    const blitz = wrongRun(createRun('blitz', 's', cfg), cfg).run;
    expect(blitz.timeLeftMs).toBe(cfg.blitzMs - cfg.blitzWrongMs);
    const daily = wrongRun({ ...createRun('daily', 's', cfg), score: 10 }, cfg).run;
    expect(daily.score).toBe(0);
    expect(daily.strikes).toBe(0);
  });

  it('Blitz counts down, gains time per solve and ends at zero', () => {
    const solved = solveRun(createRun('blitz', 's', cfg), cfg).run;
    expect(solved.timeLeftMs).toBe(cfg.blitzMs + cfg.blitzSolveMs);
    const end = tickRun({ ...createRun('blitz', 's', cfg), timeLeftMs: 100 }, 500);
    expect(end.phase).toBe('over');
    expect(end.overReason).toBe('time');
    expect(tickRun(createRun('classic', 's', cfg), 500).puzzleMs).toBe(500);
  });

  it('Daily ends after its last puzzle; hints run out', () => {
    let run = createRun('daily', 'd', cfg);
    for (let i = 1; i <= cfg.dailyPuzzles; i += 1) run = nextRun(solveRun(run, cfg).run, cfg);
    expect(run.overReason).toBe('done');
    expect(difficultyOf('daily', 1)).toBeGreaterThan(difficultyOf('classic', 1));
    let hints = createRun('classic', 's', cfg);
    hints = spendHint(spendHint(hints)!)!;
    expect(spendHint(hints)).toBeNull();
  });

  it('saves and restores a run, and rejects bad data', () => {
    const run = { ...createRun('classic', 'abc', cfg), score: 300, level: 3, strikes: 1 };
    const back = restoreRunFields(JSON.parse(JSON.stringify(saveRunFields(run))), cfg);
    expect(back).toEqual(run);
    const good = saveRunFields(run);
    expect(restoreRunFields(null, cfg)).toBeNull();
    expect(restoreRunFields({ ...good, mode: 'x' }, cfg)).toBeNull();
    expect(restoreRunFields({ ...good, strikes: 9 }, cfg)).toBeNull();
    expect(restoreRunFields({ ...good, timeLeftMs: 5 }, cfg)).toBeNull();
    expect(restoreRunFields({ ...good, level: 0 }, cfg)).toBeNull();
  });
});

describe('lives modes', () => {
  it('scales the strikes a Classic run allows', () => {
    expect(createRun('classic', 's', cfg, 'standard').strikeLimit).toBe(3);
    expect(createRun('classic', 's', cfg, 'hardcore').strikeLimit).toBe(1);
    expect(createRun('classic', 's', cfg, 'relaxed').strikeLimit).toBe(5);
    const hard = createRun('classic', 's', cfg, 'hardcore');
    expect(wrongRun(hard, cfg).over).toBe('strikes');
    let easy = createRun('classic', 's', cfg, 'relaxed');
    for (let i = 1; i < 5; i += 1) easy = wrongRun(easy, cfg).run;
    expect(wrongRun(easy, cfg).over).toBe('strikes');
  });
  it('reads old saves (no limit) as Standard and rejects limits no mode could give', () => {
    const run = createRun('classic', 's', cfg, 'relaxed');
    const saved = { ...saveRunFields(run), strikes: 4 };
    expect(restoreRunFields(saved, cfg)?.strikeLimit).toBe(5);
    const { strikeLimit: _limit, ...old } = saveRunFields(createRun('classic', 's', cfg));
    expect(restoreRunFields(old, cfg)?.strikeLimit).toBe(3);
    expect(restoreRunFields({ ...saved, strikeLimit: 99 }, cfg)).toBeNull();
    expect(restoreRunFields({ ...old, strikes: 3 }, cfg)).toBeNull();
  });
});
