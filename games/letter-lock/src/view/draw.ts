import { drawText, inside, roundRect, type Point, type Rect, type View } from '@halo/game-utils';
import { CONFIG } from '../config';
import type { GameState, Mark } from '../logic/game';
import type { Key } from './layout';

type Ctx = CanvasRenderingContext2D;

const FONT = '"Space Grotesk", system-ui, sans-serif';

export const keyAt = (keys: readonly Key[], p: Point): string | null =>
  keys.find((k) => inside(k.rect, p))?.id ?? null;

const fillFor = (mark: Mark | null, letter: string): string => {
  if (mark) return CONFIG.colors[mark];
  return letter ? CONFIG.colors.filled : 'transparent';
};

export interface TileLook {
  letter: string;
  mark: Mark | null;
  /** 0..1 flip progress; the colour switches at the half-way point. */
  flip: number;
  shake: number;
}

export function drawTile(ctx: Ctx, rect: Rect, look: TileLook): void {
  const shown = look.flip >= 0.5 ? look.mark : null;
  const scaleY = look.flip > 0 && look.flip < 1 ? Math.abs(Math.cos(look.flip * Math.PI)) : 1;
  ctx.save();
  ctx.translate(rect.x + rect.w / 2 + look.shake, rect.y + rect.h / 2);
  ctx.scale(1, Math.max(0.02, scaleY));
  const box = { x: -rect.w / 2, y: -rect.h / 2, w: rect.w, h: rect.h };
  roundRect(ctx, box, 6);
  const fill = fillFor(shown, look.letter);
  if (fill !== 'transparent') {
    ctx.fillStyle = fill;
    ctx.fill();
  } else {
    ctx.strokeStyle = CONFIG.colors.border;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
  drawText(
    ctx,
    look.letter,
    { x: rect.x + rect.w / 2 + look.shake, y: rect.y + rect.h / 2 + 1 },
    {
      font: `800 ${Math.round(rect.h * 0.55)}px ${FONT}`,
      color: CONFIG.colors.text,
    },
  );
}

export function drawKeys(ctx: Ctx, keys: readonly Key[], marks: Record<string, Mark>): void {
  for (const key of keys) {
    const mark = marks[key.id];
    roundRect(ctx, key.rect, 6);
    ctx.fillStyle = mark ? CONFIG.colors[mark] : CONFIG.colors.key;
    ctx.fill();
    const label = key.id === 'DEL' ? 'DEL' : key.id === 'ENTER' ? 'ENTER' : key.id;
    drawText(
      ctx,
      label,
      { x: key.rect.x + key.rect.w / 2, y: key.rect.y + key.rect.h / 2 + 1 },
      {
        font: `700 ${key.id.length > 1 ? 12 : 18}px ${FONT}`,
        color: CONFIG.colors.text,
      },
    );
  }
}

export function drawHeader(ctx: Ctx, view: View, state: GameState): void {
  const y = view.top + 16;
  const font = `700 14px ${FONT}`;
  const round = state.mode === 'daily' ? 'Daily word' : `Word ${state.round + 1}`;
  drawText(ctx, round, { x: 16, y }, { font, color: CONFIG.colors.text, align: 'left' });
  drawText(
    ctx,
    `${state.score} pts`,
    { x: view.width - 16, y },
    { font, color: CONFIG.colors.muted, align: 'right' },
  );
  if (state.streak > 1)
    drawText(
      ctx,
      `Streak ${state.streak}`,
      { x: view.width / 2, y },
      { font, color: CONFIG.colors.present },
    );
}

/** A short banner over the grid ("Not in word list", "Great", the answer after a loss). */
export function drawMessage(ctx: Ctx, view: View, text: string): void {
  if (!text) return;
  ctx.font = `800 15px ${FONT}`;
  const w = ctx.measureText(text).width + 32;
  const box = { x: (view.width - w) / 2, y: view.top + 46, w, h: 36 };
  roundRect(ctx, box, 8);
  ctx.fillStyle = CONFIG.colors.text;
  ctx.fill();
  drawText(
    ctx,
    text,
    { x: view.width / 2, y: box.y + box.h / 2 + 1 },
    { font: `800 15px ${FONT}`, color: CONFIG.colors.bg },
  );
}
