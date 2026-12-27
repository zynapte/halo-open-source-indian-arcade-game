import { motionReduced } from '@halo/game-utils';
import type { Point } from '@halo/game-utils';
import type { Rng } from '@halo/game-sdk';
import { CONFIG, getLevelSettings } from '../config';
import { generateNumber } from './primes';
import type { GameState, TargetKind } from './types';

let nextId = 1;

/** After a resume, keep new ids above the ones still in the air. */
export function reserveIds(state: GameState): void {
  for (const target of state.targets) nextId = Math.max(nextId, target.id + 1);
}

export function addFloatingText(state: GameState, text: string, pos: Point, color: string): void {
  state.floatingTexts.push({
    id: nextId++,
    text,
    x: pos.x,
    y: pos.y,
    vy: -60,
    color,
    alpha: 1,
    scale: 1,
    lifespanMs: 1200,
    ageMs: 0,
  });
}

export function addSplashParticles(
  state: GameState,
  pos: Point,
  color: string,
  count: number,
): void {
  if (motionReduced()) return;
  for (let i = 0; i < count; i += 1) {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
    const speed = 120 + Math.random() * 220;
    state.particles.push({
      x: pos.x,
      y: pos.y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      color,
      radius: 2.5 + Math.random() * 3.5,
      alpha: 1,
      lifespanMs: 400 + Math.random() * 350,
      ageMs: 0,
    });
  }
}

export function addWallSplatter(state: GameState, pos: Point, color: string, rng: Rng): void {
  const points: Point[] = [];
  const numBlobs = rng.int(5, 8);
  for (let i = 0; i < numBlobs; i += 1) {
    const angle = (Math.PI * 2 * i) / numBlobs;
    const r = rng.int(16, 38);
    points.push({ x: Math.cos(angle) * r, y: Math.sin(angle) * r });
  }

  state.splatters.push({
    x: pos.x,
    y: pos.y,
    radius: 36,
    color,
    alpha: 0.85,
    points,
    lifespanMs: 3200,
    ageMs: 0,
  });
}

function pickKind(
  state: GameState,
  bombChance: number,
  specialChance: number,
  rng: Rng,
): TargetKind {
  if (state.frenzyMs > 0) return 'number';
  if (state.level <= 3) return 'number';
  if (rng.chance(bombChance)) return 'bomb';
  if (rng.chance(specialChance)) {
    const r = rng.next();
    if (r < 0.35) return 'freeze';
    if (r < 0.7) return 'frenzy';
    return 'shield';
  }
  return 'number';
}

function spawnTarget(
  state: GameState,
  viewDim: { w: number; bottom: number },
  slot: { index: number; count: number },
  rng: Rng,
): void {
  const settings = getLevelSettings(state.level);
  const kind = pickKind(state, settings.bombChance, settings.specialChance, rng);
  const forcePrime = state.frenzyMs > 0 ? 'prime' : undefined;
  const num = generateNumber(state.level, rng, forcePrime);

  const spread = (slot.index + 0.5) / slot.count;
  const x = viewDim.w * (0.2 + spread * 0.6) + rng.int(-20, 20);
  const y = viewDim.bottom + 30;
  const vy = -rng.int(settings.throwVyMin, settings.throwVyMax);
  const toCenter = viewDim.w / 2 - x;
  const vx = (toCenter / viewDim.w) * rng.int(60, CONFIG.throwVxRange);

  state.targets.push({
    id: nextId++,
    value: kind === 'number' ? num.value : 0,
    kind,
    isPrime: kind === 'number' ? num.isPrime : false,
    isGolden: kind === 'number' ? num.isGolden : false,
    x,
    y,
    vx,
    vy,
    radius: CONFIG.targetRadius,
    rotation: rng.next() * Math.PI * 2,
    vRot: (rng.next() * 2 - 1) * CONFIG.spinMax,
    sliced: false,
    sliceAngle: 0,
    halves: null,
    peaked: false,
    penalized: false,
    gravity: settings.gravity,
  });
}

export function spawnWave(
  state: GameState,
  viewDim: { w: number; bottom: number },
  rng: Rng,
): void {
  state.wave += 1;
  const settings = getLevelSettings(state.level);
  const count =
    state.frenzyMs > 0 ? rng.int(3, 5) : rng.int(settings.minTargets, settings.maxTargets);

  for (let i = 0; i < count; i += 1) {
    spawnTarget(state, viewDim, { index: i, count }, rng);
  }

  const baseInterval = state.frenzyMs > 0 ? 800 : settings.waveIntervalMs;
  state.nextWaveMs = baseInterval + rng.int(-150, 150);
}
