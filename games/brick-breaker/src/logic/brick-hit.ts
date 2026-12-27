import { CONFIG } from '../config';
import { checkBallRect, checkLaserBrick } from './collision';
import type { Ball, Brick, GameEvent, GameState, Laser } from './types';

let nextDropId = 1;
const BLAST_RADIUS = 68;

function detonateNeighbors(
  curr: Brick,
  state: GameState,
  ctx: { detonated: Set<number>; queue: Brick[]; events: GameEvent[] },
): void {
  for (const b of state.bricks) {
    if (ctx.detonated.has(b.id) || b.type === 'metal') continue;
    const dx = b.x + b.w / 2 - (curr.x + curr.w / 2);
    const dy = b.y + b.h / 2 - (curr.y + curr.h / 2);
    if (dx * dx + dy * dy <= BLAST_RADIUS * BLAST_RADIUS) {
      ctx.detonated.add(b.id);
      b.hp = 0;
      state.score += b.points;
      ctx.events.push({ type: 'brick_broken', brick: b, points: b.points });
      if (b.type === 'bomb') ctx.queue.push(b);
    }
  }
}

export function detonateBomb(center: Brick, state: GameState, events: GameEvent[]): void {
  const queue: Brick[] = [center];
  const detonated = new Set<number>([center.id]);
  const ctx = { detonated, queue, events };

  while (queue.length > 0) {
    const curr = queue.shift();
    if (!curr) break;

    events.push({
      type: 'bomb_detonated',
      x: curr.x + curr.w / 2,
      y: curr.y + curr.h / 2,
      radius: BLAST_RADIUS,
    });
    detonateNeighbors(curr, state, ctx);
  }
}

export function damageBrick(b: Brick, state: GameState, events: GameEvent[]): void {
  if (b.type === 'metal') {
    events.push({ type: 'metal_hit', x: b.x + b.w / 2, y: b.y + b.h / 2 });
    return;
  }
  b.hp -= 1;
  state.streak += 1;
  state.stats.maxStreak = Math.max(state.stats.maxStreak, state.streak);

  if (b.hp <= 0) {
    if (b.type === 'bomb') {
      detonateBomb(b, state, events);
      return;
    }
    state.score += b.points;
    state.stats.bricksBroken += 1;
    events.push({ type: 'brick_broken', brick: b, points: b.points });

    if (b.powerup) {
      const drop = {
        id: nextDropId++,
        x: b.x + b.w / 2,
        y: b.y + b.h / 2,
        vy: CONFIG.powerup.fallSpeed,
        kind: b.powerup,
      };
      state.powerups.push(drop);
      events.push({ type: 'powerup_spawned', drop });
    }
  } else {
    events.push({ type: 'brick_hit', brick: b, streak: state.streak });
  }
}

export function handleBallBricks(ball: Ball, state: GameState, events: GameEvent[]): void {
  if (ball.attached) return;
  for (const b of state.bricks) {
    if (b.hp <= 0) continue;
    const res = checkBallRect(ball, b);
    if (!res.hit) continue;

    if (!ball.fireball) {
      if (res.normalX !== 0) ball.vx = -ball.vx;
      if (res.normalY !== 0) ball.vy = -ball.vy;
    }
    damageBrick(b, state, events);
    if (!ball.fireball) break;
  }
}

export function handleLaserBricks(state: GameState, events: GameEvent[]): void {
  const activeLasers: Laser[] = [];
  for (const laser of state.lasers) {
    let consumed = false;
    for (const brick of state.bricks) {
      if (brick.hp <= 0) continue;
      if (checkLaserBrick(laser, brick)) {
        damageBrick(brick, state, events);
        consumed = true;
        break;
      }
    }
    if (!consumed && laser.y > 0) activeLasers.push(laser);
  }
  state.lasers = activeLasers;
}
