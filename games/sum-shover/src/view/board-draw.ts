import { GAME_COLORS } from '../config';
import type { BlockEntity, BoardState, Point, TileType } from '../logic/types';
import { drawChestTile, roundRectPath } from './billy-draw';
import type { BoardLayout, Rect } from './layout';

type Ctx = CanvasRenderingContext2D;

export interface BoardFx {
  chestBounce: number;
  time: number;
}

function drawFloorCell(ctx: Ctx, cell: Rect, alt: boolean): void {
  const grad = ctx.createLinearGradient(0, cell.y, 0, cell.y + cell.h);
  grad.addColorStop(0, alt ? '#26364F' : '#223048');
  grad.addColorStop(1, alt ? '#1F2E45' : '#1B293F');
  ctx.fillStyle = grad;
  ctx.fillRect(cell.x, cell.y, cell.w, cell.h);
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  ctx.fillRect(cell.x, cell.y, cell.w, 1);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(cell.x, cell.y + cell.h - 1, cell.w, 1);
}

function drawWallCell(ctx: Ctx, cell: Rect): void {
  const pad = 2;
  const w = cell.w - pad * 2;
  const bevel = Math.max(4, cell.w * 0.14);
  const r = cell.w * 0.14;
  ctx.fillStyle = GAME_COLORS.wallSide;
  roundRectPath(ctx, { x: cell.x + pad, y: cell.y + pad, w, h: w }, r);
  ctx.fill();
  const top = ctx.createLinearGradient(0, cell.y, 0, cell.y + w);
  top.addColorStop(0, '#5B6B82');
  top.addColorStop(1, GAME_COLORS.wallTop);
  ctx.fillStyle = top;
  roundRectPath(ctx, { x: cell.x + pad, y: cell.y + pad, w, h: w - bevel }, r);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 1;
  roundRectPath(
    ctx,
    { x: cell.x + pad + 0.5, y: cell.y + pad + 0.5, w: w - 1, h: w - bevel - 1 },
    r,
  );
  ctx.stroke();
}

interface BoardCellOptions {
  tile: TileType | undefined;
  pos: Point;
  size: number;
  isAlt: boolean;
  chest: { unlocked: boolean; bounce: number; time: number };
}

function drawBoardCell(ctx: Ctx, opts: BoardCellOptions): void {
  const { tile, pos, size, isAlt, chest } = opts;
  const cell: Rect = { x: pos.x, y: pos.y, w: size, h: size };
  if (tile === 'wall') {
    drawFloorCell(ctx, cell, isAlt);
    drawWallCell(ctx, cell);
    return;
  }
  drawFloorCell(ctx, cell, isAlt);
  if (tile === 'goal') {
    drawChestTile(ctx, {
      x: pos.x,
      y: pos.y,
      size,
      unlocked: chest.unlocked,
      bounceScale: chest.bounce,
      time: chest.time,
    });
  }
}

export function drawBoardGrid(ctx: Ctx, board: BoardState, layout: BoardLayout, fx: BoardFx): void {
  const { boardX, boardY, tileSize } = layout;
  const frame: Rect = {
    x: boardX - 6,
    y: boardY - 6,
    w: layout.boardWidth + 12,
    h: layout.boardHeight + 12,
  };
  ctx.save();
  ctx.shadowColor = 'rgba(245,158,11,0.25)';
  ctx.shadowBlur = 24;
  ctx.fillStyle = '#080D1B';
  roundRectPath(ctx, frame, 18);
  ctx.fill();
  ctx.shadowBlur = 0;
  roundRectPath(ctx, { x: boardX, y: boardY, w: layout.boardWidth, h: layout.boardHeight }, 10);
  ctx.clip();

  for (let y = 0; y < board.height; y += 1) {
    for (let x = 0; x < board.width; x += 1) {
      drawBoardCell(ctx, {
        tile: board.tiles[y]?.[x],
        pos: { x: boardX + x * tileSize, y: boardY + y * tileSize },
        size: tileSize,
        isAlt: (x + y) % 2 === 1,
        chest: { unlocked: board.chestUnlocked, bounce: fx.chestBounce, time: fx.time },
      });
    }
  }
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 1.5;
  roundRectPath(ctx, frame, 18);
  ctx.stroke();
  ctx.restore();
}

const BLOCK_STYLE = {
  digit: {
    top: GAME_COLORS.digitTop,
    side: GAME_COLORS.digitSide,
    hi: GAME_COLORS.digitHighlight,
    text: GAME_COLORS.digitText,
  },
  operator: {
    top: GAME_COLORS.opTop,
    side: GAME_COLORS.opSide,
    hi: GAME_COLORS.opHighlight,
    text: GAME_COLORS.opText,
  },
  equals: { top: '#34D399', side: '#047857', hi: '#A7F3D0', text: '#052E21' },
} as const;

function styleOf(block: BlockEntity): (typeof BLOCK_STYLE)[keyof typeof BLOCK_STYLE] {
  if (block.value === '=') return BLOCK_STYLE.equals;
  return block.kind === 'digit' ? BLOCK_STYLE.digit : BLOCK_STYLE.operator;
}

export function drawMathBlock(ctx: Ctx, block: BlockEntity, box: Rect): void {
  const style = styleOf(block);
  const pad = box.w * 0.09;
  const bw = box.w - pad * 2;
  const depth = Math.max(4, box.w * 0.12);
  const bx = box.x + pad;
  const by = box.y + pad;
  const r = box.w * 0.18;

  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
  roundRectPath(ctx, { x: bx + 1, y: by + 5, w: bw, h: bw }, r);
  ctx.fill();
  ctx.fillStyle = style.side;
  roundRectPath(ctx, { x: bx, y: by, w: bw, h: bw }, r);
  ctx.fill();
  const face = ctx.createLinearGradient(0, by, 0, by + bw - depth);
  face.addColorStop(0, style.hi);
  face.addColorStop(0.35, style.top);
  face.addColorStop(1, style.top);
  ctx.fillStyle = face;
  roundRectPath(ctx, { x: bx, y: by, w: bw, h: bw - depth }, r);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 1.2;
  roundRectPath(ctx, { x: bx + 1, y: by + 1, w: bw - 2, h: bw - depth - 2 }, r * 0.9);
  ctx.stroke();

  ctx.font = `800 ${Math.round(box.w * 0.46)}px "Outfit", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const textY = by + (bw - depth) / 2 + 1;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
  ctx.fillText(block.value, bx + bw / 2, textY - 1);
  ctx.fillStyle = style.text;
  ctx.fillText(block.value, bx + bw / 2, textY);
  ctx.restore();
}
