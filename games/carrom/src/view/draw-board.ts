import { roundRect } from '@halo/game-utils';
import { COLORS, CONFIG, type BoardSide } from '../config';
import { SIDE_ANGLE } from '../logic/frame';
import { getPockets } from '../logic/physics';
import { pixelScale, SpriteCache } from './cache';

type Ctx = CanvasRenderingContext2D;

const SIZE = CONFIG.boardSize;
const HALF = SIZE / 2;
const ALL_SIDES: BoardSide[] = ['south', 'west', 'north', 'east'];

/** Colour a seat's baseline end-circles take: the coin colour that seat has to pocket. */
export type SeatColors = Partial<Record<BoardSide, string>>;

function drawFrame(g: Ctx): void {
  const wood = g.createLinearGradient(0, 0, SIZE, SIZE);
  wood.addColorStop(0, COLORS.frameLight);
  wood.addColorStop(0.5, COLORS.frameMid);
  wood.addColorStop(1, COLORS.frameDark);
  roundRect(g, { x: 0, y: 0, w: SIZE, h: SIZE }, 28);
  g.fillStyle = wood;
  g.fill();

  g.lineWidth = 2.5;
  g.strokeStyle = 'rgba(255,210,150,0.18)';
  roundRect(g, { x: 3, y: 3, w: SIZE - 6, h: SIZE - 6 }, 25);
  g.stroke();

  const f = CONFIG.frameThickness;
  const surface = g.createRadialGradient(HALF, HALF, 30, HALF, HALF, SIZE * 0.6);
  surface.addColorStop(0, COLORS.surface);
  surface.addColorStop(1, COLORS.surfaceShade);
  roundRect(g, { x: f, y: f, w: SIZE - f * 2, h: SIZE - f * 2 }, 6);
  g.fillStyle = surface;
  g.fill();

  g.lineWidth = 2;
  g.strokeStyle = 'rgba(0,0,0,0.45)';
  g.stroke();
}

function drawPockets(g: Ctx): void {
  for (const k of getPockets()) {
    g.beginPath();
    g.arc(k.x, k.y, k.radius + 4, 0, Math.PI * 2);
    g.fillStyle = COLORS.frameDark;
    g.fill();

    const hole = g.createRadialGradient(k.x, k.y - 3, 2, k.x, k.y, k.radius);
    hole.addColorStop(0, '#040203');
    hole.addColorStop(0.7, '#0C0609');
    hole.addColorStop(1, COLORS.pocket);
    g.beginPath();
    g.arc(k.x, k.y, k.radius, 0, Math.PI * 2);
    g.fillStyle = hole;
    g.fill();

    g.lineWidth = 1.2;
    g.strokeStyle = 'rgba(0,0,0,0.7)';
    g.stroke();
  }
}

function drawCenter(g: Ctx): void {
  g.lineWidth = 1.8;
  g.strokeStyle = COLORS.line;

  g.beginPath();
  g.arc(HALF, HALF, CONFIG.centerCircleRadius, 0, Math.PI * 2);
  g.stroke();
  g.beginPath();
  g.arc(HALF, HALF, CONFIG.centerCircleRadius - 8, 0, Math.PI * 2);
  g.stroke();

  g.beginPath();
  g.arc(HALF, HALF, CONFIG.queenCircleRadius, 0, Math.PI * 2);
  g.fillStyle = COLORS.lineRed;
  g.fill();
  g.stroke();

  for (let i = 0; i < 8; i += 1) {
    const a = (Math.PI / 4) * i + Math.PI / 8;
    g.beginPath();
    g.moveTo(HALF + Math.cos(a) * 58, HALF + Math.sin(a) * 58);
    g.lineTo(HALF + Math.cos(a) * 88, HALF + Math.sin(a) * 88);
    g.stroke();
  }
}

function drawArrowHead(g: Ctx, x: number, y: number, angle: number): void {
  const len = 10;
  const spread = 0.45;
  g.beginPath();
  g.moveTo(x - Math.cos(angle - spread) * len, y - Math.sin(angle - spread) * len);
  g.lineTo(x, y);
  g.lineTo(x - Math.cos(angle + spread) * len, y - Math.sin(angle + spread) * len);
  g.stroke();
}

function drawDiagonals(g: Ctx): void {
  g.strokeStyle = COLORS.line;
  g.lineWidth = 1.6;
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      const x0 = HALF + sx * 105;
      const y0 = HALF + sy * 105;
      const x1 = HALF + sx * 228;
      const y1 = HALF + sy * 228;
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(x1, y1);
      g.stroke();
      const angle = Math.atan2(sy, sx);
      drawArrowHead(g, x1, y1, angle);
    }
  }
}

function drawLane(g: Ctx, side: BoardSide, fill: string, active: boolean): void {
  g.save();
  g.translate(HALF, HALF);
  g.rotate(-SIDE_ANGLE[side]);
  g.translate(-HALF, -HALF);
  const { baselineMinX: x0, baselineMaxX: x1, baselineY: y } = CONFIG;
  g.strokeStyle = active ? COLORS.gold : COLORS.line;
  g.lineWidth = active ? 2.5 : 1.6;
  for (const dy of [-CONFIG.strikerRadius, CONFIG.strikerRadius]) {
    g.beginPath();
    g.moveTo(x0, y + dy);
    g.lineTo(x1, y + dy);
    g.stroke();
  }
  for (const x of [x0, x1]) {
    g.beginPath();
    g.arc(x, y, CONFIG.strikerRadius, 0, Math.PI * 2);
    g.stroke();
    g.beginPath();
    g.arc(x, y, CONFIG.strikerRadius * 0.55, 0, Math.PI * 2);
    g.fillStyle = fill;
    g.fill();
    g.stroke();
  }
  g.restore();
}

export interface BoardLook {
  seats: SeatColors;
  activeSide: BoardSide | null;
}

export function drawBoard(g: Ctx, look: BoardLook): void {
  g.save();
  g.shadowColor = 'rgba(0,0,0,0.55)';
  g.shadowBlur = 24;
  g.shadowOffsetY = 8;
  drawFrame(g);
  g.restore();
  drawDiagonals(g);
  drawCenter(g);
  for (const side of ALL_SIDES) {
    const fill = look.seats[side];
    if (fill !== undefined) drawLane(g, side, fill, look.activeSide === side);
  }
  drawPockets(g);
}

const MARGIN = 40;
const layers = new SpriteCache();

/**
 * The board never changes shape during play, so its frame, shadow, lines and pockets are painted once per
 * zoom level and lit lane, then copied each frame. Painting the blurred shadow every frame was the slow part.
 */
export function drawBoardCached(g: Ctx, look: BoardLook): void {
  const res = pixelScale(g);
  const seats = ALL_SIDES.map((side) => look.seats[side] ?? '-').join(',');
  const key = `${Math.round(res * 100)}|${look.activeSide}|${seats}`;
  const span = SIZE + MARGIN * 2;
  const sprite = layers.get(key, { w: span * res, h: span * res }, (cg) => {
    cg.scale(res, res);
    cg.translate(MARGIN, MARGIN);
    drawBoard(cg, look);
  });
  g.drawImage(sprite, -MARGIN, -MARGIN, span, span);
}
