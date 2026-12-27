import { CONFIG } from '../config';
import { getDropRow } from '../logic/board';
import type { Hint } from '../logic/hint';
import { getLetterPoints } from '../logic/letters';
import type { GameState } from '../logic/state';
import { drawRoundRect, drawTile } from './draw-helpers';
import type { Layout } from './layout';

type Ctx = CanvasRenderingContext2D;

/** Cells of a word that was just cleared, shown for a moment so the player sees what scored. */
export interface Flash {
  cells: { col: number; row: number; letter: string }[];
  ttl: number;
}

export interface BoardFx {
  hint: (Hint & { ttl: number }) | null;
  flashes: Flash[];
  clockMs: number;
}

export const FLASH_MS = 420;

function drawDanger(ctx: Ctx, layout: Layout, state: GameState): void {
  const filled = state.grid.slice(0, 3).some((row) => row.some((cell) => cell));
  if (!filled) return;
  const { board, cell } = layout;
  ctx.fillStyle = 'rgba(255,77,109,0.14)';
  ctx.fillRect(board.x, board.y, board.w, cell * 3);
}

function drawHint(ctx: Ctx, layout: Layout, state: GameState, hint: Hint & { ttl: number }): void {
  const { board, cell } = layout;
  const pulse = 0.6 + 0.4 * Math.sin(hint.ttl / 120);
  ctx.save();
  ctx.fillStyle = `rgba(231,196,106,${0.12 * pulse + 0.06})`;
  ctx.fillRect(board.x + hint.col * cell, board.y, cell, board.h);
  const piece = state.activePiece;
  if (piece) {
    const tile = { letter: piece.letter, points: getLetterPoints(piece.letter) };
    ctx.globalAlpha = 0.5 + 0.4 * pulse;
    drawTile(
      ctx,
      { x: board.x + hint.col * cell, y: board.y + hint.row * cell, size: cell },
      tile,
      {
        highlight: true,
      },
    );
  }
  ctx.restore();
  const text = hint.word ? `${hint.word}  +${hint.score}` : 'Builds toward a word';
  ctx.font = 'bold 15px "Space Grotesk", sans-serif';
  const w = ctx.measureText(text).width + 28;
  ctx.fillStyle = 'rgba(11,11,18,0.9)';
  drawRoundRect(ctx, { x: board.x + (board.w - w) / 2, y: board.y + 8, w, h: 30 }, 15, {
    stroke: false,
  });
  ctx.fillStyle = CONFIG.colors.text;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, board.x + board.w / 2, board.y + 23);
}

function drawFlashes(ctx: Ctx, layout: Layout, flashes: Flash[]): void {
  const { board, cell } = layout;
  for (const flash of flashes) {
    const t = flash.ttl / FLASH_MS;
    for (const c of flash.cells) {
      ctx.save();
      ctx.globalAlpha = t;
      ctx.fillStyle = CONFIG.colors.accent2;
      drawRoundRect(
        ctx,
        { x: board.x + c.col * cell + 2, y: board.y + c.row * cell + 2, w: cell - 4, h: cell - 4 },
        8,
        {
          stroke: false,
        },
      );
      ctx.fillStyle = '#04241A';
      ctx.font = `bold ${Math.round(cell * 0.52)}px "Space Grotesk", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(c.letter, board.x + c.col * cell + cell / 2, board.y + c.row * cell + cell / 2);
      ctx.restore();
    }
  }
}

export function drawBoard(ctx: Ctx, layout: Layout, state: GameState, fx: BoardFx): void {
  const { board, cell } = layout;
  ctx.fillStyle = CONFIG.colors.surface;
  drawRoundRect(ctx, board, 14, { stroke: false });
  drawDanger(ctx, layout, state);
  const piece = state.activePiece;
  if (piece && !state.gameOver) {
    ctx.fillStyle = 'rgba(255,255,255,0.045)';
    ctx.fillRect(board.x + piece.col * cell, board.y, cell, board.h);
  }
  state.grid.forEach((row, r) =>
    row.forEach((tile, c) => {
      if (tile) drawTile(ctx, { x: board.x + c * cell, y: board.y + r * cell, size: cell }, tile);
    }),
  );
  if (fx.hint) drawHint(ctx, layout, state, fx.hint);
  drawFlashes(ctx, layout, fx.flashes);
  if (!piece || state.gameOver) return;
  const tile = { letter: piece.letter, points: getLetterPoints(piece.letter) };
  const landing = getDropRow(state.grid, piece.col);
  if (landing !== -1 && landing !== piece.row) {
    drawTile(
      ctx,
      { x: board.x + piece.col * cell, y: board.y + landing * cell, size: cell },
      tile,
      { ghost: true },
    );
  }
  drawTile(
    ctx,
    { x: board.x + piece.col * cell, y: board.y + piece.row * cell, size: cell },
    tile,
    {
      highlight: true,
    },
  );
}
