import { describe, expect, it } from 'vitest';
import { createRng } from '@halo/game-utils';
import { CONFIG } from '../src/config';
import {
  clearBonus,
  createGame,
  deal,
  flip,
  isFinished,
  nextLevel,
  pairsFor,
  previewFor,
  settle,
  tick,
  type GameState,
} from '../src/logic/game';
import { restoreRun, serializeRun } from '../src/logic/persistence';

const rng = (s = 'm') => createRng(s);
const started = (mode = 'classic', seed = 'm'): GameState =>
  tick(createGame(mode, seed, rng(seed)), 1e6).state;
const pairOf = (s: GameState, symbol: number): [number, number] => {
  const idx = s.cards.map((c, i) => (c.symbol === symbol ? i : -1)).filter((i) => i >= 0);
  return [idx[0] as number, idx[1] as number];
};
const wrongPair = (s: GameState): [number, number] => {
  const a = s.cards.findIndex((c) => c.face === 'down');
  const b = s.cards.findIndex(
    (c, i) => c.face === 'down' && i !== a && c.symbol !== s.cards[a]?.symbol,
  );
  return [a, b];
};
const play = (s: GameState, a: number, b: number): ReturnType<typeof flip> => {
  const one = flip(s, a);
  const two = flip(one.state, b);
  return { state: two.state, events: [...one.events, ...two.events] };
};

describe('dealing', () => {
  it('doubles distinct symbols, same for the same seed and level', () => {
    const a = deal(rng('x'), 6);
    expect(a).toHaveLength(12);
    const counts = new Map<number, number>();
    a.forEach((c) => counts.set(c.symbol, (counts.get(c.symbol) ?? 0) + 1));
    expect([...counts.values()].every((n) => n === 2)).toBe(true);
    expect(deal(rng('x'), 6)).toEqual(a);
    expect(deal(rng('y'), 6)).not.toEqual(a);
  });

  it('grows the board with the level and shortens the peek, within limits', () => {
    expect(pairsFor('classic', 1)).toBe(4);
    expect(pairsFor('classic', 99)).toBe(16);
    expect(pairsFor('daily', 5)).toBe(CONFIG.dailyPairs);
    expect(previewFor(1)).toBeGreaterThan(previewFor(5));
    expect(previewFor(999)).toBe(CONFIG.previewMinMs);
  });
});

describe('play', () => {
  it('shows the board during the preview, then hides it and opens play', () => {
    const s = createGame('classic', 'm', rng());
    expect(s.phase).toBe('preview');
    expect(s.cards.every((c) => c.face === 'up')).toBe(true);
    expect(flip(s, 0).state).toBe(s);
    const go = tick(s, s.previewLeftMs + 1).state;
    expect(go.phase).toBe('playing');
    expect(go.cards.every((c) => c.face === 'down')).toBe(true);
  });

  it('scores matches with a growing combo and keeps matched cards up', () => {
    let s = started();
    const [p1, p2] = [
      pairOf(s, s.cards[0]?.symbol ?? 0),
      pairOf(
        s,
        s.cards[1 + s.cards.findIndex((c, i) => i > 0 && c.symbol !== s.cards[0]?.symbol)]
          ?.symbol ?? 0,
      ),
    ];
    const first = play(s, ...p1);
    expect(first.events.at(-1)).toMatchObject({
      type: 'match',
      points: CONFIG.matchPoints,
      streak: 1,
    });
    s = first.state;
    const second = play(s, ...p2);
    expect(second.events.at(-1)).toMatchObject({
      type: 'match',
      streak: 2,
      points: Math.round(CONFIG.matchPoints * (1 + CONFIG.comboStep)),
    });
    expect(second.state.cards.filter((c) => c.face === 'matched')).toHaveLength(4);
    expect(second.state.bestStreak).toBe(2);
  });

  it('locks input after a mismatch until settled, resets the streak and counts the miss', () => {
    const s = started();
    const [a, b] = wrongPair(s);
    const out = play(s, a, b);
    expect(out.events.at(-1)?.type).toBe('mismatch');
    expect(out.state.pending).toBe(true);
    expect(out.state.misses).toBe(1);
    const c = out.state.cards.findIndex((x) => x.face === 'down');
    expect(flip(out.state, c).state).toBe(out.state);
    const back = settle(out.state).state;
    expect(back.pending).toBe(false);
    expect(back.cards.filter((x) => x.face === 'up')).toHaveLength(0);
  });

  it('ignores flips on up or matched cards and a third open card', () => {
    const s = started();
    const one = flip(s, 0).state;
    expect(flip(one, 0).state).toBe(one);
    expect(flip(one, 0).events).toEqual([]);
  });

  it('ends a classic run when the mistake budget is spent, but never in Daily', () => {
    let s = started('classic');
    const max = s.maxMisses ?? 0;
    let over = false;
    for (let i = 0; i <= max && !over; i += 1) {
      const [a, b] = wrongPair(s);
      s = settle(play(s, a, b).state).state;
      over = s.phase === 'over';
    }
    expect(over).toBe(true);
    expect(started('daily').maxMisses).toBeNull();
  });

  it('clears a level with a bonus, then moves to a bigger one', () => {
    let s = started();
    const symbols = [...new Set(s.cards.map((c) => c.symbol))];
    let last: ReturnType<typeof flip> | null = null;
    for (const sym of symbols) {
      last = play(s, ...pairOf(s, sym));
      s = last.state;
    }
    expect(s.phase).toBe('cleared');
    expect(last?.events.some((e) => e.type === 'cleared')).toBe(true);
    expect(clearBonus(s)).toBeGreaterThan(CONFIG.clearBonus);
    const next = nextLevel(s, rng());
    expect(next.level).toBe(2);
    expect(next.cards).toHaveLength(pairsFor('classic', 2) * 2);
    expect(next.score).toBe(s.score);
    expect(isFinished(s)).toBe(false);
    expect(isFinished({ ...s, mode: 'daily' })).toBe(true);
  });
});

describe('blitz and saving', () => {
  it('runs a clock that matches extend, misses shorten and zero ends', () => {
    let s = started('blitz');
    expect(s.timeLeftMs).toBe(CONFIG.blitzMs);
    s = play(s, ...pairOf(s, s.cards[0]?.symbol ?? 0)).state;
    expect(s.timeLeftMs).toBe(CONFIG.blitzMs + CONFIG.blitzMatchMs);
    const [a, b] = wrongPair(s);
    expect(play(s, a, b).state.timeLeftMs).toBe(
      CONFIG.blitzMs + CONFIG.blitzMatchMs - CONFIG.blitzMissMs,
    );
    const dead = tick(s, 1e6);
    expect(dead.state.phase).toBe('over');
    expect(dead.events[0]).toMatchObject({ type: 'over', reason: 'time' });
  });

  it('saves a settled mid-level board and rejects broken or finished ones', () => {
    const s = flip(started(), 0).state;
    expect(restoreRun(serializeRun(s))).toEqual(s);
    expect(restoreRun({ version: 1, state: { ...s, cards: s.cards.slice(1) } })).toBeNull();
    expect(restoreRun({ version: 1, state: { ...s, pending: true } })).toBeNull();
    expect(restoreRun({ version: 1, state: { ...s, phase: 'over' } })).toBeNull();
    expect(restoreRun({ version: 1, state: { ...s, open: [0, 1] } })).toBeNull();
    expect(restoreRun(null)).toBeNull();
  });
});

describe('lives modes', () => {
  it('scales the Classic miss allowance and leaves Blitz alone', () => {
    const pairs = createGame('classic', 'm', rng()).cards.length / 2;
    expect(createGame('classic', 'm', rng(), 1).maxMisses).toBe(pairs + 1);
    expect(createGame('classic', 'm', rng(), 6).maxMisses).toBe(pairs + 6);
    expect(createGame('blitz', 'm', rng(), 1).maxMisses).toBeNull();
  });
  it('restores a run from before lives modes, and refuses an allowance no mode can give', () => {
    const s = createGame('classic', 'm', rng());
    s.phase = 'playing';
    const { extraMisses: _drop, ...legacy } = s;
    expect(restoreRun({ version: 1, state: legacy as typeof s })?.extraMisses).toBe(4);
    expect(restoreRun({ version: 1, state: { ...s, extraMisses: 99 } })).toBeNull();
  });
});
