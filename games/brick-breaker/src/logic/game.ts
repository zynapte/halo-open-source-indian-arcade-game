import type { Rng } from '@halo/game-sdk';
import { CONFIG, paddleTop } from '../config';
import { handleBallBricks, handleLaserBricks } from './brick-hit';
import { buildLevel } from './levels';
import {
  checkPaddleBall,
  handleBallWallCollisions,
  updateBallPosition,
  updatePaddle,
  updatePowerups,
} from './physics';
import { applyPowerup, updateEffects } from './powerup-applier';
import type { Ball, GameEvent, GameState, Laser } from './types';

let nextLaserId = 1;

export interface PlayerInput {
  targetX: number | null;
  launchRequested: boolean;
  dtMs: number;
}

/** A daily run draws each launch and board from its own fork, so everyone gets the same ones. */
const stream = (mode: string, rng: Rng, label: string): Rng =>
  mode === 'daily' ? rng.fork(label) : rng;

/** The board for a level. The daily starts on a different one each day. */
function boardFor(mode: string, level: number, rng: Rng): ReturnType<typeof buildLevel> {
  const offset = mode === 'daily' ? rng.fork('daily-level').int(0, 5) : 0;
  return buildLevel(level + offset, stream(mode, rng, `level-${level}`));
}

export function createAttachedBall(paddleX: number, paddleW: number, paddleY: number): Ball {
  return {
    id: 1,
    x: paddleX + paddleW / 2,
    y: paddleY - CONFIG.ball.radius - 1,
    vx: 0,
    vy: 0,
    radius: CONFIG.ball.radius,
    fireball: false,
    attached: true,
    offsetX: 0,
  };
}

const NO_EFFECTS = { wideMs: 0, fireballMs: 0, laserMs: 0, slowMs: 0, shield: false };

/** `startLives` is what the lives mode gives (see `livesFor`); the life power-up can add up to two over it. */
export function createGame(
  mode: string,
  seed: string,
  rng: Rng,
  startLives: number = CONFIG.lives.starting,
): GameState {
  const levelData = boardFor(mode, 0, rng);
  const paddleX = (CONFIG.viewWidth - levelData.paddleWidth) / 2;
  const paddleY = paddleTop();

  return {
    mode,
    seed,
    score: 0,
    lives: startLives,
    maxLives: startLives + (CONFIG.lives.max - CONFIG.lives.starting),
    levelIndex: 0,
    status: 'ready',
    timeMs: 0,
    streak: 0,
    laserCooldownMs: 0,
    paddle: {
      x: paddleX,
      y: paddleY,
      w: levelData.paddleWidth,
      h: CONFIG.paddle.height,
      targetX: paddleX,
    },
    balls: [createAttachedBall(paddleX, levelData.paddleWidth, paddleY)],
    bricks: levelData.bricks,
    powerups: [],
    lasers: [],
    activeEffects: { ...NO_EFFECTS },
    stats: { bricksBroken: 0, powerupsTaken: 0, maxStreak: 0 },
  };
}

export function launchBalls(state: GameState, rng: Rng): void {
  const levelData = boardFor(state.mode, state.levelIndex, rng);
  let speed = levelData.ballSpeed;
  if (state.activeEffects.slowMs > 0) speed *= CONFIG.ball.slowSpeedFactor;

  for (const b of state.balls) {
    if (b.attached) {
      const launch = stream(state.mode, rng, `launch-${state.levelIndex}-${state.lives}`);
      const angle = (launch.next() - 0.5) * 0.5 - Math.PI / 2; // mostly upward
      b.vx = speed * Math.cos(angle);
      b.vy = speed * Math.sin(angle);
      b.attached = false;
    }
  }
  state.status = 'playing';
}

function processLasers(state: GameState, dt: number, events: GameEvent[]): void {
  if (state.activeEffects.laserMs > 0) {
    state.laserCooldownMs -= dt * 1000;
    if (state.laserCooldownMs <= 0) {
      state.laserCooldownMs = CONFIG.laser.fireIntervalMs;
      const lx1 = state.paddle.x + 8;
      const lx2 = state.paddle.x + state.paddle.w - 8;
      const ly = state.paddle.y - 4;
      const l1: Laser = { id: nextLaserId++, x: lx1, y: ly, vy: -CONFIG.laser.speed };
      const l2: Laser = { id: nextLaserId++, x: lx2, y: ly, vy: -CONFIG.laser.speed };
      state.lasers.push(l1, l2);
      events.push({ type: 'laser_fired', x1: lx1, x2: lx2, y: ly });
    }
  }
  for (const laser of state.lasers) {
    laser.y += laser.vy * dt;
  }
  handleLaserBricks(state, events);
}

/** Sets up the wall, paddle and ball for the state's level. */
export function loadBoard(state: GameState, rng: Rng): void {
  const nextData = boardFor(state.mode, state.levelIndex, rng);
  state.bricks = nextData.bricks;
  state.paddle.w = nextData.paddleWidth;
  state.paddle.x = (CONFIG.viewWidth - nextData.paddleWidth) / 2;
  state.paddle.targetX = state.paddle.x;
  state.balls = [createAttachedBall(state.paddle.x, nextData.paddleWidth, state.paddle.y)];
  state.powerups = [];
  state.lasers = [];
}

function checkLevelCompletion(state: GameState, rng: Rng, events: GameEvent[]): void {
  const remaining = state.bricks.filter((b) => b.hp > 0 && b.type !== 'metal');
  if (remaining.length === 0) {
    state.levelIndex += 1;
    const bonus = 1000 * state.levelIndex;
    state.score += bonus;
    events.push({ type: 'level_cleared', level: state.levelIndex, bonus });

    loadBoard(state, rng);
    state.streak = 0;
    state.status = 'ready';
  }
}

function handleBallsStep(state: GameState, dt: number, events: GameEvent[]): void {
  const surviving: Ball[] = [];
  for (const ball of state.balls) {
    updateBallPosition(ball, state.paddle, dt);
    const lost = handleBallWallCollisions(ball, state.activeEffects.shield, events);
    checkPaddleBall(ball, state.paddle, events);
    handleBallBricks(ball, state, events);
    if (!lost) surviving.push(ball);
  }
  state.balls = surviving;

  if (state.balls.length === 0) {
    state.lives -= 1;
    state.streak = 0;
    state.activeEffects.fireballMs = 0;
    events.push({ type: 'ball_lost', livesRemaining: state.lives });

    if (state.lives <= 0) {
      state.status = 'game_over';
      events.push({ type: 'game_over', score: state.score });
    } else {
      state.balls = [createAttachedBall(state.paddle.x, state.paddle.w, state.paddle.y)];
      state.status = 'ready';
    }
  }
}

export function advance(state: GameState, input: PlayerInput, rng: Rng): GameEvent[] {
  const events: GameEvent[] = [];
  const dt = Math.min(input.dtMs / 1000, 0.05);
  state.timeMs += input.dtMs;

  updatePaddle(state.paddle, dt, input.targetX);
  updateEffects(state, input.dtMs);

  if (state.status === 'ready' && input.launchRequested) {
    launchBalls(state, rng);
  }
  if (state.status !== 'playing') return events;

  processLasers(state, dt, events);
  updatePowerups(state, dt, events);
  handleBallsStep(state, dt, events);

  for (const ev of events) {
    if (ev.type === 'powerup_collected') {
      applyPowerup(ev.kind, state);
    }
  }

  checkLevelCompletion(state, rng, events);
  return events;
}
