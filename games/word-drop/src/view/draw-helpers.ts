import { CONFIG } from '../config';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

type Ctx = CanvasRenderingContext2D;

/** Rounded rectangle path, optionally filled and/or stroked with the current styles. */
export function drawRoundRect(
  ctx: Ctx,
  rect: Rect,
  radius: number,
  paint: { fill?: boolean; stroke?: boolean } = {},
): void {
  const { fill = true, stroke = true } = paint;
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y, rect.w, rect.h, radius);
  if (fill) ctx.fill();
  if (stroke) ctx.stroke();
}

export interface TileLook {
  ghost?: boolean;
  highlight?: boolean;
}

const TILE_PAD = 2;
const TILE_RADIUS = 8;

/** One letter tile with its point value; `at.size` is the cell size. */
export function drawTile(
  ctx: Ctx,
  at: { x: number; y: number; size: number },
  tile: { letter: string; points: number },
  look: TileLook = {},
): void {
  const side = at.size - TILE_PAD * 2;
  const box: Rect = { x: at.x + TILE_PAD, y: at.y + TILE_PAD, w: side, h: side };
  ctx.save();
  if (look.ghost) {
    ctx.strokeStyle = CONFIG.colors.ghostBorder;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    drawRoundRect(ctx, box, TILE_RADIUS, { fill: false });
    ctx.restore();
    return;
  }
  ctx.fillStyle = look.highlight ? '#FF4D6D' : CONFIG.colors.tileBg;
  drawRoundRect(ctx, box, TILE_RADIUS, { stroke: false });
  ctx.fillStyle = CONFIG.colors.tileText;
  ctx.font = `bold ${Math.round(at.size * 0.52)}px "Space Grotesk", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(tile.letter, box.x + side / 2, box.y + side / 2 - 2);
  ctx.font = `bold ${Math.round(at.size * 0.22)}px "Inter", sans-serif`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'bottom';
  ctx.fillStyle = look.highlight ? '#FFF' : CONFIG.colors.textMuted;
  ctx.fillText(String(tile.points), box.x + side - 5, box.y + side - 3);
  ctx.restore();
}

export function drawPanel(ctx: Ctx, rect: Rect, title: string, value: string): void {
  ctx.save();
  ctx.fillStyle = CONFIG.colors.surface;
  drawRoundRect(ctx, rect, 12, { stroke: false });
  ctx.font = 'bold 11px "Inter", sans-serif';
  ctx.fillStyle = CONFIG.colors.textMuted;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(title.toUpperCase(), rect.x + rect.w / 2, rect.y + 8);
  ctx.font = 'bold 17px "Space Grotesk", sans-serif';
  ctx.fillStyle = CONFIG.colors.accent2;
  ctx.textBaseline = 'bottom';
  ctx.fillText(value, rect.x + rect.w / 2, rect.y + rect.h - 8);
  ctx.restore();
}
