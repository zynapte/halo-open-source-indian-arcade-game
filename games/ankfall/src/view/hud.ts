import { roundRect } from '@halo/game-utils';
import { CONFIG } from '../config';
import type { GameState, Piece } from '../logic/types';
import { cellsOf } from '../logic/piece';
import { drawNumberTile, drawOperatorTile } from './draw';
import type { ChainBanner, FloatText } from './stage';
import { centerOf, type Layout } from './layout';

type Ctx = CanvasRenderingContext2D;

interface TextStyle {
  font: string;
  color: string;
  align: CanvasTextAlign;
}

function text(ctx: Ctx, content: string, at: { x: number; y: number }, style: TextStyle): void {
  ctx.fillStyle = style.color;
  ctx.font = style.font;
  ctx.textAlign = style.align;
  ctx.textBaseline = 'middle';
  ctx.fillText(content, at.x, at.y);
}

const LABEL = '600 11px Inter, system-ui, sans-serif';
const BIG = '800 26px "Space Grotesk", system-ui, sans-serif';
const MINI_SIZE = 26;
const PANEL_RADIUS = 12;

/** A small preview of a piece centred at `at`. */
function drawPreview(ctx: Ctx, at: { x: number; y: number }, piece: Piece): void {
  const cells = cellsOf(piece);
  for (const { pos, value } of cells) {
    const origin = cells[0]?.pos ?? pos;
    const spot = {
      x: at.x + (pos.x - origin.x) * MINI_SIZE - (cells.length > 1 ? MINI_SIZE / 2 : 0),
      y: at.y + (pos.y - origin.y) * MINI_SIZE,
    };
    if (value !== null) drawNumberTile(ctx, spot, value, { size: MINI_SIZE });
    else if (piece.spec.kind === 'op')
      drawOperatorTile(ctx, spot, piece.spec.op, { size: MINI_SIZE });
  }
}

function drawHudFrame(ctx: Ctx, rect: { x: number; y: number; w: number; h: number }): void {
  roundRect(ctx, rect, PANEL_RADIUS);
  ctx.fillStyle = CONFIG.colors.board;
  ctx.fill();
}

function drawStat(
  ctx: Ctx,
  at: { x: number; y: number },
  stat: { title: string; value: string; color: string },
): void {
  const { title, value, color } = stat;
  const align = 'center' as const;
  text(ctx, title, { x: at.x, y: at.y - 14 }, { font: LABEL, color: CONFIG.colors.muted, align });
  text(ctx, value, { x: at.x, y: at.y + 10 }, { font: BIG, color, align });
}

export function drawHud(ctx: Ctx, layout: Layout, state: GameState, next: Piece[]): void {
  const { x, y, w, h } = layout.hud;
  drawHudFrame(ctx, layout.hud);
  const mid = y + h / 2;
  drawStat(
    ctx,
    { x: x + 44, y: mid },
    { title: 'LEVEL', value: String(state.level), color: CONFIG.colors.text },
  );
  drawStat(
    ctx,
    { x: x + w * 0.42, y: mid },
    { title: 'TARGET', value: `${state.target}+`, color: CONFIG.colors.gold },
  );
  text(
    ctx,
    'NEXT',
    { x: x + w - 74, y: y + 14 },
    { font: LABEL, color: CONFIG.colors.muted, align: 'center' },
  );
  next.forEach((piece, i) =>
    drawPreview(ctx, { x: x + w - 74 + (i === 0 ? -22 : 36), y: mid + 8 }, piece),
  );
}

export function drawFloat(ctx: Ctx, layout: Layout, item: FloatText): void {
  const { x, y } = centerOf(layout, item.col, item.row);
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, item.alpha));
  ctx.fillStyle = CONFIG.colors.gold;
  ctx.font = `700 ${Math.round(layout.cell * 0.3)}px "Space Grotesk", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(item.text, x, y - layout.cell * (0.3 + item.lift * 0.7));
  ctx.restore();
}

export function drawChain(ctx: Ctx, layout: Layout, chain: ChainBanner): void {
  if (chain.alpha <= 0.01 || chain.count < 2) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, chain.alpha);
  ctx.translate(layout.board.x + layout.board.w / 2, layout.board.y + layout.board.h / 2);
  ctx.scale(chain.scale, chain.scale);
  text(
    ctx,
    `CHAIN x${chain.count}`,
    { x: 0, y: 0 },
    { font: '800 44px "Space Grotesk", system-ui, sans-serif', color: '#FFFFFF', align: 'center' },
  );
  ctx.restore();
}

const HINTS = ['Drag to move', 'Tap to rotate', 'Drag down to speed up', 'Swipe down to drop'];

/** Touch hints over the lower board until the first pieces are placed. */
export function drawHint(ctx: Ctx, layout: Layout): void {
  const { board } = layout;
  const lineH = 28;
  const top = board.y + board.h * 0.42;
  roundRect(
    ctx,
    { x: board.x + 8, y: top - 16, w: board.w - 16, h: HINTS.length * lineH + 22 },
    14,
  );
  ctx.fillStyle = 'rgba(10,12,22,0.86)';
  ctx.fill();
  HINTS.forEach((line, i) =>
    text(
      ctx,
      line,
      { x: board.x + board.w / 2, y: top + 8 + i * lineH },
      {
        font: '600 15px "Space Grotesk", system-ui, sans-serif',
        color: CONFIG.colors.text,
        align: 'center',
      },
    ),
  );
}
