import { createRng } from '@halo/game-utils';
import { describe, expect, it } from 'vitest';
import { CONFIG } from '../src/config';
import { buildLevel } from '../src/logic/levels';
import { buildWall, reachable } from '../src/logic/wall';

describe('levels', () => {
  it('progressively increases ball speed and challenge from easy to hard', () => {
    const rng = createRng('test-levels-escalation');
    const l1 = buildLevel(0, rng);
    const l2 = buildLevel(1, rng);
    const l3 = buildLevel(2, rng);
    const l4 = buildLevel(3, rng);
    const l5 = buildLevel(4, rng);
    const l6 = buildLevel(5, rng);

    expect(l1.ballSpeed).toBeLessThan(l2.ballSpeed);
    expect(l2.ballSpeed).toBeLessThan(l3.ballSpeed);
    expect(l3.ballSpeed).toBeLessThan(l4.ballSpeed);
    expect(l4.ballSpeed).toBeLessThan(l5.ballSpeed);
    expect(l5.ballSpeed).toBeLessThan(l6.ballSpeed);

    // Paddle width becomes narrower or tighter
    expect(l1.paddleWidth).toBeGreaterThan(l6.paddleWidth);
  });

  it('generates bricks with valid positions and types', () => {
    const rng = createRng('test-levels-bricks');
    const level = buildLevel(0, rng);
    expect(level.bricks.length).toBeGreaterThan(0);
    level.bricks.forEach((b) => {
      expect(b.x).toBeGreaterThanOrEqual(0);
      expect(b.y).toBeGreaterThanOrEqual(0);
      expect(b.w).toBeGreaterThan(0);
      expect(b.h).toBeGreaterThan(0);
      expect(b.hp).toBeGreaterThanOrEqual(1);
    });
  });

  it('stays playable far up the ladder', () => {
    const high = buildLevel(200, createRng('high'));
    expect(high.ballSpeed).toBe(CONFIG.ball.maxSpeed);
    expect(high.paddleWidth).toBe(72);
  });
});

describe('random walls', () => {
  const levels = [0, 1, 4, 9, 29, 49, 99];
  const seeds = ['a', 'b', 'c', 'd', 'e'];

  it('fit the grid and never seal a breakable brick behind metal', () => {
    for (const level of levels) {
      for (const seed of seeds) {
        const rows = buildWall(level, createRng(seed + level));
        const open = reachable(rows);
        rows.forEach((row, r) => {
          expect(row).toHaveLength(CONFIG.grid.cols);
          [...row].forEach((v, c) => {
            if (v !== '.' && v !== 'X') expect(open.has(`${r},${c}`)).toBe(true);
          });
        });
      }
    }
  });

  it('differ between runs and get denser with level', () => {
    expect(buildWall(5, createRng('a'))).not.toEqual(buildWall(5, createRng('b')));
    const bricks = (level: number): number =>
      seeds.reduce((sum, s) => sum + buildLevel(level, createRng(s)).bricks.length, 0);
    expect(bricks(30)).toBeGreaterThan(bricks(0));
  });
});
