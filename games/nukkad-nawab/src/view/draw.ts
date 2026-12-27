import { drawText, roundRect, type Rect } from '@halo/game-utils';
import { CONFIG, ITEMS } from '../config';
import type { Customer } from '../logic/types';

type Ctx = CanvasRenderingContext2D;
export const FONT = '"Space Grotesk", system-ui, sans-serif';
const C = CONFIG.colors;

export function panel(g: Ctx, rect: Rect, fill: string, radius = 14): void {
  roundRect(g, rect, radius);
  g.fillStyle = fill;
  g.fill();
}

export function label(
  g: Ctx,
  text: string,
  at: { x: number; y: number },
  style: { font: string; color: string; align?: CanvasTextAlign },
): void {
  drawText(g, text, at, {
    font: `${style.font} ${FONT}`,
    color: style.color,
    align: style.align ?? 'left',
  });
}

function drawPatience(g: Ctx, card: Rect, c: Customer): void {
  const part = Math.max(0, c.patience / c.maxPatience);
  const bar: Rect = { x: card.x + 14, y: card.y + card.h - 18, w: card.w - 28, h: 8 };
  panel(g, bar, 'rgba(255,255,255,0.14)', 4);
  if (part <= 0) return;
  const color = part > 0.5 ? C.good : part > 0.25 ? C.gold : C.bad;
  panel(g, { ...bar, w: Math.max(8, bar.w * part) }, color, 4);
}

function drawOrder(g: Ctx, card: Rect, c: Customer): void {
  g.fillStyle = C.panel2;
  g.beginPath();
  g.arc(card.x + 38, card.y + 40, 24, 0, Math.PI * 2);
  g.fill();
  label(g, 'Wants', { x: card.x + 76, y: card.y + 26 }, { font: '600 12px', color: C.muted });
  c.order.slice(0, 4).forEach((line, i) => {
    const item = ITEMS[line.item];
    if (!item) return;
    label(
      g,
      `${line.qty} x ${item.name}`,
      { x: card.x + 76, y: card.y + 46 + i * 20 },
      { font: '700 15px', color: C.text },
    );
  });
  label(
    g,
    `Bill ${c.total}`,
    { x: card.x + card.w - 16, y: card.y + 26 },
    { font: '800 18px', color: C.gold, align: 'right' },
  );
  label(
    g,
    `Paid ${c.paid}`,
    { x: card.x + card.w - 16, y: card.y + 50 },
    { font: '600 13px', color: C.muted, align: 'right' },
  );
}

/** The customer at the counter: a round face, what they want, the bill and a patience bar. */
export function drawCustomer(g: Ctx, card: Rect, c: Customer | null, shake: number): void {
  const dx = Math.sin(shake * 60) * shake * 8;
  g.save();
  g.translate(dx, 0);
  panel(g, card, C.panel);
  if (!c) {
    label(
      g,
      'Next customer...',
      { x: card.x + card.w / 2, y: card.y + card.h / 2 },
      { font: '700 16px', color: C.muted, align: 'center' },
    );
    g.restore();
    return;
  }
  drawOrder(g, card, c);
  drawPatience(g, card, c);
  g.restore();
}

/** What is in the bag so far, as small coloured chips. */
export function drawBag(g: Ctx, rect: Rect, bag: readonly number[]): void {
  panel(g, rect, 'rgba(255,255,255,0.08)', 10);
  let x = rect.x + 12;
  ITEMS.forEach((item, i) => {
    const n = bag[i] ?? 0;
    if (n === 0) return;
    g.fillStyle = item.color;
    g.beginPath();
    g.arc(x + 9, rect.y + rect.h / 2, 9, 0, Math.PI * 2);
    g.fill();
    label(g, `x${n}`, { x: x + 22, y: rect.y + rect.h / 2 }, { font: '700 14px', color: C.text });
    x += 58;
  });
  if (x === rect.x + 12)
    label(g, 'Bag is empty', { x, y: rect.y + rect.h / 2 }, { font: '600 13px', color: C.muted });
}

/** One shelf tile: the item's colour and letters, its name and its price. */
export function drawTile(g: Ctx, rect: Rect, index: number): void {
  const item = ITEMS[index];
  if (!item) return;
  panel(g, rect, C.panel);
  const cx = rect.x + rect.w / 2;
  g.fillStyle = item.color;
  g.beginPath();
  g.arc(cx, rect.y + rect.h * 0.38, Math.min(rect.w, rect.h) * 0.24, 0, Math.PI * 2);
  g.fill();
  label(
    g,
    item.glyph,
    { x: cx, y: rect.y + rect.h * 0.38 },
    { font: '800 18px', color: '#1c2463', align: 'center' },
  );
  label(
    g,
    item.name,
    { x: cx, y: rect.y + rect.h * 0.74 },
    { font: '700 12px', color: C.text, align: 'center' },
  );
  label(
    g,
    String(item.price),
    { x: cx, y: rect.y + rect.h * 0.9 },
    { font: '700 12px', color: C.gold, align: 'center' },
  );
}
