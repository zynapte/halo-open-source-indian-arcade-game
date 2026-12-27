import { CONFIG } from '../config';
import type { Ball, GameState, PowerupKind } from './types';

let nextBallId = 100;

function spawnMultiBalls(state: GameState): void {
  const source = state.balls[0];
  const sx = source ? source.x : state.paddle.x + state.paddle.w / 2;
  const sy = source ? source.y : state.paddle.y - 12;
  const baseSpeed = source ? Math.hypot(source.vx, source.vy) : CONFIG.ball.baseSpeed;

  const b1: Ball = {
    id: nextBallId++,
    x: sx,
    y: sy,
    vx: -baseSpeed * 0.5,
    vy: -baseSpeed * 0.86,
    radius: CONFIG.ball.radius,
    fireball: state.activeEffects.fireballMs > 0,
    attached: false,
    offsetX: 0,
  };
  const b2: Ball = {
    id: nextBallId++,
    x: sx,
    y: sy,
    vx: baseSpeed * 0.5,
    vy: -baseSpeed * 0.86,
    radius: CONFIG.ball.radius,
    fireball: state.activeEffects.fireballMs > 0,
    attached: false,
    offsetX: 0,
  };
  state.balls.push(b1, b2);
}

export function applyPowerup(kind: PowerupKind, state: GameState): void {
  state.stats.powerupsTaken += 1;
  state.score += 200;

  if (kind === 'multiball') {
    spawnMultiBalls(state);
  } else if (kind === 'laser') {
    state.activeEffects.laserMs = CONFIG.laser.durationMs;
  } else if (kind === 'wide') {
    state.activeEffects.wideMs = CONFIG.powerup.wideDurationMs;
    state.paddle.w = CONFIG.paddle.wideWidth;
  } else if (kind === 'fireball') {
    state.activeEffects.fireballMs = CONFIG.ball.fireballDurationMs;
    state.balls.forEach((b) => (b.fireball = true));
  } else if (kind === 'shield') {
    state.activeEffects.shield = true;
  } else if (kind === 'slow') {
    state.activeEffects.slowMs = CONFIG.powerup.slowDurationMs;
  } else if (kind === 'life') {
    state.lives = Math.min(state.lives + 1, state.maxLives);
  }
}

export function updateEffects(state: GameState, dtMs: number): void {
  const fx = state.activeEffects;
  if (fx.wideMs > 0) {
    fx.wideMs -= dtMs;
    if (fx.wideMs <= 0) state.paddle.w = CONFIG.paddle.baseWidth;
  }
  if (fx.fireballMs > 0) {
    fx.fireballMs -= dtMs;
    if (fx.fireballMs <= 0) state.balls.forEach((b) => (b.fireball = false));
  }
  if (fx.laserMs > 0) fx.laserMs -= dtMs;
  if (fx.slowMs > 0) fx.slowMs -= dtMs;
}
