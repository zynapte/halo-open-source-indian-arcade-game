import { drawText, roundRect, type Point, type Rect } from './canvas-draw';
import type { PuzzlePopup } from './puzzle-game';

type Ctx = CanvasRenderingContext2D;
const FONT = '"Space Grotesk", system-ui, sans-serif';

export interface PuzzleHudColors {
  bg: string;
  ink: string;
  muted: string;
  good: string;
  hole: string;
}

export interface PuzzleHudRun {
  mode: string;
  level: number;
  score: number;
  streak: number;
  solved: number;
  strikes: number;
  strikeLimit: number;
  timeLeftMs: number | null;
}

export interface PuzzleHeader {
  area: Rect;
  /** What one round is called, e.g. `PUZZLE`. */
  noun: string;
  dailyTotal: number;
}

function stat(
  g: Ctx,
  colors: PuzzleHudColors,
  [label, value]: [string, string],
  at: Point & { align: CanvasTextAlign },
): void {
  drawText(g, label, at, { font: `700 11px ${FONT}`, color: colors.muted, align: at.align });
  drawText(
    g,
    value,
    { x: at.x, y: at.y + 24 },
    { font: `800 24px ${FONT}`, color: colors.ink, align: at.align },
  );
}

function limit(run: PuzzleHudRun): [string, string] {
  if (run.timeLeftMs !== null) return ['TIME', `${Math.ceil(run.timeLeftMs / 1000)}s`];
  if (run.mode === 'classic') return ['MISTAKES', `${run.strikes} / ${run.strikeLimit}`];
  return ['SOLVED', String(run.solved)];
}

/** Score, round number with streak, and whatever limits the run. */
export function drawPuzzleHeader(
  g: Ctx,
  colors: PuzzleHudColors,
  header: PuzzleHeader,
  run: PuzzleHudRun,
): void {
  const { x, w } = header.area;
  const y = header.area.y + 8;
  const round = `${header.noun} ${run.level}`;
  const label = run.mode === 'daily' ? `${round} OF ${header.dailyTotal}` : round;
  stat(g, colors, ['SCORE', run.score.toLocaleString()], { x, y, align: 'left' });
  const streak = run.streak > 1 ? `x${run.streak}` : '-';
  stat(g, colors, [label, streak], { x: x + w / 2, y, align: 'center' });
  stat(g, colors, limit(run), { x: x + w, y, align: 'right' });
}

export function drawHintButton(
  g: Ctx,
  colors: PuzzleHudColors,
  rect: Rect,
  look: { hints: number; playing: boolean },
): void {
  const on = look.hints > 0 && look.playing;
  roundRect(g, rect, 23);
  g.fillStyle = on ? colors.ink : colors.hole;
  g.fill();
  drawText(
    g,
    `HINT  ${look.hints}`,
    { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 },
    { font: `800 15px ${FONT}`, color: on ? colors.bg : colors.muted },
  );
}

export function drawPuzzlePopups(g: Ctx, color: string, popups: readonly PuzzlePopup[]): void {
  popups.forEach((p) => {
    g.globalAlpha = Math.min(1, p.ttl / 400);
    drawText(
      g,
      p.text,
      { x: p.x, y: p.y - (1 - Math.min(1, p.ttl / 900)) * 40 },
      { font: `800 24px ${FONT}`, color },
    );
  });
  g.globalAlpha = 1;
}
