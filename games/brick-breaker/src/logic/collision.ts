import type { Ball, Brick, Laser, Paddle, PowerupDrop } from './types';

export interface HitResult {
  hit: boolean;
  normalX: number;
  normalY: number;
}

export interface RectLike {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function checkBallRect(ball: Ball, r: RectLike): HitResult {
  const closestX = Math.max(r.x, Math.min(ball.x, r.x + r.w));
  const closestY = Math.max(r.y, Math.min(ball.y, r.y + r.h));
  const dx = ball.x - closestX;
  const dy = ball.y - closestY;
  const distSq = dx * dx + dy * dy;

  if (distSq > ball.radius * ball.radius) {
    return { hit: false, normalX: 0, normalY: 0 };
  }

  if (Math.abs(dx) > Math.abs(dy)) {
    return { hit: true, normalX: dx > 0 ? 1 : -1, normalY: 0 };
  }
  return { hit: true, normalX: 0, normalY: dy > 0 ? 1 : -1 };
}

export function deflectBallFromPaddle(ball: Ball, paddle: Paddle): void {
  const halfW = paddle.w / 2;
  const centerDiff = ball.x - (paddle.x + halfW);
  const normalized = Math.max(-1, Math.min(1, centerDiff / halfW));
  const maxAngle = Math.PI * 0.36; // ~65 degrees
  const angle = normalized * maxAngle;
  const speed = Math.max(220, Math.hypot(ball.vx, ball.vy));

  ball.vx = speed * Math.sin(angle);
  ball.vy = -Math.abs(speed * Math.cos(angle));
  ball.y = paddle.y - ball.radius - 1;
}

export function checkLaserBrick(laser: Laser, brick: Brick): boolean {
  return (
    laser.x >= brick.x &&
    laser.x <= brick.x + brick.w &&
    laser.y >= brick.y &&
    laser.y <= brick.y + brick.h
  );
}

export function checkPowerupPaddle(drop: PowerupDrop, paddle: Paddle): boolean {
  return (
    drop.x >= paddle.x - 8 &&
    drop.x <= paddle.x + paddle.w + 8 &&
    drop.y >= paddle.y - 8 &&
    drop.y <= paddle.y + paddle.h + 8
  );
}
