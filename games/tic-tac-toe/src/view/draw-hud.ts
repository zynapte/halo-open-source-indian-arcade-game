import { drawText, roundRect } from '@halo/game-utils';
import { CONFIG } from '../config';
import type { GameState } from '../logic/types';
import type { BoardLayout } from './layout';

export function drawHud(g: CanvasRenderingContext2D, layout: BoardLayout, state: GameState): void {
  const { hudRect } = layout;

  roundRect(g, hudRect, 14);
  g.fillStyle = 'rgba(23, 31, 51, 0.75)';
  g.fill();
  g.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  g.lineWidth = 1;
  g.stroke();

  const midY = hudRect.y + hudRect.h / 2;

  if (state.mode === 'streak') {
    drawStreakHud(g, hudRect, midY, state);
  } else {
    drawStandardHud(g, hudRect, midY, state);
  }

  drawRecord(g, hudRect, midY, state);
}

function drawStreakHud(
  g: CanvasRenderingContext2D,
  rect: { x: number; w: number },
  midY: number,
  state: GameState,
): void {
  drawText(
    g,
    'SCORE',
    { x: rect.x + 20, y: midY - 14 },
    { font: '600 11px Inter, sans-serif', color: CONFIG.colors.textMuted, align: 'left' },
  );
  drawText(
    g,
    `${state.score}`,
    { x: rect.x + 20, y: midY + 10 },
    { font: '700 20px "Space Grotesk", sans-serif', color: CONFIG.colors.gold, align: 'left' },
  );

  drawText(
    g,
    'STREAK',
    { x: rect.x + rect.w / 2, y: midY - 14 },
    { font: '600 11px Inter, sans-serif', color: CONFIG.colors.textMuted, align: 'center' },
  );
  drawText(
    g,
    `🔥 ${state.streak}`,
    { x: rect.x + rect.w / 2, y: midY + 10 },
    { font: '700 18px "Space Grotesk", sans-serif', color: '#FF7A00', align: 'center' },
  );
}

function drawStandardHud(
  g: CanvasRenderingContext2D,
  rect: { x: number },
  midY: number,
  state: GameState,
): void {
  const titles: Record<string, string> = {
    'ai-hard': 'VS IMPOSSIBLE AI',
    'ai-easy': 'VS CASUAL AI',
    pass2: 'PASS & PLAY (2P)',
    grid5: '5x5 GRID (4-IN-A-ROW)',
  };
  const title = titles[state.mode] ?? 'TIC TAC TOE';
  drawText(
    g,
    title,
    { x: rect.x + 20, y: midY - 14 },
    { font: '700 11px "Space Grotesk", sans-serif', color: CONFIG.colors.xColor, align: 'left' },
  );
  drawText(
    g,
    `ROUND ${state.round}`,
    { x: rect.x + 20, y: midY + 10 },
    { font: '700 18px "Space Grotesk", sans-serif', color: '#FFFFFF', align: 'left' },
  );
}

function drawRecord(
  g: CanvasRenderingContext2D,
  rect: { x: number; w: number },
  midY: number,
  state: GameState,
): void {
  const rightX = rect.x + rect.w - 18;
  drawText(
    g,
    'RECORD',
    { x: rightX, y: midY - 14 },
    { font: '600 11px Inter, sans-serif', color: CONFIG.colors.textMuted, align: 'right' },
  );
  drawText(
    g,
    `X ${state.winsX}  ·  O ${state.winsO}`,
    { x: rightX, y: midY + 10 },
    { font: '600 14px "Space Grotesk", sans-serif', color: '#FFFFFF', align: 'right' },
  );
}
