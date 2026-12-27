import { describe, expect, it } from 'vitest';
import { createRng } from '@halo/game-utils';
import { CONFIG } from '../src/config';
import { nextLevel, startRun, tap, unusedTapBonus, useHint } from '../src/logic/game';
import { generateLevel, goalRatio, roundGoal, starsFor } from '../src/logic/level';
import { restoreRun, serializeRun } from '../src/logic/persistence';
import { bestPlan } from '../src/logic/solver';
import type { RunState } from '../src/logic/types';
import { boardFrom } from './helpers';

const stateWith = (rows: string[], over: Partial<RunState> = {}): RunState => ({
  ...startRun(createRng('s'), 's'),
  board: boardFrom(rows),
  target: 11,
  goal: 10,
  tapsLeft: 3,
  levelScore: 0,
  score: 0,
  ...over,
});

describe('tap', () => {
  it('spends a tap, scores the chain and settles the board', () => {
    const outcome = tap(stateWith(['5', '2', '4']), { x: 0, y: 6 });
    expect(outcome.chain?.popped).toBe(2);
    expect(outcome.state.tapsLeft).toBe(2);
    expect(outcome.state.levelScore).toBe(8);
    expect(outcome.state.score).toBe(8);
    expect(outcome.state.bestChain).toBe(2);
  });

  it('ignores taps on empty cells without spending a tap', () => {
    const state = stateWith(['5']);
    const outcome = tap(state, { x: 3, y: 0 });
    expect(outcome.chain).toBeNull();
    expect(outcome.state).toBe(state);
  });

  it('awards a board-clear bonus scaled by level', () => {
    const outcome = tap(stateWith(['22'], { level: 2 }), { x: 0, y: 6 });
    expect(outcome.bonus).toBe(CONFIG.clearBoardBonusPerLevel * 2);
    expect(outcome.state.status).toBe('levelClear');
  });

  it('ends the level after the third tap: clear when the goal is met, over otherwise', () => {
    const base = stateWith(['2......', '4'], { tapsLeft: 1 });
    const won = tap({ ...base, goal: 2 }, { x: 0, y: 5 });
    expect(won.state.status).toBe('levelClear');
    const lost = tap({ ...base, goal: 9999 }, { x: 0, y: 5 });
    expect(lost.state.status).toBe('over');
  });

  it('refuses taps once the level has ended', () => {
    const over = { ...stateWith(['22']), status: 'over' as const };
    expect(tap(over, { x: 0, y: 6 }).chain).toBeNull();
  });
});

describe('levels', () => {
  it('advances with a new board and adds the unused-tap bonus', () => {
    const cleared: RunState = {
      ...stateWith(['22']),
      status: 'levelClear',
      tapsLeft: 2,
      score: 100,
    };
    const next = nextLevel(cleared, createRng('s'));
    expect(next.level).toBe(2);
    expect(next.tapsLeft).toBe(CONFIG.tapsPerLevel);
    expect(next.score).toBe(100 + unusedTapBonus(cleared));
    expect(next.status).toBe('playing');
  });

  it('does nothing unless the level is cleared', () => {
    const playing = stateWith(['22']);
    expect(nextLevel(playing, createRng('s'))).toBe(playing);
  });

  it('is deterministic per seed and independent of earlier levels', () => {
    const a = generateLevel(createRng('daily:1'), 3);
    const b = generateLevel(createRng('daily:1'), 3);
    expect(a.board.entries()).toEqual(b.board.entries());
    expect([a.target, a.goal]).toEqual([b.target, b.goal]);
    expect(generateLevel(createRng('daily:2'), 3).board.entries()).not.toEqual(a.board.entries());
  });

  it('builds full boards with values in range and a worthwhile best plan', () => {
    const level = generateLevel(createRng('quality'), 1);
    expect(level.board.entries()).toHaveLength(CONFIG.cols * CONFIG.rows);
    level.board.entries().forEach(({ value }) => {
      expect(value.value).toBeGreaterThanOrEqual(CONFIG.minValue);
      expect(value.value).toBeLessThanOrEqual(CONFIG.maxValue);
    });
    expect(level.bestPlan).toBeGreaterThanOrEqual(CONFIG.minBestPlan);
    expect(level.target).toBeGreaterThanOrEqual(CONFIG.targetMin);
    expect(level.target).toBeLessThanOrEqual(CONFIG.targetMax);
  });

  it('sets goals that are always reachable: below the best plan, rising by level', () => {
    for (const level of [1, 5, 10, 30]) {
      const setup = generateLevel(createRng(`goal-${level}`), level);
      expect(setup.goal).toBeLessThanOrEqual(setup.bestPlan);
    }
    expect(goalRatio(2)).toBeGreaterThan(goalRatio(1));
    expect(goalRatio(500)).toBe(CONFIG.goalRatioMax);
    expect(roundGoal(123)).toBe(120);
    expect(roundGoal(1)).toBe(CONFIG.goalRound);
  });

  it('following the solver plan always clears the level', () => {
    const rng = createRng('follow');
    let state = startRun(rng, 'follow');
    const plan = bestPlan(state.board, state.target, CONFIG.tapsPerLevel);
    for (const pos of plan.taps) state = tap(state, pos).state;
    expect(state.status).toBe('levelClear');
  });
});

describe('solver', () => {
  it('beats or matches a greedy first tap', () => {
    const { board, target } = generateLevel(createRng('greedy'), 1);
    const greedy = bestPlan(board, target, 1).points;
    expect(bestPlan(board, target, 3).points).toBeGreaterThanOrEqual(greedy);
  });

  it('finds nothing on an empty board', () => {
    expect(bestPlan(boardFrom([]), 10, 3)).toEqual({ points: 0, taps: [] });
  });

  it('plans fast enough to run when a level starts', () => {
    const started = Date.now();
    generateLevel(createRng('speed'), 4);
    expect(Date.now() - started).toBeLessThan(500);
  });
});

describe('persistence', () => {
  it('round-trips a run through JSON', () => {
    const state = tap(startRun(createRng('save'), 'save'), { x: 2, y: 3 }).state;
    const restored = restoreRun(JSON.parse(JSON.stringify(serializeRun(state))));
    expect(restored?.board.entries()).toEqual(state.board.entries());
    expect(restored).toMatchObject({
      level: 1,
      tapsLeft: state.tapsLeft,
      score: state.score,
      goal: state.goal,
    });
  });

  it('rejects corrupt data', () => {
    const good = serializeRun(startRun(createRng('c'), 'c'));
    expect(restoreRun(null)).toBeNull();
    expect(restoreRun({ ...good, version: 2 } as never)).toBeNull();
    expect(restoreRun({ ...good, orbs: good.orbs.slice(1) })).toBeNull();
    expect(restoreRun({ ...good, tapsLeft: 99 })).toBeNull();
    expect(restoreRun({ ...good, orbs: [{ id: 1, value: 42 }, ...good.orbs.slice(1)] })).toBeNull();
  });
});

describe('stars and hints', () => {
  it('awards 0 stars below the goal, then 1, 2 and 3 as the score nears par', () => {
    expect(starsFor(99, 100, 400, false)).toBe(0);
    expect(starsFor(100, 100, 400, false)).toBe(1);
    expect(starsFor(280, 100, 400, false)).toBe(2);
    expect(starsFor(368, 100, 400, false)).toBe(3);
  });

  it('a hint caps the level at two stars', () => {
    expect(starsFor(400, 100, 400, true)).toBe(2);
    expect(starsFor(50, 100, 400, true)).toBe(0);
  });

  it('the solver plan earns three stars when followed without a hint', () => {
    let state = startRun(createRng('stars'), 'stars');
    bestPlan(state.board, state.target, CONFIG.tapsPerLevel).taps.forEach(
      (pos) => (state = tap(state, pos).state),
    );
    expect(state.status).toBe('levelClear');
    expect(state.stars).toBe(3);
  });

  it('useHint points at the best tap, marks the level hinted, and works once per level', () => {
    const state = startRun(createRng('hint'), 'hint');
    const hint = useHint(state);
    expect(hint?.state.hintUsed).toBe(true);
    const best = bestPlan(state.board, state.target, state.tapsLeft).taps[0];
    expect(hint?.pos).toEqual(best);
    expect(state.hintUsed).toBe(false);
  });

  it('refuses hints when the level is over', () => {
    const over = { ...startRun(createRng('h2'), 'h2'), status: 'over' as const };
    expect(useHint(over)).toBeNull();
  });

  it('persists the hint flag and par, defaulting par for older saves', () => {
    const state = { ...startRun(createRng('p'), 'p'), hintUsed: true };
    const restored = restoreRun(JSON.parse(JSON.stringify(serializeRun(state))));
    expect(restored).toMatchObject({ hintUsed: true, par: state.par });
    const old = serializeRun(state) as unknown as Record<string, unknown>;
    delete old['par'];
    delete old['hintUsed'];
    expect(restoreRun(old as never)).toMatchObject({ hintUsed: false, par: state.goal });
  });
});
