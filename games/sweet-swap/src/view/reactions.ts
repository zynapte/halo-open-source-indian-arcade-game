import { CONFIG } from '../config';
import type { Board, ClearResult } from '../logic/types';
import type { Effects } from './effects';
import { cellCenter, type Layout } from './layout';

const PRAISE: readonly string[] = ['', '', '', 'Sweet!', 'Tasty!', 'Delicious!', 'Divine!'];
const GOLD = '#FFD23F';

export const praiseFor = (cascade: number): string =>
  PRAISE[Math.min(cascade, PRAISE.length - 1)] ?? '';

const colorOf = (board: Board, i: number): string =>
  CONFIG.colors.kinds[board[i]?.kind ?? 0] ?? '#FFFFFF';

/** Shards for every cleared sweet, a score popup, a flash and a shake that grow with the chain. */
export function clearEffects(
  scene: { fx: Effects; layout: Layout },
  board: Board,
  result: ClearResult,
  cascade: number,
): void {
  const { fx, layout } = scene;
  let sx = 0;
  let sy = 0;
  for (const i of result.cleared) {
    const c = cellCenter(layout, i);
    fx.shatter(c, colorOf(board, i), layout.cell);
    sx += c.x;
    sy += c.y;
  }
  const n = Math.max(1, result.cleared.length);
  const mid = { x: sx / n, y: sy / n };
  const label = cascade > 1 ? `${cascade}x  +${result.points}` : `+${result.points}`;
  fx.popup(mid, label, cascade > 2 ? GOLD : '#FFFFFF', 18 + Math.min(10, cascade * 2));
  const praise = praiseFor(cascade);
  if (praise)
    fx.popup(
      { x: layout.board.x + layout.board.w / 2, y: layout.board.y + layout.board.h * 0.32 },
      praise,
      GOLD,
      34,
    );
  fx.shake(Math.min(10, result.cleared.length * 0.5 + cascade * 1.2));
  if (cascade >= 3) fx.flash = 0.25;
}

/** Sparkles and a ring where a new special sweet is born. */
export function createdEffects(fx: Effects, layout: Layout, result: ClearResult): void {
  for (const i of result.created.keys()) {
    const c = cellCenter(layout, i);
    fx.ring(c, GOLD, layout.cell * 0.9);
    fx.glint(c, '#FFFFFF', layout.cell * 0.7);
    fx.sparks(c, GOLD, 10, layout.cell * 3);
  }
}

/** Beams along rows and columns, blast rings, and lightning from colour bombs. */
export function fireEffects(fx: Effects, layout: Layout, result: ClearResult): void {
  for (const { at, special } of result.fires) {
    const c = cellCenter(layout, at);
    const half = layout.cell * 0.5;
    if (special === 'h')
      fx.beam(
        { x: layout.board.x - half, y: c.y },
        { x: layout.board.x + layout.board.w + half, y: c.y },
        '#FFFFFF',
        layout.cell * 0.5,
      );
    if (special === 'v')
      fx.beam(
        { x: c.x, y: layout.board.y - half },
        { x: c.x, y: layout.board.y + layout.board.h + half },
        '#FFFFFF',
        layout.cell * 0.5,
      );
    if (special === 'wrap') {
      fx.ring(c, '#FFB347', layout.cell * 2.4);
      fx.sparks(c, '#FFB347', 16, layout.cell * 5);
      fx.shake(9);
    }
    if (special === 'bomb') bombBolts(fx, c, result, layout);
  }
}

function bombBolts(
  fx: Effects,
  from: { x: number; y: number },
  result: ClearResult,
  layout: Layout,
): void {
  fx.flash = 0.45;
  fx.shake(12);
  result.cleared.slice(0, 16).forEach((i) => fx.bolt(from, cellCenter(layout, i), '#C7B8FF'));
}

/** Confetti across the board when a level is cleared. */
export function levelClearEffects(fx: Effects, layout: Layout): void {
  for (let i = 0; i < 36; i += 1) {
    const at = {
      x: layout.board.x + Math.random() * layout.board.w,
      y: layout.board.y + Math.random() * layout.board.h * 0.6,
    };
    fx.sparks(
      at,
      CONFIG.colors.kinds[i % CONFIG.colors.kinds.length] ?? '#FFFFFF',
      2,
      layout.cell * 4,
    );
  }
  fx.flash = 0.5;
  fx.shake(8);
}
