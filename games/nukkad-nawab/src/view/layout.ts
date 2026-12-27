import { type Rect, type View } from '@halo/game-utils';
import { DENOMS, ITEMS } from '../config';

const PAD = 16;
const GAP = 10;
const COLS = 4;
const CARD_H = 150;
const BAG_H = 36;
const SUMMARY_H = 44;
const COIN_H = 64;
const GIVE_H = 54;

export interface Layout {
  card: Rect;
  bag: Rect;
  items: Rect[];
  summary: Rect;
  coins: Rect[];
  clear: Rect;
  give: Rect;
}

function grid(area: Rect, count: number, h: number): Rect[] {
  const w = (area.w - GAP * (COLS - 1)) / COLS;
  return Array.from({ length: count }, (_, i) => ({
    x: area.x + (i % COLS) * (w + GAP),
    y: area.y + Math.floor(i / COLS) * (h + GAP),
    w,
    h,
  }));
}

/** Where everything sits: the customer on top, then the bag, then the shelves (or the change tray). */
export function layoutFor(view: View): Layout {
  const w = view.width - PAD * 2;
  const card: Rect = { x: PAD, y: view.top + 50, w, h: CARD_H };
  const bag: Rect = { x: PAD, y: card.y + card.h + GAP, w, h: BAG_H };
  const top = bag.y + bag.h + GAP + 4;
  const room = view.bottom - top;
  const tileH = Math.min(96, (room - GAP) / 2);
  const items = grid({ x: PAD, y: top, w, h: room }, ITEMS.length, tileH);
  const summary: Rect = { x: PAD, y: top, w, h: SUMMARY_H };
  const coinArea: Rect = { x: PAD, y: top + SUMMARY_H + GAP, w, h: room };
  const all = grid(coinArea, DENOMS.length + 1, COIN_H);
  const coins = all.slice(0, DENOMS.length);
  const lastRow = (all[all.length - 1]?.y ?? coinArea.y) + COIN_H;
  const give: Rect = { x: PAD, y: lastRow + GAP, w, h: GIVE_H };
  return { card, bag, items, summary, coins, clear: all[DENOMS.length] ?? give, give };
}
