import { describe, expect, it } from 'vitest';
import { createRng } from '@halo/game-utils';
import { CONFIG } from '../src/config';
import {
  advance,
  comboFor,
  createGame,
  fallSpeed,
  goalFor,
  hammerChance,
  spawnGap,
} from '../src/logic/game';
import type { GameState, ItemKind } from '../src/logic/types';

const GROUND = 150;
const rng = (s = 'o') => createRng(s);
const fresh = (): GameState => createGame('classic');
const step = (s: GameState, ms = 16, targetX: number | null = null) =>
  advance(s, { targetX, dtMs: ms, groundY: GROUND }, rng());

/** Puts one item right over the bank's mouth so the next frame catches it. */
function drop(s: GameState, kind: ItemKind, dx = 0): void {
  s.spawnIn = 1e9;
  s.items.push({ id: s.nextId, x: s.pigX + dx, y: GROUND - CONFIG.pig.h, vy: 10, kind });
  s.nextId += 1;
}

describe('the rain', () => {
  it('is identical for the same seed and different for another', () => {
    const rain = (seed: string) => {
      const s = fresh();
      const r = createRng(seed);
      for (let i = 0; i < 400; i += 1) advance(s, { targetX: null, dtMs: 16, groundY: 1e6 }, r);
      return s.items.map((it) => [Math.round(it.x), it.kind]);
    };
    expect(rain('a')).toEqual(rain('a'));
    expect(rain('a')).not.toEqual(rain('b'));
  });

  it('gets faster and meaner with every level, but stays within its limits', () => {
    expect(fallSpeed(5)).toBeGreaterThan(fallSpeed(1));
    expect(spawnGap(5)).toBeLessThan(spawnGap(1));
    expect(hammerChance(5)).toBeGreaterThan(hammerChance(1));
    expect(fallSpeed(999)).toBe(CONFIG.fall.max);
    expect(spawnGap(999)).toBe(CONFIG.spawn.min);
    expect(hammerChance(999)).toBe(CONFIG.hammer.max);
  });
});

describe('catching', () => {
  it('pays the coin value and fills the bank', () => {
    const s = fresh();
    drop(s, 'silver');
    const events = step(s);
    expect(events[0]).toMatchObject({
      type: 'catch',
      kind: 'silver',
      points: CONFIG.points.silver,
    });
    expect(s.score).toBe(CONFIG.points.silver);
    expect(s.savings).toBe(CONFIG.points.silver);
  });

  it('raises the multiplier every few coins in a row and caps it', () => {
    expect(comboFor(0)).toBe(1);
    expect(comboFor(CONFIG.comboEvery)).toBe(2);
    expect(comboFor(999)).toBe(CONFIG.maxCombo);
  });

  it('a coin that hits the ground costs the streak but never a crack', () => {
    const s = fresh();
    s.streak = 7;
    s.combo = 2;
    s.spawnIn = 1e9;
    s.items.push({ id: 1, x: 5, y: GROUND, vy: 10, kind: 'copper' });
    const events = step(s);
    expect(events[0]?.type).toBe('miss');
    expect(s.streak).toBe(0);
    expect(s.combo).toBe(1);
    expect(s.lives).toBe(CONFIG.lives);
  });
});

describe('hammers', () => {
  it('crack the bank and break the streak', () => {
    const s = fresh();
    s.streak = 9;
    drop(s, 'hammer');
    const events = step(s);
    expect(events[0]).toMatchObject({ type: 'crack', lives: CONFIG.lives - 1 });
    expect(s.streak).toBe(0);
  });

  it('end the run after the last crack, and nothing moves afterwards', () => {
    const s = fresh();
    s.lives = 1;
    drop(s, 'hammer');
    const events = step(s);
    expect(events.map((e) => e.type)).toEqual(['crack', 'over']);
    expect(s.alive).toBe(false);
    expect(step(s)).toEqual([]);
  });

  it('are harmless when they miss the bank', () => {
    const s = fresh();
    s.spawnIn = 1e9;
    s.items.push({ id: 1, x: 3, y: GROUND, vy: 10, kind: 'hammer' });
    step(s);
    expect(s.lives).toBe(CONFIG.lives);
    expect(s.items).toHaveLength(0);
  });
});

describe('levels', () => {
  it('filling the bank levels up with a bonus, heals one crack and keeps the overflow', () => {
    const s = fresh();
    s.lives = 2;
    s.savings = s.goal - 1;
    drop(s, 'silver');
    const events = step(s);
    expect(events.some((e) => e.type === 'level')).toBe(true);
    expect(s.level).toBe(2);
    expect(s.goal).toBe(goalFor(2));
    expect(s.lives).toBe(3);
    expect(s.savings).toBe(CONFIG.points.silver - 1);
    expect(s.score).toBeGreaterThanOrEqual(CONFIG.levelBonus);
  });

  it('never heals past the maximum', () => {
    const s = fresh();
    s.savings = s.goal - 1;
    drop(s, 'copper');
    step(s);
    expect(s.lives).toBe(CONFIG.lives);
  });
});

describe('the bank', () => {
  it('follows the finger but stays on screen', () => {
    const s = fresh();
    for (let i = 0; i < 120; i += 1) step(s, 16, 9999);
    expect(s.pigX).toBeCloseTo(CONFIG.width - CONFIG.pig.w / 2, 1);
    for (let i = 0; i < 120; i += 1) step(s, 16, -9999);
    expect(s.pigX).toBeCloseTo(CONFIG.pig.w / 2, 1);
  });

  it('cannot teleport: its speed is capped', () => {
    const s = fresh();
    const before = s.pigX;
    step(s, 16, 0);
    expect(Math.abs(s.pigX - before)).toBeLessThanOrEqual((CONFIG.pig.maxSpeed * 16) / 1000 + 1e-9);
  });
});

describe('lives modes', () => {
  const levelUp = (maxLives: number, lives: number): GameState => {
    const s = createGame('classic', maxLives);
    s.lives = lives;
    s.savings = s.goal - 1;
    drop(s, 'silver');
    step(s);
    return s;
  };

  it('starts with the lives of the mode', () => {
    expect(createGame('classic', 1).lives).toBe(1);
    expect(createGame('classic', 5).maxLives).toBe(5);
  });
  it('heals one life on a level-up but never past the mode maximum', () => {
    expect(levelUp(5, 3).lives).toBe(4);
    expect(levelUp(5, 5).lives).toBe(5);
    expect(levelUp(1, 1).lives).toBe(1);
  });
});
