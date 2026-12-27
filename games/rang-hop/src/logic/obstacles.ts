import type { ColorIndex, Obstacle, Player } from './types';

const TWO_PI = Math.PI * 2;
const HALF_PI = Math.PI / 2;

function normAngle(rad: number): number {
  const mod = rad % TWO_PI;
  return mod < 0 ? mod + TWO_PI : mod;
}

interface RingGeom {
  cx: number;
  cy: number;
  radius: number;
  thickness: number;
  angle: number;
  colorOffset: number;
}

function checkRingCollision(p: Player, geom: RingGeom, pr: number): boolean {
  const dx = p.x - geom.cx;
  const dy = p.y - geom.cy;
  const dist = Math.hypot(dx, dy);
  const inner = geom.radius - geom.thickness / 2;
  const outer = geom.radius + geom.thickness / 2;

  if (dist + pr < inner || dist - pr > outer) return false;

  const rel = normAngle(Math.atan2(dy, dx) - geom.angle);
  const sector = Math.floor(rel / HALF_PI) % 4;
  const segColor = ((sector + geom.colorOffset) % 4) as ColorIndex;
  return segColor !== p.color;
}

function checkCrossCollision(p: Player, o: Obstacle, pr: number): boolean {
  const cos = Math.cos(-o.angle);
  const sin = Math.sin(-o.angle);
  const dx = p.x - o.x;
  const dy = p.y - o.y;
  const lx = dx * cos - dy * sin;
  const ly = dx * sin + dy * cos;
  const halfT = o.thickness / 2 + pr;
  const len = o.radius + pr;

  const arms: [number, number, number][] = [
    [0, Math.abs(ly), lx],
    [1, Math.abs(lx), ly],
    [2, Math.abs(ly), -lx],
    [3, Math.abs(lx), -ly],
  ];

  for (const [idx, dist, length] of arms) {
    if (dist <= halfT && length >= -pr && length <= len) {
      if ((idx + o.colorOffset) % 4 !== p.color) return true;
    }
  }
  return false;
}

function checkBarsCollision(p: Player, o: Obstacle, pr: number): boolean {
  const barH = o.thickness;
  if (p.y + pr < o.y - barH / 2 || p.y - pr > o.y + barH / 2) return false;

  const segW = o.radius / 2;
  const startX = o.x + (o.barOffset ?? 0) - 2 * segW;
  for (let i = 0; i < 4; i++) {
    const left = startX + i * segW;
    const right = left + segW;
    if (p.x + pr >= left && p.x - pr <= right) {
      const segColor = ((i + o.colorOffset) % 4) as ColorIndex;
      if (segColor !== p.color) return true;
    }
  }
  return false;
}

function checkDoubleRingCollision(p: Player, o: Obstacle, pr: number): boolean {
  const outer = {
    cx: o.x,
    cy: o.y,
    radius: o.radius,
    thickness: o.thickness,
    angle: o.angle,
    colorOffset: o.colorOffset,
  };
  if (checkRingCollision(p, outer, pr)) return true;
  const inner = {
    cx: o.x,
    cy: o.y,
    radius: o.radius * 0.72,
    thickness: o.thickness * 0.85,
    angle: -o.angle,
    colorOffset: (o.colorOffset + 1) % 4,
  };
  return checkRingCollision(p, inner, pr);
}

export function isObstacleColliding(p: Player, o: Obstacle, pr: number): boolean {
  if (o.type === 'single-ring') {
    return checkRingCollision(
      p,
      {
        cx: o.x,
        cy: o.y,
        radius: o.radius,
        thickness: o.thickness,
        angle: o.angle,
        colorOffset: o.colorOffset,
      },
      pr,
    );
  }
  if (o.type === 'double-ring') return checkDoubleRingCollision(p, o, pr);
  if (o.type === 'cross') return checkCrossCollision(p, o, pr);
  if (o.type === 'bars') return checkBarsCollision(p, o, pr);
  return false;
}

export function checkStarPickup(p: Player, o: Obstacle, pr: number, starR: number): boolean {
  if (!o.hasStar || o.passedStar) return false;
  return Math.hypot(p.x - o.x, p.y - o.y) <= pr + starR;
}

export function checkSwitcherPickup(
  p: Player,
  o: Obstacle,
  pr: number,
  switcherR: number,
): boolean {
  if (!o.hasSwitcher || o.passedSwitcher) return false;
  return Math.hypot(p.x - o.x, p.y - o.switcherY) <= pr + switcherR;
}
