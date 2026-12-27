import { CONFIG } from '../config';
import type { Rng } from '@halo/game-sdk';

export interface BallState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  colorIndex: number;
}

export interface SandboxState {
  score: number;
  elapsedMs: number;
  ball: BallState;
  seenHint: boolean;
}

export function initSandboxState(
  width: number,
  height: number,
  rng: Rng,
  seenHint = false,
): SandboxState {
  const angle = rng.next() * Math.PI * 2;
  const speed = CONFIG.baseSpeed;

  return {
    score: 0,
    elapsedMs: 0,
    ball: {
      x: width / 2,
      y: height / 2,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      colorIndex: 0,
    },
    seenHint,
  };
}

export function updateSandboxState(
  state: SandboxState,
  dtMs: number,
  width: number,
  height: number,
): SandboxState {
  const dtSec = dtMs / 1000;
  const { colorIndex } = state.ball;
  let { x, y, vx, vy } = state.ball;
  const radius = CONFIG.ballRadius;

  x += vx * dtSec;
  y += vy * dtSec;

  if (x - radius <= 0) {
    x = radius;
    vx = Math.abs(vx);
  } else if (x + radius >= width) {
    x = width - radius;
    vx = -Math.abs(vx);
  }

  if (y - radius <= 0) {
    y = radius;
    vy = Math.abs(vy);
  } else if (y + radius >= height) {
    y = height - radius;
    vy = -Math.abs(vy);
  }

  return {
    ...state,
    elapsedMs: state.elapsedMs + dtMs,
    ball: { x, y, vx, vy, colorIndex },
  };
}

export function isGameOver(state: SandboxState): boolean {
  return state.score >= CONFIG.maxScore || state.elapsedMs >= CONFIG.maxDurationMs;
}
