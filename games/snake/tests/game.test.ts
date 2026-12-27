import { describe, expect, it } from 'vitest';
import { createRng } from '@halo/game-utils';
import { CONFIG } from '../src/config';
import { createGame, step, stepMsFor, tickBonus, turn, type GameState } from '../src/logic/game';
import { restoreRun, serializeRun } from '../src/logic/persistence';

const rng = (s: string) => createRng(s);
const fresh = (mode = 'classic', seed = 's'): GameState =>
  createGame(mode, seed, { cols: CONFIG.cols, rows: 20 }, rng);
const run = (s: GameState, n: number): GameState => {
  let cur = s;
  for (let i = 0; i < n; i += 1) cur = step(cur, rng).state;
  return cur;
};

describe('movement', () => {
  it('starts three long heading right and moves one cell per step', () => {
    const s = fresh();
    expect(s.snake).toHaveLength(CONFIG.startLength);
    const next = step(s, rng).state;
    expect(next.snake[0]).toEqual({ x: (s.snake[0]?.x ?? 0) + 1, y: s.snake[0]?.y });
    expect(next.snake).toHaveLength(CONFIG.startLength);
  });

  it('queues turns, refuses reversals and repeats, and takes them in order', () => {
    let s = fresh();
    s = turn(s, 'left');
    expect(s.queue).toEqual([]);
    s = turn(turn(turn(s, 'down'), 'down'), 'left');
    expect(s.queue).toEqual(['down', 'left']);
    expect(turn(s, 'up').queue).toEqual(['down', 'left']);
    s = step(s, rng).state;
    expect(s.dir).toBe('down');
    s = step(s, rng).state;
    expect(s.dir).toBe('left');
  });
});

describe('rules', () => {
  it('dies on a wall in classic but passes through in portal', () => {
    const wall = run(fresh('classic'), 40);
    expect(wall.alive).toBe(false);
    expect(wall.deathReason).toBe('wall');
    let portal = fresh('portal');
    portal = { ...portal, food: { x: 0, y: 0 } };
    portal = run(portal, 40);
    expect(portal.alive).toBe(true);
    expect(portal.snake.every((c) => c.x >= 0 && c.x < CONFIG.cols)).toBe(true);
  });

  it('grows, scores and moves the food when it eats', () => {
    let s = fresh();
    const head = s.snake[0] as { x: number; y: number };
    s = { ...s, food: { x: head.x + 1, y: head.y } };
    const out = step(s, rng);
    expect(out.events.some((e) => e.type === 'eat')).toBe(true);
    expect(out.state.snake).toHaveLength(CONFIG.startLength + 1);
    expect(out.state.score).toBe(CONFIG.foodPoints);
    expect(out.state.food).not.toEqual(s.food);
    expect(out.state.snake.some((c) => c.x === out.state.food.x && c.y === out.state.food.y)).toBe(
      false,
    );
  });

  it('dies when it runs into itself, but may follow its own tail', () => {
    const coil: GameState = {
      ...fresh(),
      snake: [
        { x: 5, y: 5 },
        { x: 5, y: 6 },
        { x: 6, y: 6 },
        { x: 6, y: 5 },
        { x: 6, y: 4 },
        { x: 5, y: 4 },
      ],
      dir: 'up',
      food: { x: 0, y: 0 },
    };
    const hit = step(turn(coil, 'right'), rng);
    expect(hit.state.alive).toBe(false);
    expect(hit.state.deathReason).toBe('self');
    const loop: GameState = {
      ...coil,
      snake: [
        { x: 5, y: 5 },
        { x: 6, y: 5 },
        { x: 6, y: 6 },
        { x: 5, y: 6 },
      ],
      dir: 'down',
      food: { x: 0, y: 0 },
    };
    expect(step(loop, rng).state.alive).toBe(true);
  });

  it('speeds up with food down to a floor, a little slower in portal mode', () => {
    expect(stepMsFor({ mode: 'classic', eaten: 0 })).toBe(CONFIG.startStepMs);
    expect(stepMsFor({ mode: 'classic', eaten: 10 })).toBeLessThan(CONFIG.startStepMs);
    expect(stepMsFor({ mode: 'classic', eaten: 999 })).toBe(CONFIG.minStepMs);
    expect(stepMsFor({ mode: 'portal', eaten: 10 })).toBeGreaterThan(
      stepMsFor({ mode: 'classic', eaten: 10 }),
    );
  });
});

describe('bonus and determinism', () => {
  function eatFive(): GameState {
    let s = fresh('classic', 'b');
    for (let i = 0; i < CONFIG.bonusEvery; i += 1) {
      const h = s.snake[0] as { x: number; y: number };
      s = {
        ...s,
        snake: [h, { x: h.x - 1, y: h.y }, { x: h.x - 2, y: h.y }],
        dir: 'right',
        queue: [],
        food: { x: h.x + 1, y: h.y },
      };
      s = step(s, rng).state;
    }
    return s;
  }

  it('spawns a timed bonus every fifth food that expires, and pays when eaten', () => {
    const s = eatFive();
    expect(s.bonus).not.toBeNull();
    expect(tickBonus(s, CONFIG.bonusMs + 1).state.bonus).toBeNull();
    const h = s.snake[0] as { x: number; y: number };
    const ate = step(
      { ...s, bonus: { x: h.x + 1, y: h.y, msLeft: 3000 }, food: { x: 0, y: 0 } },
      rng,
    );
    expect(ate.state.score).toBe(s.score + CONFIG.bonusPoints);
    expect(ate.state.bonus).toBeNull();
  });

  it('drops the same food for the same seed and different food for another', () => {
    expect(fresh('daily', 'x').food).toEqual(fresh('daily', 'x').food);
    const foods = new Set(
      ['a', 'b', 'c', 'd', 'e'].map((k) => JSON.stringify(fresh('daily', k).food)),
    );
    expect(foods.size).toBeGreaterThan(1);
  });

  it('saves and restores a live run and rejects corrupt or finished ones', () => {
    const s = run(fresh(), 3);
    expect(restoreRun(serializeRun(s))).toEqual(s);
    expect(restoreRun({ version: 1, state: { ...s, snake: [] } })).toBeNull();
    expect(restoreRun({ version: 1, state: { ...s, snake: [{ x: 99, y: 0 }] } })).toBeNull();
    expect(restoreRun({ version: 1, state: { ...s, alive: false } })).toBeNull();
    expect(restoreRun(null)).toBeNull();
  });
});
