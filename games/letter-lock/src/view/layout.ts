import type { Rect, View } from '@halo/game-utils';
import { CONFIG } from '../config';

export interface Key {
  /** A letter, `ENTER` or `DEL`. */
  id: string;
  rect: Rect;
}

export interface Layout {
  tiles: Rect[][];
  keys: Key[];
}

const ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
const GAP = 6;
const KEY_H = 50;
const SIDE = 12;
const HEADER = 44;
const WIDE = 1.5;

function keyboard(view: View): { keys: Key[]; top: number } {
  const unit = Math.floor((view.width - SIDE * 2 - GAP * 9) / 10);
  const top = view.bottom - 10 - ROWS.length * (KEY_H + GAP) + GAP;
  const keys: Key[] = [];
  ROWS.forEach((row, r) => {
    const ids = r === 2 ? ['ENTER', ...row, 'DEL'] : [...row];
    const widths = ids.map((id) => (id.length > 1 ? unit * WIDE : unit));
    const total = widths.reduce((a, b) => a + b, 0) + GAP * (ids.length - 1);
    let x = (view.width - total) / 2;
    ids.forEach((id, i) => {
      keys.push({ id, rect: { x, y: top + r * (KEY_H + GAP), w: widths[i] as number, h: KEY_H } });
      x += (widths[i] as number) + GAP;
    });
  });
  return { keys, top };
}

/** Guess grid on top, on-screen keyboard at the bottom. */
export function computeLayout(view: View): Layout {
  const { keys, top } = keyboard(view);
  const areaTop = view.top + HEADER;
  const areaH = top - 14 - areaTop;
  const size = Math.max(
    24,
    Math.min(
      62,
      Math.floor((areaH - GAP * (CONFIG.maxGuesses - 1)) / CONFIG.maxGuesses),
      Math.floor((view.width - 40 - GAP * 4) / CONFIG.length),
    ),
  );
  const gridW = size * CONFIG.length + GAP * (CONFIG.length - 1);
  const gridH = size * CONFIG.maxGuesses + GAP * (CONFIG.maxGuesses - 1);
  const x0 = (view.width - gridW) / 2;
  const y0 = areaTop + Math.max(0, (areaH - gridH) / 2);
  const tiles = Array.from({ length: CONFIG.maxGuesses }, (_, r) =>
    Array.from({ length: CONFIG.length }, (_, c) => ({
      x: x0 + c * (size + GAP),
      y: y0 + r * (size + GAP),
      w: size,
      h: size,
    })),
  );
  return { tiles, keys };
}
