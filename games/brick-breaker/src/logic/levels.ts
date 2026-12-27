import type { Rng } from '@halo/game-sdk';
import { calcBrickX, CONFIG } from '../config';
import type { Brick, BrickType, PowerupKind } from './types';
import { buildWall } from './wall';

const BRICK_COLORS: Record<string, string> = {
  C: '#06B6D4',
  G: '#10B981',
  Y: '#F59E0B',
  R: '#F43F5E',
  P: '#A855F7',
  B: '#3B82F6',
  O: '#FB923C',
  H: '#EC4899',
  X: '#94A3B8',
  E: '#EF4444',
  Q: '#FACC15',
};

const POWERUP_POOL: PowerupKind[] = [
  'multiball',
  'laser',
  'wide',
  'fireball',
  'shield',
  'slow',
  'life',
];

function resolveBrickSpec(char: string): { type: BrickType; hp: number; points: number } {
  if (char === 'X') return { type: 'metal', hp: 999, points: 0 };
  if (char === 'E') return { type: 'bomb', hp: 1, points: 80 };
  if (char === 'H') return { type: 'hard', hp: 2, points: 150 };
  if (char === 'Q') return { type: 'powerup', hp: 1, points: 100 };
  return { type: 'regular', hp: 1, points: 50 };
}

function parseBrickAt(
  char: string,
  pos: { c: number; r: number; totalCols: number; id: number },
  rng: Rng,
): Brick | null {
  if (!char || char === '.') return null;
  const spec = resolveBrickSpec(char);
  const isPowerup = spec.type === 'powerup' || (spec.type === 'regular' && rng.next() < 0.18);
  const pType = isPowerup ? POWERUP_POOL[Math.floor(rng.next() * POWERUP_POOL.length)] : undefined;
  const x = calcBrickX(pos.c, pos.totalCols);
  const y = CONFIG.grid.startY + pos.r * (CONFIG.grid.brickHeight + CONFIG.grid.gapY);

  return {
    id: pos.id,
    col: pos.c,
    row: pos.r,
    x,
    y,
    w: CONFIG.grid.brickWidth,
    h: CONFIG.grid.brickHeight,
    type: isPowerup && spec.type === 'regular' ? 'powerup' : spec.type,
    hp: spec.hp,
    maxHp: spec.hp,
    color: BRICK_COLORS[char] ?? '#06B6D4',
    points: spec.points,
    powerup: pType,
  };
}

/** Level `levelIdx` (from 0): a random wall whose speed, paddle and brick mix follow the level. */
export function buildLevel(
  levelIdx: number,
  rng: Rng,
): {
  bricks: Brick[];
  ballSpeed: number;
  paddleWidth: number;
} {
  const ballSpeed = Math.min(280 + levelIdx * 15, CONFIG.ball.maxSpeed);
  const paddleWidth = Math.max(108 - levelIdx * 3, 72);
  const bricks: Brick[] = [];
  let id = 1;
  buildWall(levelIdx, rng).forEach((row, r) => {
    for (let c = 0; c < row.length; c++) {
      const b = parseBrickAt(row[c]!, { c, r, totalCols: row.length, id: id++ }, rng);
      if (b) bricks.push(b);
    }
  });
  return { bricks, ballSpeed, paddleWidth };
}
