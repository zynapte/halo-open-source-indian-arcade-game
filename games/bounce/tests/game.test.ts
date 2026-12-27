import { describe, expect, it } from 'vitest';
import { createRng } from '@halo/game-utils';
import { CONFIG } from '../src/config';
import { advance, createGame, platformX, wrapDelta, type GameState } from '../src/logic/game';
import { difficulty, generateChunk, newWorld, pickKind, seedWorld } from '../src/logic/generate';

const VIEW_H = 140;
const rng = (s = 'b') => createRng(s);
const fresh = (seed = 'b'): GameState => createGame('classic', seed, rng(seed));
const run = (s: GameState, ms: number, targetX: number | null = null, seed = 'b') =>
  advance(s, { targetX, dtMs: ms, viewH: VIEW_H }, rng(seed));

describe('tower generation', () => {
  it('is identical for the same seed and different for another', () => {
    const a = fresh('x').world.platforms.map((p) => [p.x, p.y, p.kind]);
    expect(fresh('x').world.platforms.map((p) => [p.x, p.y, p.kind])).toEqual(a);
    expect(fresh('y').world.platforms.map((p) => [p.x, p.y, p.kind])).not.toEqual(a);
  });

  it('keeps every vertical gap within a single bounce, however high', () => {
    const world = newWorld();
    seedWorld(world);
    for (let i = 0; i < 40; i += 1) generateChunk(world, rng('g'));
    const apex = (CONFIG.bounce * CONFIG.bounce) / (2 * CONFIG.gravity);
    const ys = world.platforms.map((p) => p.y).sort((a, b) => a - b);
    for (let i = 1; i < ys.length; i += 1)
      expect((ys[i] ?? 0) - (ys[i - 1] ?? 0)).toBeLessThan(apex * 0.92);
    expect(
      world.platforms.every((p) => p.x - p.w / 2 >= -0.01 && p.x + p.w / 2 <= CONFIG.width + 0.01),
    ).toBe(true);
  });

  it('gets harder with height and never chains two breakable platforms', () => {
    expect(difficulty(0)).toBe(0);
    expect(difficulty(99)).toBe(1);
    expect(pickKind(0.5, 0, 'breakable')).not.toBe('breakable');
    expect(fresh().world.hazards).toHaveLength(0);
  });
});

describe('bouncing', () => {
  it('bounces off the ground platform and climbs', () => {
    const s = fresh();
    const events = run(s, 2000);
    expect(events.some((e) => e.type === 'bounce')).toBe(true);
    expect(s.bounces).toBeGreaterThan(0);
    expect(s.alive).toBe(true);
  });

  it('launches harder from a spring and breaks breakable platforms after one bounce', () => {
    const s = fresh();
    const ground = s.world.platforms[0];
    if (!ground) throw new Error('no ground');
    ground.kind = 'spring';
    s.ball.y = 8;
    s.ball.vy = -20;
    run(s, 300);
    expect(s.ball.vy).toBeGreaterThan(CONFIG.bounce);
    const b = fresh();
    const g = b.world.platforms[0];
    if (!g) throw new Error('no ground');
    g.kind = 'breakable';
    b.ball.y = 8;
    b.ball.vy = -20;
    const events = run(b, 300);
    expect(events.some((e) => e.type === 'break')).toBe(true);
    expect(g.broken).toBe(true);
  });

  it('passes up through a platform from below', () => {
    const s = fresh();
    const p = s.world.platforms[1];
    if (!p) throw new Error('no platform');
    s.ball.x = p.x;
    s.ball.y = p.y - 6;
    s.ball.vy = 40;
    const bounces = s.bounces;
    run(s, 80);
    expect(s.bounces).toBe(bounces);
  });
});

describe('rules', () => {
  it('collects coins for points and wraps around the screen edge', () => {
    const s = fresh();
    s.world.coins = [{ id: 900, x: s.ball.x, y: s.ball.y + 2, taken: false }];
    const events = run(s, 40);
    expect(events.some((e) => e.type === 'coin')).toBe(true);
    expect(s.coinsTaken).toBe(1);
    expect(s.score).toBeGreaterThanOrEqual(CONFIG.coinPoints);
    expect(wrapDelta(95, 5)).toBeCloseTo(10, 9);
    s.ball.x = 99;
    run(s, 60, 120);
    expect(s.ball.x).toBeLessThan(50);
  });

  it('ends the run on a hazard or a fall', () => {
    const hit = fresh();
    hit.world.hazards.push({
      id: 901,
      x: hit.ball.x,
      y: hit.ball.y + 1,
      baseX: hit.ball.x,
      range: 0,
      speed: 0,
      phase: 0,
    });
    const events = run(hit, 60);
    expect(hit.alive).toBe(false);
    expect(events.at(-1)?.type).toBe('die');
    const fall = fresh();
    fall.world.platforms = [];
    run(fall, 6000);
    expect(fall.alive).toBe(false);
  });

  it('moves platforms sideways within bounds', () => {
    const p = {
      id: 1,
      x: 50,
      y: 10,
      w: 20,
      kind: 'moving' as const,
      baseX: 50,
      range: 40,
      speed: 1,
      phase: 0,
      broken: false,
    };
    for (let t = 0; t < 10; t += 0.5) {
      const x = platformX(p, t);
      expect(x).toBeGreaterThanOrEqual(10);
      expect(x).toBeLessThanOrEqual(90);
    }
  });

  it('only raises the camera and scores by height plus coins', () => {
    const s = fresh();
    run(s, 4000, 50);
    const cam = s.camY;
    expect(cam).toBeGreaterThanOrEqual(0);
    run(s, 500, 50);
    expect(s.camY).toBeGreaterThanOrEqual(cam);
    expect(s.score).toBe(Math.floor(s.maxY) + s.coinsTaken * CONFIG.coinPoints);
  });
});
