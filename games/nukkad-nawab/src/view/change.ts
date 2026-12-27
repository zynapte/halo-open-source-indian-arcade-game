import type { Rect } from '@halo/game-utils';
import { CONFIG, DENOMS } from '../config';
import type { Layout } from './layout';
import { label, panel } from './draw';

type Ctx = CanvasRenderingContext2D;
const C = CONFIG.colors;

function drawCoins(g: Ctx, lay: Layout, tray: readonly number[]): void {
  lay.coins.forEach((rect, i) => {
    panel(g, rect, C.panel);
    const cx = rect.x + rect.w / 2;
    label(
      g,
      String(DENOMS[i] ?? 0),
      { x: cx, y: rect.y + rect.h * 0.44 },
      { font: '800 22px', color: C.gold, align: 'center' },
    );
    const n = tray[i] ?? 0;
    if (n > 0)
      label(
        g,
        `x${n}`,
        { x: cx, y: rect.y + rect.h * 0.78 },
        { font: '700 13px', color: C.good, align: 'center' },
      );
  });
}

/** The change tray: how much is owed, how much is on the tray, the coins and notes, and Give. */
export function drawChange(
  g: Ctx,
  lay: Layout,
  view: { change: number; tray: readonly number[]; sum: number },
): void {
  const s: Rect = lay.summary;
  panel(g, s, C.panel2);
  label(
    g,
    `Give back ${view.change}`,
    { x: s.x + 16, y: s.y + s.h / 2 },
    { font: '800 18px', color: C.text },
  );
  const ok = view.sum === view.change;
  label(
    g,
    `Tray ${view.sum}`,
    { x: s.x + s.w - 16, y: s.y + s.h / 2 },
    {
      font: '800 18px',
      color: ok ? C.good : view.sum > view.change ? C.bad : C.gold,
      align: 'right',
    },
  );
  drawCoins(g, lay, view.tray);
  panel(g, lay.clear, C.panel2);
  label(
    g,
    'Clear',
    { x: lay.clear.x + lay.clear.w / 2, y: lay.clear.y + lay.clear.h / 2 },
    { font: '700 16px', color: C.muted, align: 'center' },
  );
  panel(g, lay.give, ok ? C.good : C.panel2);
  label(
    g,
    'Give',
    { x: lay.give.x + lay.give.w / 2, y: lay.give.y + lay.give.h / 2 },
    { font: '800 20px', color: ok ? '#0c3b22' : C.muted, align: 'center' },
  );
}
