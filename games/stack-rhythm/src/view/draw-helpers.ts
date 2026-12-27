import { CONFIG, getBlockColor } from '../config';
import type { Block } from '../logic/block';

const COS_30 = Math.cos(Math.PI / 6);
const SIN_30 = Math.sin(Math.PI / 6);

export interface Point2D {
  x: number;
  y: number;
}

/** Where the world origin sits on screen and how far the camera has climbed. */
export interface View {
  originX: number;
  originY: number;
  cameraY: number;
}

/** Project a 3D isometric coordinate to 2D screen coordinates. */
export function projectIso(point: { x: number; y: number; z: number }, view: View): Point2D {
  const height = point.y * CONFIG.blockHeight - view.cameraY;
  return {
    x: view.originX + (point.x - point.z) * COS_30,
    y: view.originY + (point.x + point.z) * SIN_30 - height,
  };
}

function face(ctx: CanvasRenderingContext2D, points: Point2D[], fill: string): void {
  ctx.fillStyle = fill;
  ctx.beginPath();
  points.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
  ctx.fill();
}

const down = (p: Point2D, h: number): Point2D => ({ x: p.x, y: p.y + h });

/** One isometric block with shaded left, right and top faces. */
export function drawIsoBlock(
  ctx: CanvasRenderingContext2D,
  block: Block,
  view: View,
  alpha = 1,
): void {
  const { x, z, y, w, d, colorLevel } = block;
  const colors = getBlockColor(colorLevel);
  const corner = (dx: number, dz: number): Point2D =>
    projectIso({ x: x + dx * (w / 2), y, z: z + dz * (d / 2) }, view);
  const front = corner(1, 1);
  const right = corner(1, -1);
  const back = corner(-1, -1);
  const left = corner(-1, 1);
  const h = CONFIG.blockHeight;
  ctx.save();
  ctx.globalAlpha = alpha;
  face(ctx, [front, right, down(right, h), down(front, h)], colors.right);
  face(ctx, [front, left, down(left, h), down(front, h)], colors.left);
  face(ctx, [front, right, back, left], colors.fill);
  ctx.restore();
}
