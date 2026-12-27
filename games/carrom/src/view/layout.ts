import type { Rect, View } from '@halo/game-utils';
import { CONFIG } from '../config';
import { rotateVec, type Vec } from '../logic/frame';

export interface Layout {
  topCard: Rect;
  board: Rect;
  status: Rect;
  bottomCard: Rect;
  slider: Rect;
  /** Screen pixels per board unit. */
  scale: number;
}

const PAD = 14;
const HEADER_H = 68;
const SLIDER_H = 46;
const GAP = 10;
export const SLIDER_PAD = 28;

/** Top point system (both players), board (square), and bottom striker slider. */
export function computeLayout(view: View): Layout {
  const chrome = HEADER_H + SLIDER_H + GAP * 2;
  const avail = view.bottom - view.top;
  const size = Math.max(180, Math.min(view.width - PAD * 2, avail - chrome));
  const total = size + chrome;
  let y = view.top + Math.max(0, (avail - total) / 2);

  const topCard = { x: PAD, y, w: view.width - PAD * 2, h: HEADER_H };
  y += HEADER_H + GAP;

  const board = { x: (view.width - size) / 2, y, w: size, h: size };
  y += size + GAP;

  const status = { x: PAD, y, w: view.width - PAD * 2, h: 0 };
  const bottomCard = { x: PAD, y, w: view.width - PAD * 2, h: 0 };

  const scale = size / CONFIG.boardSize;
  const baselineSpan = (CONFIG.baselineMaxX - CONFIG.baselineMinX) * scale;
  const slider = {
    x: board.x + CONFIG.baselineMinX * scale - SLIDER_PAD,
    y,
    w: baselineSpan + SLIDER_PAD * 2,
    h: SLIDER_H,
  };

  return {
    topCard,
    board,
    status,
    bottomCard,
    slider,
    scale,
  };
}

const HALF = CONFIG.boardSize / 2;

/** Put the canvas in board units, turned so the shooter sits at the bottom. */
export function applyBoardTransform(
  g: CanvasRenderingContext2D,
  layout: Layout,
  angle: number,
): void {
  const { board, scale } = layout;
  g.translate(board.x + board.w / 2, board.y + board.h / 2);
  g.rotate(angle);
  g.scale(scale, scale);
  g.translate(-HALF, -HALF);
}

/** A screen-space drag vector expressed in board units. */
export const screenVecToBoard = (layout: Layout, angle: number, v: Vec): Vec => {
  const r = rotateVec(v, -angle);
  return { x: r.x / layout.scale, y: r.y / layout.scale };
};

/** Slider position (0..1) for a screen x. */
export const sliderRatio = (slider: Rect, x: number): number =>
  Math.max(0, Math.min(1, (x - (slider.x + SLIDER_PAD)) / (slider.w - SLIDER_PAD * 2)));
