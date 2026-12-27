import { CONFIG } from '../config';
import type { Player } from './types';

export function jump(p: Player): void {
  p.vy = CONFIG.jumpImpulse;
}

export function updatePlayerPhysics(p: Player, dtFactor: number): void {
  p.vy += CONFIG.gravity * dtFactor;
  if (p.vy > CONFIG.maxFallSpeed) {
    p.vy = CONFIG.maxFallSpeed;
  }
  p.y += p.vy * dtFactor;
}

export function updateCamera(currentCamY: number, playerY: number, viewH: number): number {
  const targetCamY = playerY - viewH * 0.58;
  if (targetCamY < currentCamY) {
    return currentCamY + (targetCamY - currentCamY) * 0.12;
  }
  return currentCamY;
}

export function isPlayerOutOfBounds(playerY: number, camY: number, viewH: number): boolean {
  return playerY > camY + viewH + 40;
}
