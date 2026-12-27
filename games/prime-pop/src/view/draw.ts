import { roundRect } from '@halo/game-utils';
import { CONFIG } from '../config';
import { centerOf, type Layout } from './layout';
import type { Sprite } from './stage';

type Ctx = CanvasRenderingContext2D;

export function drawBoard(ctx: Ctx, layout: Layout, danger: boolean, nowMs: number): void {
  const { board, tile, gap } = layout;
  const frame = { x: board.x - 6, y: board.y - 6, w: board.w + 12, h: board.h + 12 };
  roundRect(ctx, frame, 16);
  ctx.fillStyle = CONFIG.colors.boardBg;
  ctx.fill();
  ctx.strokeStyle = CONFIG.colors.tileBorder;
  ctx.lineWidth = 1;
  ctx.stroke();
  const zone = (tile + gap) * CONFIG.dangerRows - gap / 2;
  ctx.setLineDash([6, 6]);
  ctx.strokeStyle = danger ? CONFIG.colors.danger : 'rgba(255,59,48,0.28)';
  ctx.beginPath();
  ctx.moveTo(board.x, board.y + zone);
  ctx.lineTo(board.x + board.w, board.y + zone);
  ctx.stroke();
  ctx.setLineDash([]);
  if (!danger) return;
  ctx.fillStyle = `rgba(255,59,48,${0.07 + 0.06 * Math.sin(nowMs / 140)})`;
  ctx.fillRect(board.x, board.y, board.w, zone);
}

export interface TileLook {
  selected: boolean;
  primeReady: boolean;
}

/** Fill, border and text colour for a tile in each state. */
function paletteFor(look: TileLook): { fill: string; border: string; text: string } {
  const { colors } = CONFIG;
  if (!look.selected) return { fill: colors.tileBg, border: colors.tileBorder, text: colors.text };
  if (look.primeReady) return { fill: colors.primeBg, border: colors.prime, text: colors.prime };
  return { fill: colors.selectedBg, border: colors.accent, text: colors.accent };
}

export function drawTile(ctx: Ctx, layout: Layout, sprite: Sprite, look: TileLook): void {
  if (sprite.alpha <= 0.01) return;
  const { x, y } = centerOf(layout, sprite.col, sprite.row);
  const size = layout.tile * sprite.scale;
  const rect = { x: x - size / 2, y: y - size / 2 - (look.selected ? 3 : 0), w: size, h: size };
  const palette = paletteFor(look);
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, sprite.alpha));
  roundRect(ctx, rect, size * 0.2);
  if (look.selected) {
    ctx.shadowColor = palette.border;
    ctx.shadowBlur = 14;
  }
  ctx.fillStyle = palette.fill;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = look.selected ? 2.5 : 1.5;
  ctx.strokeStyle = palette.border;
  ctx.stroke();
  ctx.fillStyle = palette.text;
  ctx.font = `700 ${Math.round(layout.tile * 0.46)}px "Space Grotesk", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(sprite.value), x, rect.y + size / 2 + 1);
  ctx.restore();
}
