import type { Rect, View } from '@halo/game-utils';
import { STYLES } from './config';
import type { StyleButton } from './buttons';

export { type Shown } from './board';

export interface Layout {
  board: Rect;
  book: Rect;
  buttons: StyleButton[];
}

const SIDE = 14;
const BTN_H = 92;
const GAP = 10;
const BOARD_H = 112;

/** Scoreboard on top, the book in the middle taking all spare height, three style buttons at the bottom. */
export function computeLayout(view: View): Layout {
  const w = view.width - SIDE * 2;
  const btnY = view.bottom - BTN_H;
  const btnW = (w - GAP * 2) / 3;
  const board: Rect = { x: SIDE, y: view.top, w, h: BOARD_H };
  const bookTop = board.y + board.h + 14;
  const book: Rect = { x: SIDE, y: bookTop, w, h: Math.max(160, btnY - bookTop - 14) };
  return {
    board,
    book,
    buttons: STYLES.map((s, i) => ({
      style: s.id,
      rect: { x: SIDE + i * (btnW + GAP), y: btnY, w: btnW, h: BTN_H },
    })),
  };
}
