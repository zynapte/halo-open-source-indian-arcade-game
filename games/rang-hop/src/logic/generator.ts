import type { Rng } from '@halo/game-sdk';
import { CONFIG } from '../config';
import type { Obstacle, ObstacleType } from './types';

const TYPES: ObstacleType[] = ['single-ring', 'double-ring', 'cross', 'bars'];

export function createObstacle(index: number, rng: Rng): Obstacle {
  const y = -(index * CONFIG.obstacleSpacing);
  const typeIndex = index === 1 ? 0 : Math.floor(rng.next() * TYPES.length);
  const type = TYPES[typeIndex] ?? 'single-ring';

  const dir = rng.next() > 0.5 ? 1 : -1;
  const baseSpeed = 0.025 + Math.min(0.02, index * 0.001);
  const rotSpeed = dir * (baseSpeed + rng.next() * 0.015);
  const colorOffset = Math.floor(rng.next() * 4);

  return {
    id: index,
    type,
    x: CONFIG.worldWidth / 2,
    y,
    angle: rng.next() * Math.PI * 2,
    rotSpeed,
    radius: CONFIG.ringRadius,
    thickness: CONFIG.ringThickness,
    hasStar: true,
    hasSwitcher: true,
    switcherY: y + CONFIG.obstacleSpacing * 0.5,
    passedStar: false,
    passedSwitcher: false,
    colorOffset,
    barOffset: 0,
    barSpeed: dir * (1.2 + rng.next() * 1.5),
  };
}

export function generateInitialObstacles(count: number, rng: Rng): Obstacle[] {
  const list: Obstacle[] = [];
  for (let i = 1; i <= count; i++) {
    list.push(createObstacle(i, rng));
  }
  return list;
}
