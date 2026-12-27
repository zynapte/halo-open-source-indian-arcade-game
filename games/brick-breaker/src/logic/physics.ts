import { CONFIG, FIELD } from '../config';
import { checkBallRect, checkPowerupPaddle, deflectBallFromPaddle } from './collision';
import type { Ball, GameEvent, GameState, Paddle } from './types';

export function updatePaddle(paddle: Paddle, dt: number, targetX: number | null): void {
  if (targetX !== null) {
    paddle.targetX = targetX;
  }
  const diff = paddle.targetX - paddle.x;
  const maxMove = CONFIG.paddle.speed * dt;
  if (Math.abs(diff) <= maxMove) {
    paddle.x = paddle.targetX;
  } else {
    paddle.x += Math.sign(diff) * maxMove;
  }
  const minX = 12;
  const maxX = CONFIG.viewWidth - 12 - paddle.w;
  paddle.x = Math.max(minX, Math.min(maxX, paddle.x));
}

export function updateBallPosition(ball: Ball, paddle: Paddle, dt: number): void {
  if (ball.attached) {
    ball.x = paddle.x + paddle.w / 2 + ball.offsetX;
    ball.y = paddle.y - ball.radius - 1;
    return;
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
}

export function handleBallWallCollisions(
  ball: Ball,
  shield: boolean,
  events: GameEvent[],
): boolean {
  if (ball.attached) return false;
  const minX = 12 + ball.radius;
  const maxX = CONFIG.viewWidth - 12 - ball.radius;
  const minY = 36 + ball.radius;

  if (ball.x <= minX) {
    ball.x = minX;
    ball.vx = Math.abs(ball.vx);
  } else if (ball.x >= maxX) {
    ball.x = maxX;
    ball.vx = -Math.abs(ball.vx);
  }

  if (ball.y <= minY) {
    ball.y = minY;
    ball.vy = Math.abs(ball.vy);
  } else if (shield && ball.y >= FIELD.height - 24 && ball.vy > 0) {
    ball.vy = -Math.abs(ball.vy);
    events.push({ type: 'shield_bounce', x: ball.x, y: ball.y });
  }

  return ball.y > FIELD.height + 20;
}

export function checkPaddleBall(ball: Ball, paddle: Paddle, events: GameEvent[]): void {
  if (ball.attached || ball.vy <= 0) return;
  const hit = checkBallRect(ball, paddle);
  if (hit.hit) {
    deflectBallFromPaddle(ball, paddle);
    events.push({ type: 'paddle_hit', x: ball.x, y: paddle.y });
  }
}

export function updatePowerups(state: GameState, dt: number, events: GameEvent[]): void {
  const remaining = [];
  for (const drop of state.powerups) {
    drop.y += drop.vy * dt;
    if (checkPowerupPaddle(drop, state.paddle)) {
      events.push({ type: 'powerup_collected', kind: drop.kind });
    } else if (drop.y <= FIELD.height + 20) {
      remaining.push(drop);
    }
  }
  state.powerups = remaining;
}
