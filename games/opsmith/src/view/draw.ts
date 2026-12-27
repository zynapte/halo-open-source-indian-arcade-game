import {
  drawHintButton,
  drawPuzzleHeader,
  drawPuzzlePopups,
  type PuzzlePopup,
  drawText,
  OP_SYMBOL,
  roundRect,
  type Rect,
  type View,
} from '@halo/game-utils';
import { CONFIG, RUN } from '../config';
import { left, type GameState } from '../logic/game';
import type { Layout } from './layout';

type Ctx = CanvasRenderingContext2D;
const FONT = '"Space Grotesk", system-ui, sans-serif';
const C = CONFIG.colors;

export interface Frame {
  state: GameState;
  layout: Layout;
  shakeMs: number;
  flashMs: number;
  popups: readonly PuzzlePopup[];
}

function drawNumber(g: Ctx, r: Rect, value: number): void {
  roundRect(g, { ...r, y: r.y + 4 }, 14);
  g.fillStyle = C.boxEdge;
  g.fill();
  roundRect(g, r, 14);
  g.fillStyle = C.box;
  g.fill();
  drawText(
    g,
    String(value),
    { x: r.x + r.w / 2, y: r.y + r.h / 2 },
    { font: `800 ${Math.round(r.h * 0.46)}px ${FONT}`, color: C.boxInk },
  );
}

function drawGap(g: Ctx, r: Rect, op: string | null, selected: boolean): void {
  roundRect(g, r, 12);
  g.fillStyle = C.gap;
  g.fill();
  if (selected) {
    g.lineWidth = 3;
    g.strokeStyle = C.accent;
    g.stroke();
  }
  const at = { x: r.x + r.w / 2, y: r.y + r.h / 2 };
  const font = `800 ${Math.round(r.h * 0.55)}px ${FONT}`;
  drawText(g, op ?? '?', at, { font, color: op ? C.accent : C.gapEdge });
}

function drawEquation(g: Ctx, f: Frame): void {
  const { state: s, layout } = f;
  const shake = f.shakeMs > 0 ? Math.sin(f.shakeMs / 24) * 8 * (f.shakeMs / 420) : 0;
  g.save();
  g.translate(shake, 0);
  s.puzzle.numbers.forEach((n, i) => drawNumber(g, layout.numbers[i] as Rect, n));
  layout.gaps.forEach((r, i) => {
    const op = s.fills[i] ?? null;
    drawGap(
      g,
      r,
      op ? OP_SYMBOL[op] : null,
      s.selected === i && op === null && s.run.phase === 'playing',
    );
  });
  g.restore();
}

function drawKeys(g: Ctx, f: Frame): void {
  const { state: s, layout } = f;
  layout.keys.forEach(({ op, rect }) => {
    const remaining = left(s, op);
    const off = remaining <= 0 || s.run.phase !== 'playing';
    roundRect(g, { ...rect, y: rect.y + 5 }, 18);
    g.fillStyle = off ? C.hole : C.keyEdge;
    g.fill();
    roundRect(g, rect, 18);
    g.fillStyle = off ? C.hole : C.key;
    g.fill();
    const at = { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 };
    drawText(g, OP_SYMBOL[op], at, {
      font: `800 ${Math.round(rect.h * 0.5)}px ${FONT}`,
      color: off ? C.muted : C.keyInk,
    });
    if (Number.isFinite(remaining)) {
      drawText(
        g,
        `x${remaining}`,
        { x: rect.x + rect.w - 14, y: rect.y + 14 },
        { font: `800 13px ${FONT}`, color: off ? C.muted : C.keyInk },
      );
    }
  });
}

export function drawFrame(g: Ctx, view: View, f: Frame): void {
  g.fillStyle = C.bg;
  g.fillRect(0, 0, view.width, view.height);
  const header = { area: f.layout.header, noun: 'PUZZLE', dailyTotal: RUN.dailyPuzzles };
  drawPuzzleHeader(g, C, header, f.state.run);
  drawText(g, 'TARGET', f.layout.targetLabel, { font: `800 15px ${FONT}`, color: C.muted });
  drawText(g, String(f.state.puzzle.target), f.layout.targetNumber, {
    font: `800 84px ${FONT}`,
    color: C.ink,
  });
  drawEquation(g, f);
  drawKeys(g, f);
  const { hints, phase } = f.state.run;
  drawHintButton(g, C, f.layout.hint, { hints, playing: phase === 'playing' });
  if (f.flashMs > 0) {
    g.fillStyle = `rgba(125,227,163,${0.14 * (f.flashMs / 500)})`;
    g.fillRect(0, 0, view.width, view.height);
  }
  drawPuzzlePopups(g, C.good, f.popups);
}
