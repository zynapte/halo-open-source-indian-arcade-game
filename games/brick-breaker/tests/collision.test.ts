import { describe, expect, it } from 'vitest';
import {
  checkBallRect,
  checkLaserBrick,
  checkPowerupPaddle,
  deflectBallFromPaddle,
} from '../src/logic/collision';
import type { Ball, Brick, Paddle } from '../src/logic/types';

describe('collision', () => {
  it('detects ball and rect overlap', () => {
    const ball: Ball = {
      id: 1,
      x: 100,
      y: 100,
      vx: 100,
      vy: 100,
      radius: 6,
      fireball: false,
      attached: false,
      offsetX: 0,
    };
    const res = checkBallRect(ball, { x: 90, y: 90, w: 30, h: 20 });
    expect(res.hit).toBe(true);

    const miss = checkBallRect(ball, { x: 200, y: 200, w: 30, h: 20 });
    expect(miss.hit).toBe(false);
  });

  it('deflects ball from paddle with angle based on hit position', () => {
    const paddle: Paddle = { x: 100, y: 500, w: 100, h: 14, targetX: 100 };
    const ballCenter: Ball = {
      id: 1,
      x: 150, // exact center
      y: 500,
      vx: 0,
      vy: 200,
      radius: 6,
      fireball: false,
      attached: false,
      offsetX: 0,
    };
    deflectBallFromPaddle(ballCenter, paddle);
    expect(Math.abs(ballCenter.vx)).toBeLessThan(10);
    expect(ballCenter.vy).toBeLessThan(0);

    const ballRight: Ball = {
      id: 2,
      x: 190, // right side
      y: 500,
      vx: 0,
      vy: 200,
      radius: 6,
      fireball: false,
      attached: false,
      offsetX: 0,
    };
    deflectBallFromPaddle(ballRight, paddle);
    expect(ballRight.vx).toBeGreaterThan(50);
    expect(ballRight.vy).toBeLessThan(0);
  });

  it('detects laser and brick collision', () => {
    const brick: Brick = {
      id: 1,
      col: 0,
      row: 0,
      x: 50,
      y: 100,
      w: 50,
      h: 18,
      type: 'regular',
      hp: 1,
      maxHp: 1,
      color: '#FFF',
      points: 50,
    };
    expect(checkLaserBrick({ id: 1, x: 75, y: 105, vy: -500 }, brick)).toBe(true);
    expect(checkLaserBrick({ id: 2, x: 20, y: 105, vy: -500 }, brick)).toBe(false);
  });

  it('detects powerup drop and paddle pickup', () => {
    const paddle: Paddle = { x: 100, y: 500, w: 100, h: 14, targetX: 100 };
    expect(checkPowerupPaddle({ id: 1, x: 120, y: 505, vy: 100, kind: 'multiball' }, paddle)).toBe(
      true,
    );
    expect(checkPowerupPaddle({ id: 2, x: 10, y: 505, vy: 100, kind: 'multiball' }, paddle)).toBe(
      false,
    );
  });
});
