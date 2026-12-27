import { type BoardSide, CONFIG } from '../config';
import { clampBaseline, fromFrame } from './frame';
import type { CarromPiece } from './physics';

const CENTER_X = CONFIG.boardSize * 0.5;
const CENTER_Y = CONFIG.boardSize * 0.5;
const INNER_COUNT = 6;
const OUTER_COUNT = 12;

function createInnerRing(startId: number): CarromPiece[] {
  const pieces: CarromPiece[] = [];
  const innerRadius = CONFIG.carromRadius * 2 + 1;
  for (let i = 0; i < INNER_COUNT; i++) {
    const angle = (i * Math.PI * 2) / INNER_COUNT;
    const kind = i % 2 === 0 ? 'white' : 'black';
    pieces.push({
      id: startId + i,
      kind,
      x: CENTER_X + Math.cos(angle) * innerRadius,
      y: CENTER_Y + Math.sin(angle) * innerRadius,
      vx: 0,
      vy: 0,
      radius: CONFIG.carromRadius,
      mass: CONFIG.carromMass,
      pocketed: false,
      sinkScale: 1,
    });
  }
  return pieces;
}

function createOuterRing(startId: number): CarromPiece[] {
  const pieces: CarromPiece[] = [];
  const outerRadius = CONFIG.carromRadius * 3.8 + 2;
  const outerOffset = Math.PI / INNER_COUNT;
  for (let i = 0; i < OUTER_COUNT; i++) {
    const angle = (i * Math.PI * 2) / OUTER_COUNT + outerOffset;
    const kind = i % 2 === 0 ? 'white' : 'black';
    pieces.push({
      id: startId + i,
      kind,
      x: CENTER_X + Math.cos(angle) * outerRadius,
      y: CENTER_Y + Math.sin(angle) * outerRadius,
      vx: 0,
      vy: 0,
      radius: CONFIG.carromRadius,
      mass: CONFIG.carromMass,
      pocketed: false,
      sinkScale: 1,
    });
  }
  return pieces;
}

export function createStartingPieces(): CarromPiece[] {
  const queen: CarromPiece = {
    id: 1,
    kind: 'queen',
    x: CENTER_X,
    y: CENTER_Y,
    vx: 0,
    vy: 0,
    radius: CONFIG.carromRadius,
    mass: CONFIG.carromMass,
    pocketed: false,
    sinkScale: 1,
  };
  const inner = createInnerRing(2);
  const outer = createOuterRing(2 + INNER_COUNT);
  return [queen, ...inner, ...outer];
}

/** Where the striker sits for `side`; `offset` is its position along that side's baseline. */
export function getStrikerSideCoords(side: BoardSide, offset = CENTER_X): { x: number; y: number } {
  return fromFrame(side, { x: clampBaseline(offset), y: CONFIG.baselineY });
}

export function createStriker(side: BoardSide = 'south'): CarromPiece {
  const coords = getStrikerSideCoords(side);
  return {
    id: 0,
    kind: 'striker',
    x: coords.x,
    y: coords.y,
    vx: 0,
    vy: 0,
    radius: CONFIG.strikerRadius,
    mass: CONFIG.strikerMass,
    pocketed: false,
    sinkScale: 1,
  };
}

export function resetStriker(
  striker: CarromPiece,
  side: BoardSide = 'south',
  offset = CENTER_X,
): void {
  const coords = getStrikerSideCoords(side, offset);
  striker.x = coords.x;
  striker.y = coords.y;
  striker.vx = 0;
  striker.vy = 0;
  striker.pocketed = false;
  striker.sinkScale = 1;
}

export function returnPieceToCenter(piece: CarromPiece, pieces: readonly CarromPiece[]): void {
  piece.pocketed = false;
  piece.vx = 0;
  piece.vy = 0;
  piece.sinkScale = 1;

  let radius = 0;
  let angle = 0;
  const stepRadius = CONFIG.carromRadius * 2.2;
  while (radius < CONFIG.boardSize * 0.3) {
    const testX = CENTER_X + Math.cos(angle) * radius;
    const testY = CENTER_Y + Math.sin(angle) * radius;
    const collides = pieces.some(
      (p) =>
        !p.pocketed &&
        p.id !== piece.id &&
        Math.hypot(p.x - testX, p.y - testY) < p.radius + piece.radius,
    );
    if (!collides) {
      piece.x = testX;
      piece.y = testY;
      return;
    }
    angle += 0.8;
    radius += stepRadius * 0.15;
  }
  piece.x = CENTER_X;
  piece.y = CENTER_Y;
}
