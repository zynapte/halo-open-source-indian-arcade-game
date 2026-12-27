import { lerp } from '@halo/game-utils';
import type { Rng } from '@halo/game-sdk';
import { CONFIG } from '../config';
import type { Hazard, PlatformKind, World } from './types';

/** 0 at the start, 1 once the tower is fully hard. */
export const difficulty = (chunk: number): number => Math.min(1, chunk / CONFIG.difficultyChunks);

export function pickKind(roll: number, d: number, previous: PlatformKind): PlatformKind {
  const moving = 0.12 + 0.25 * d;
  const breakable = previous === 'breakable' ? 0 : 0.08 + 0.2 * d;
  const spring = 0.06;
  if (roll < spring) return 'spring';
  if (roll < spring + moving) return 'moving';
  if (roll < spring + moving + breakable) return 'breakable';
  return 'normal';
}

export function newWorld(): World {
  return { platforms: [], coins: [], hazards: [], topY: 0, chunks: 0, nextId: 1 };
}

/** The ground platform the ball starts on. */
export function seedWorld(world: World): void {
  const w = CONFIG.width;
  world.platforms.push({
    id: world.nextId++,
    x: w / 2,
    y: 0,
    w: 40,
    kind: 'normal',
    baseX: w / 2,
    range: 0,
    speed: 0,
    phase: 0,
    broken: false,
  });
}

function addPlatform(world: World, rng: Rng, y: number, d: number): PlatformKind {
  const width = lerp(24, 14, d) * (0.9 + rng.next() * 0.2);
  const last = world.platforms.at(-1)?.kind ?? 'normal';
  const kind = pickKind(rng.next(), d, last);
  const x = width / 2 + rng.next() * (CONFIG.width - width);
  const range = kind === 'moving' ? 12 + rng.next() * 14 : 0;
  world.platforms.push({
    id: world.nextId++,
    x,
    y,
    w: width,
    kind,
    baseX: x,
    range,
    speed: 0.6 + rng.next() * 0.8,
    phase: rng.next() * Math.PI * 2,
    broken: false,
  });
  return kind;
}

function addExtras(world: World, rng: Rng, span: { from: number; gap: number; d: number }): void {
  const { from, gap, d } = span;
  const x = 8 + rng.next() * (CONFIG.width - 16);
  if (rng.next() < 0.35)
    world.coins.push({ id: world.nextId++, x, y: from + gap * 0.55, taken: false });
  if (world.chunks < 2 || rng.next() >= 0.1 + 0.25 * d) return;
  const hx = 10 + rng.next() * (CONFIG.width - 20);
  const hazard: Hazard = {
    id: world.nextId++,
    x: hx,
    y: from + gap * 0.5,
    baseX: hx,
    range: 8 + rng.next() * 18,
    speed: 0.5 + rng.next() * 0.9,
    phase: rng.next() * Math.PI * 2,
  };
  world.hazards.push(hazard);
}

/** Add the next chunk of tower. Chunk contents depend only on the seed and chunk number. */
export function generateChunk(world: World, rng: Rng): void {
  const chunkRng = rng.fork(`chunk-${world.chunks}`);
  const d = difficulty(world.chunks);
  const top = world.topY + CONFIG.chunk;
  let y = world.topY;
  while (y < top) {
    const gap = lerp(CONFIG.gap.min, CONFIG.gap.max, d) * (0.85 + chunkRng.next() * 0.15);
    addExtras(world, chunkRng, { from: y, gap, d });
    y += gap;
    addPlatform(world, chunkRng, y, d);
  }
  world.topY = y;
  world.chunks += 1;
}
