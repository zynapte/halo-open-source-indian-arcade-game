import { drawButton, drawText, inside, roundRect, type Point, type Rect } from '@halo/game-utils';
import type { View } from '@halo/game-utils';
import { CONFIG } from './config';
import { isRevealed, masked, type GameState } from './logic/game';

const ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
const KEY_GAP = 6;
const KEY_H = 46;
const SIDE = 12;

export interface Key {
  letter: string;
  rect: Rect;
}

export interface Layout {
  gallows: Rect;
  word: Rect;
  keys: Key[];
  hint: Rect;
}

/** Gallows on top, the word under it, a QWERTY keyboard and the hint button at the bottom. */
export function computeLayout(view: View): Layout {
  const keyW = Math.floor((view.width - SIDE * 2 - KEY_GAP * 9) / 10);
  const rowsH = ROWS.length * (KEY_H + KEY_GAP);
  const hintH = 44;
  const bottom = view.bottom - hintH - KEY_GAP;
  const keysTop = bottom - rowsH;
  const keys: Key[] = [];
  ROWS.forEach((row, r) => {
    const rowW = row.length * keyW + (row.length - 1) * KEY_GAP;
    const x0 = (view.width - rowW) / 2;
    [...row].forEach((letter, i) => {
      keys.push({
        letter,
        rect: {
          x: x0 + i * (keyW + KEY_GAP),
          y: keysTop + r * (KEY_H + KEY_GAP),
          w: keyW,
          h: KEY_H,
        },
      });
    });
  });
  const word: Rect = { x: SIDE, y: keysTop - 70, w: view.width - SIDE * 2, h: 56 };
  const gallowsTop = view.top + 36;
  return {
    gallows: {
      x: SIDE,
      y: gallowsTop,
      w: view.width - SIDE * 2,
      h: Math.max(120, word.y - gallowsTop - 8),
    },
    word,
    keys,
    hint: { x: SIDE, y: bottom + KEY_GAP, w: view.width - SIDE * 2, h: hintH },
  };
}

export function keyAt(layout: Layout, p: Point): string | null {
  return layout.keys.find((key) => inside(key.rect, p))?.letter ?? null;
}

type Ctx = CanvasRenderingContext2D;

const stroke = (ctx: Ctx, color: string, width: number): void => {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
};

function drawFrame(ctx: Ctx, at: { x: number; top: number; base: number; unit: number }): void {
  stroke(ctx, CONFIG.colors.muted, 5);
  ctx.beginPath();
  ctx.moveTo(at.x - 30, at.base);
  ctx.lineTo(at.x + 80, at.base);
  ctx.moveTo(at.x, at.base);
  ctx.lineTo(at.x, at.top);
  ctx.lineTo(at.x + 80, at.top);
  ctx.lineTo(at.x + 80, at.top + at.unit);
  ctx.stroke();
}

const PARTS = 6;

/** Head, body, two arms, two legs: one shown per wrong guess. */
function drawBody(ctx: Ctx, at: { cx: number; head: number; unit: number }, count: number): void {
  const { cx, head, unit } = at;
  stroke(ctx, CONFIG.colors.ink, 4);
  const line = (x1: number, y1: number, x2: number, y2: number): void => {
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
  };
  const parts: (() => void)[] = [
    () => ctx.arc(cx, head, unit, 0, Math.PI * 2),
    () => line(cx, head + unit, cx, head + unit * 4),
    () => line(cx, head + unit * 1.8, cx - unit * 1.6, head + unit * 3.2),
    () => line(cx, head + unit * 1.8, cx + unit * 1.6, head + unit * 3.2),
    () => line(cx, head + unit * 4, cx - unit * 1.4, head + unit * 6),
    () => line(cx, head + unit * 4, cx + unit * 1.4, head + unit * 6),
  ];
  parts.slice(0, count).forEach((part) => {
    ctx.beginPath();
    part();
    ctx.stroke();
  });
}

/** Body parts to show: the six of the figure are spread over however many wrong guesses the mode allows. */
export const bodyParts = (state: GameState): number =>
  Math.min(PARTS, Math.ceil((state.wrong * PARTS) / state.maxWrong));

/** Gallows frame plus one body part per wrong guess. */
export function drawGallows(ctx: Ctx, area: Rect, wrong: number): void {
  const size = Math.min(area.w, area.h);
  const x = area.x + (area.w - size) / 2 + size * 0.15;
  const top = area.y + size * 0.05;
  const unit = (area.h - 8) / 10;
  ctx.save();
  drawFrame(ctx, { x, top, base: area.y + area.h - 4, unit });
  drawBody(ctx, { cx: x + 80, head: top + unit * 2, unit }, wrong);
  ctx.restore();
}

export function drawWord(ctx: Ctx, area: Rect, state: GameState): void {
  const letters = masked(state);
  const cell = Math.min(40, (area.w - (letters.length - 1) * 6) / letters.length);
  const total = letters.length * cell + (letters.length - 1) * 6;
  const x0 = area.x + (area.w - total) / 2;
  const lost = state.status === 'lost';
  letters.forEach((letter, i) => {
    const x = x0 + i * (cell + 6);
    const shown = letter !== '_' ? letter : lost ? (state.word[i] ?? '') : '';
    ctx.fillStyle = CONFIG.colors.border;
    ctx.fillRect(x, area.y + area.h - 6, cell, 3);
    if (!shown) return;
    const color = letter === '_' ? CONFIG.colors.bad : CONFIG.colors.text;
    drawText(
      ctx,
      shown,
      { x: x + cell / 2, y: area.y + area.h - 26 },
      { font: `700 ${Math.round(cell * 0.9)}px "Space Grotesk", system-ui, sans-serif`, color },
    );
  });
}

export function drawKeys(ctx: Ctx, layout: Layout, state: GameState): void {
  for (const { letter, rect } of layout.keys) {
    const used = isRevealed(state, letter);
    const hit = used && state.word.includes(letter);
    const fill = !used
      ? CONFIG.colors.panel
      : hit
        ? 'rgba(52,211,153,0.18)'
        : 'rgba(255,77,109,0.14)';
    const color = !used ? CONFIG.colors.text : hit ? CONFIG.colors.good : CONFIG.colors.muted;
    drawButton(ctx, rect, letter, {
      fill,
      stroke: used ? undefined : CONFIG.colors.border,
      text: color,
      radius: 10,
      font: '700 18px "Space Grotesk", system-ui, sans-serif',
    });
  }
}

export function drawHeader(ctx: Ctx, view: View, state: GameState): void {
  const y = view.top + 10;
  drawText(
    ctx,
    state.category.toUpperCase(),
    { x: view.width / 2, y },
    { font: '700 13px Inter, system-ui, sans-serif', color: CONFIG.colors.accent },
  );
  const lives = state.maxWrong - state.wrong;
  drawText(
    ctx,
    `${lives} ${lives === 1 ? 'life' : 'lives'}`,
    { x: 16, y },
    {
      font: '600 13px Inter, system-ui, sans-serif',
      color: lives <= 2 ? CONFIG.colors.bad : CONFIG.colors.muted,
      align: 'left',
    },
  );
  drawText(
    ctx,
    `Streak ${state.streak}`,
    { x: view.width - 16, y },
    { font: '600 13px Inter, system-ui, sans-serif', color: CONFIG.colors.muted, align: 'right' },
  );
}

export function drawBanner(ctx: Ctx, view: View, state: GameState): void {
  if (state.status !== 'won' && state.status !== 'lost') return;
  const won = state.status === 'won';
  const rect = { x: view.width / 2 - 120, y: view.top + 70, w: 240, h: 54 };
  roundRect(ctx, rect, 14);
  ctx.fillStyle = won ? 'rgba(52,211,153,0.92)' : 'rgba(255,77,109,0.92)';
  ctx.fill();
  drawText(
    ctx,
    won ? `Solved  +${state.lastGain}` : 'Out of lives',
    { x: view.width / 2, y: rect.y + rect.h / 2 },
    { font: '700 18px "Space Grotesk", system-ui, sans-serif', color: '#0B0B12' },
  );
}
