import type { Rect, View } from '@halo/game-utils';

const PAD = 16;
const GAP = 12;
const BUTTON_H = 64;

export interface Layout {
  timer: Rect;
  card: Rect;
  reject: Rect;
  approve: Rect;
}

/** The file fills the middle; Reject and Approve sit side by side at the bottom. */
export function layoutFor(view: View): Layout {
  const w = view.width - PAD * 2;
  const half = (w - GAP) / 2;
  const buttonY = view.bottom - BUTTON_H;
  const timer: Rect = { x: PAD, y: view.top + 50, w, h: 8 };
  const card: Rect = { x: PAD, y: timer.y + 20, w, h: buttonY - GAP - (timer.y + 20) };
  return {
    timer,
    card,
    reject: { x: PAD, y: buttonY, w: half, h: BUTTON_H },
    approve: { x: PAD + half + GAP, y: buttonY, w: half, h: BUTTON_H },
  };
}
