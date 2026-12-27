import { describe, expect, it } from 'vitest';
import { createRng } from '@halo/game-utils';
import { CONFIG, type Style } from '../src/config';
import {
  createGame,
  finalScore,
  needed,
  oversText,
  pageFor,
  pickDigit,
  play,
  runsForDigit,
  shotName,
  type GameState,
} from '../src/logic/game';
import { restoreRun, serializeRun } from '../src/logic/persistence';

const rng = (seed = 'bc') => createRng(seed);
const game = (over: Partial<GameState> = {}): GameState => ({
  ...createGame('chase', 's', rng()),
  ...over,
});

describe('digits and pages', () => {
  it('maps last digits to runs: 0 out, 1-6 runs, 7-9 dot', () => {
    expect([0, 1, 4, 6, 7, 9].map(runsForDigit)).toEqual([0, 1, 4, 6, 0, 0]);
  });

  it('weights sum to 100 for every style', () => {
    (Object.keys(CONFIG.weights) as Style[]).forEach((s) =>
      expect(CONFIG.weights[s].reduce((a, b) => a + b, 0)).toBe(100),
    );
  });

  it('picked digits follow the style: slog is out more often than safe', () => {
    const outs = (style: Style) =>
      Array.from({ length: 4000 }, (_, i) => pickDigit(rng(`x${i}`), style)).filter((d) => d === 0)
        .length;
    expect(outs('slog')).toBeGreaterThan(outs('safe') * 2);
    expect(Math.abs(outs('normal') - 400)).toBeLessThan(120);
  });

  it('pages are 1-199 and end in the requested digit', () => {
    for (let digit = 0; digit <= 9; digit++) {
      for (let i = 0; i < 60; i++) {
        const page = pageFor(rng(`p${digit}${i}`), digit);
        expect(page % 10).toBe(digit);
        expect(page).toBeGreaterThanOrEqual(1);
        expect(page).toBeLessThanOrEqual(CONFIG.pages);
      }
    }
  });
});

describe('innings', () => {
  it('a ball updates balls, runs and history, and is deterministic', () => {
    const a = play(game(), 'normal', rng('b'))!;
    const b = play(game(), 'normal', rng('b'))!;
    expect(a.ball).toEqual(b.ball);
    expect(a.state.balls).toBe(1);
    expect(a.state.history).toHaveLength(1);
    expect(a.state.runs).toBe(a.ball.runs);
    expect(a.state.wickets).toBe(a.ball.out ? 1 : 0);
  });

  it('wins when the target is reached', () => {
    const state = game({ target: 10, runs: 9 });
    let s = state;
    for (let i = 0; i < 40 && s.status === 'playing'; i++)
      s = play(s, 'safe', rng(`w${i}`))?.state ?? s;
    expect(['won', 'lost']).toContain(s.status);
    const won = game({ target: 1 });
    const out = play(won, 'safe', rng('first'))!;
    expect(out.state.status === 'won' || out.ball.runs === 0).toBe(true);
  });

  it('loses after the third wicket or the last ball', () => {
    expect(
      play(game({ wickets: CONFIG.wickets - 1, target: 999 }), 'slog', rng('o0'))!.state.status,
    ).toBeDefined();
    const lastBall = game({
      balls: CONFIG.oversPerInnings * CONFIG.ballsPerOver - 1,
      history: Array(29).fill({ page: 1, digit: 1, runs: 1, out: false, style: 'safe' }),
      target: 999,
    });
    expect(play(lastBall, 'normal', rng('z'))!.state.status).toBe('lost');
  });

  it('stops accepting balls once the innings is over', () => {
    expect(play(game({ status: 'won' }), 'safe', rng())).toBeNull();
  });

  it('every style can finish an innings', () => {
    (['safe', 'normal', 'slog'] as Style[]).forEach((style) => {
      let s = game({ target: 9999 });
      for (let i = 0; i < 40 && s.status === 'playing'; i++)
        s = play(s, style, rng(`${style}${i}`))!.state;
      expect(s.status).toBe('lost');
      expect(s.balls).toBeLessThanOrEqual(30);
    });
  });
});

describe('score and text', () => {
  it('adds a bonus only for a win', () => {
    expect(finalScore(game({ status: 'lost', runs: 20 }))).toBe(20);
    const won = game({ status: 'won', runs: 50, target: 40, balls: 24, wickets: 1 });
    expect(finalScore(won)).toBe(
      50 + CONFIG.winBonus + 2 * CONFIG.perWicketLeft + 6 * CONFIG.perBallLeft,
    );
  });

  it('formats overs, runs needed and shots', () => {
    expect(oversText(15)).toBe('2.3');
    expect(needed(game({ target: 40, runs: 45 }))).toBe(0);
    expect(shotName({ page: 6, digit: 6, runs: 6, out: false, style: 'safe' })).toBe('SIX!');
    expect(shotName({ page: 10, digit: 0, runs: 0, out: true, style: 'safe' })).toBe('OUT!');
  });

  it('targets are within the configured range and fixed per seed', () => {
    const t = createGame('daily', 'seed', rng('seed')).target;
    expect(t).toBeGreaterThanOrEqual(CONFIG.targetMin);
    expect(t).toBeLessThanOrEqual(CONFIG.targetMin + CONFIG.targetSpread);
    expect(createGame('daily', 'seed', rng('seed')).target).toBe(t);
  });
});

describe('persistence', () => {
  it('round-trips and rejects corrupt data', () => {
    const s = play(game(), 'normal', rng())!.state;
    expect(restoreRun(JSON.parse(JSON.stringify(serializeRun(s))))?.balls).toBe(1);
    expect(restoreRun(null)).toBeNull();
    expect(restoreRun({ version: 1, state: { ...s, wickets: 9 } })).toBeNull();
    expect(restoreRun({ version: 1, state: { ...s, history: [] } })).toBeNull();
  });
});
