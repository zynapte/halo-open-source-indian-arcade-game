import { CONFIG } from '../config';
import { getLetterPoints } from '../logic/letters';
import type { GameState } from '../logic/state';
import { drawPanel, drawRoundRect, drawTile } from './draw-helpers';
import type { Layout, Rect } from './layout';

type Ctx = CanvasRenderingContext2D;

export function drawStats(ctx: Ctx, layout: Layout, state: GameState): void {
  const blitz = state.mode === 'blitz';
  drawPanel(ctx, layout.stats[0] as Rect, 'Score', state.score.toLocaleString());
  drawPanel(ctx, layout.stats[1] as Rect, 'Words', String(state.wordsCleared));
  const third = blitz ? `${Math.max(0, Math.ceil(state.timeLeftMs / 1000))}s` : String(state.level);
  drawPanel(ctx, layout.stats[2] as Rect, blitz ? 'Time' : 'Level', third);
}

function label(ctx: Ctx, text: string, r: Rect): void {
  ctx.fillStyle = CONFIG.colors.textMuted;
  ctx.font = 'bold 10px "Inter", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(text, r.x + r.w / 2, r.y + 6);
}

function box(ctx: Ctx, r: Rect, fill: string = CONFIG.colors.surface): void {
  ctx.fillStyle = fill;
  drawRoundRect(ctx, r, 12, { stroke: false });
}

function drawHold(ctx: Ctx, hold: Rect, state: GameState): void {
  box(ctx, hold);
  label(ctx, 'HOLD', hold);
  if (!state.holdLetter) return;
  const size = 34;
  ctx.save();
  ctx.globalAlpha = state.canHold ? 1 : 0.4;
  const tile = { letter: state.holdLetter, points: getLetterPoints(state.holdLetter) };
  drawTile(ctx, { x: hold.x + (hold.w - size) / 2, y: hold.y + 22, size }, tile);
  ctx.restore();
}

function drawNext(ctx: Ctx, next: Rect, state: GameState): void {
  box(ctx, next);
  label(ctx, 'NEXT', next);
  state.queue
    .peek()
    .slice(0, 3)
    .forEach((letter, i) => {
      const size = i === 0 ? 34 : 28;
      const x = next.x + next.w / 2 - 56 + i * 40 + (34 - size) / 2;
      const tile = { letter, points: getLetterPoints(letter) };
      drawTile(ctx, { x, y: next.y + 22 + (34 - size) / 2, size }, tile);
    });
}

function drawHintButton(ctx: Ctx, button: Rect, hints: number): void {
  const ready = hints > 0;
  box(ctx, button, ready ? CONFIG.colors.accent : CONFIG.colors.surface);
  ctx.save();
  ctx.fillStyle = ready ? '#fff' : CONFIG.colors.textMuted;
  ctx.font = 'bold 12px "Inter", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('HINT', button.x + button.w / 2, button.y + 8);
  ctx.font = 'bold 24px "Space Grotesk", sans-serif';
  ctx.textBaseline = 'bottom';
  ctx.fillText(String(hints), button.x + button.w / 2, button.y + button.h - 8);
  ctx.restore();
}

/** Hold (tap to swap), the next letters, and the hint button with the hints left. */
export function drawDock(ctx: Ctx, layout: Layout, state: GameState): void {
  drawHold(ctx, layout.hold, state);
  drawNext(ctx, layout.next, state);
  drawHintButton(ctx, layout.hintButton, state.hints);
}

/** Touch tips over the board until the first letter has landed. */
export function drawTips(ctx: Ctx, layout: Layout): void {
  const { board } = layout;
  const lines = [
    'Touch and drag to aim the letter',
    'Flick down to drop it',
    'Tap HINT if you are stuck',
  ];
  const h = lines.length * 26 + 20;
  const y = board.y + board.h * 0.42;
  ctx.save();
  ctx.fillStyle = 'rgba(11,11,18,0.88)';
  drawRoundRect(ctx, { x: board.x + 10, y: y - 14, w: board.w - 20, h }, 14, { stroke: false });
  ctx.fillStyle = CONFIG.colors.text;
  ctx.font = '600 14px "Space Grotesk", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  lines.forEach((line, i) => ctx.fillText(line, board.x + board.w / 2, y + 8 + i * 26));
  ctx.restore();
}
