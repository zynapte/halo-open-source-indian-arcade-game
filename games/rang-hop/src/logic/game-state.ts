import type { Rng } from '@halo/game-sdk';
import { CONFIG } from '../config';
import { createObstacle, generateInitialObstacles } from './generator';
import { checkStarPickup, checkSwitcherPickup, isObstacleColliding } from './obstacles';
import { isPlayerOutOfBounds, jump, updateCamera, updatePlayerPhysics } from './physics';
import type { ColorIndex, DashState, StepEvents } from './types';

export function createInitialState(rng: Rng): DashState {
  const initialColor = (Math.floor(rng.next() * 4) % 4) as ColorIndex;
  const initialPlayerY = 0;
  const obstacles = generateInitialObstacles(5, rng);

  return {
    player: {
      x: CONFIG.worldWidth / 2,
      y: initialPlayerY,
      vy: 0,
      color: initialColor,
      alive: true,
    },
    obstacles,
    score: 0,
    starsCollected: 0,
    highestY: 0,
    cameraY: -350,
    gameOver: false,
    hasStarted: false,
    nextObstacleIndex: 6,
  };
}

export function pickNewColor(current: ColorIndex, rng: Rng): ColorIndex {
  const diff = 1 + Math.floor(rng.next() * 3);
  return ((current + diff) % 4) as ColorIndex;
}

function updateObstacles(state: DashState, dtFactor: number, rng: Rng): void {
  for (const o of state.obstacles) {
    o.angle += o.rotSpeed * dtFactor;
    if (o.type === 'bars' && o.barSpeed !== undefined && o.barOffset !== undefined) {
      o.barOffset += o.barSpeed * dtFactor;
      const maxOffset = o.radius * 0.8;
      if (Math.abs(o.barOffset) > maxOffset) {
        o.barSpeed = -o.barSpeed;
      }
    }
  }

  const topObstacleY = state.obstacles[state.obstacles.length - 1]?.y ?? 0;
  if (state.cameraY < topObstacleY + 800) {
    state.obstacles.push(createObstacle(state.nextObstacleIndex++, rng));
  }

  state.obstacles = state.obstacles.filter((o) => o.y < state.cameraY + 1200);
}

export interface StepInput {
  wantsJump: boolean;
  dtMs: number;
  viewH: number;
}

function checkObstacleCollisions(state: DashState, events: StepEvents): boolean {
  for (const o of state.obstacles) {
    if (Math.abs(o.y - state.player.y) > o.radius * 2) continue;
    if (isObstacleColliding(state.player, o, CONFIG.playerRadius)) {
      state.player.alive = false;
      state.gameOver = true;
      events.shattered = true;
      return true;
    }
    if (checkStarPickup(state.player, o, CONFIG.playerRadius, CONFIG.starRadius)) {
      o.passedStar = true;
      state.starsCollected++;
      state.score += CONFIG.starScore;
      events.starCollected = true;
    }
  }
  return false;
}

function checkObstacleSwitchers(state: DashState, events: StepEvents, rng: Rng): void {
  for (const o of state.obstacles) {
    if (Math.abs(o.switcherY - state.player.y) > CONFIG.switcherRadius * 2) continue;
    if (checkSwitcherPickup(state.player, o, CONFIG.playerRadius, CONFIG.switcherRadius)) {
      o.passedSwitcher = true;
      const nextColor = pickNewColor(state.player.color, rng);
      state.player.color = nextColor;
      events.colorSwitched = true;
      events.newColor = nextColor;
    }
  }
}

export function stepGameState(state: DashState, input: StepInput, rng: Rng): StepEvents {
  const events: StepEvents = {
    jumped: false,
    starCollected: false,
    colorSwitched: false,
    shattered: false,
  };
  if (state.gameOver) return events;

  if (input.wantsJump) {
    jump(state.player);
    events.jumped = true;
    state.hasStarted = true;
  }
  if (!state.hasStarted) {
    state.cameraY = -input.viewH * 0.7;
    return events;
  }

  const dtFactor = Math.min(2.5, input.dtMs / 16.667);
  updatePlayerPhysics(state.player, dtFactor);
  updateObstacles(state, dtFactor, rng);
  state.cameraY = updateCamera(state.cameraY, state.player.y, input.viewH);

  if (isPlayerOutOfBounds(state.player.y, state.cameraY, input.viewH)) {
    state.player.alive = false;
    state.gameOver = true;
    events.shattered = true;
    return events;
  }
  if (checkObstacleCollisions(state, events)) return events;
  checkObstacleSwitchers(state, events, rng);

  const climbHeight = Math.max(0, -state.player.y);
  const distScore = Math.floor(climbHeight * CONFIG.climbScorePerPx);
  state.score = Math.max(state.score, state.starsCollected * CONFIG.starScore + distScore);
  return events;
}
