import {
  drawHintButton,
  drawPuzzleHeader,
  drawPuzzlePopups,
  type PuzzlePopup,
  drawText,
  roundRect,
  type Rect,
  type View,
} from '@halo/game-utils';
import { CONFIG } from '../config';
import { OP_SYMBOL } from '../logic/expression';
import type { GameState } from '../logic/game';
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
  clockMs: number;
}

function drawBox(g: Ctx, r: Rect, fixed: boolean, text: string | null): void {
  roundRect(g, { ...r, y: r.y + 4 }, 14);
  g.fillStyle = C.boxEdge;
  g.fill();
  roundRect(g, r, 14);
  g.fillStyle = C.box;
  g.fill();
  const font = `800 ${Math.round(r.h * 0.46)}px ${FONT}`;
  if (text !== null)
    drawText(
      g,
      text,
      { x: r.x + r.w / 2, y: r.y + r.h / 2 },
      { font, color: fixed ? C.boxInk : C.tileText },
    );
  else drawText(g, '_', { x: r.x + r.w / 2, y: r.y + r.h * 0.72 }, { font, color: C.ghost });
}

function drawEquation(g: Ctx, f: Frame): void {
  const { state: s, layout } = f;
  const shake = f.shakeMs > 0 ? Math.sin(f.shakeMs / 24) * 8 * (f.shakeMs / 420) : 0;
  g.save();
  g.translate(shake, 0);
  let blank = 0;
  s.puzzle.slots.forEach((slot, i) => {
    const box = layout.boxes[i] as Rect;
    if (slot !== null) return drawBox(g, box, true, String(slot));
    const tile = s.tiles.find((t) => t.id === s.fills[blank]);
    blank += 1;
    drawBox(g, box, false, tile ? String(tile.value) : null);
  });
  const size = (layout.boxes[0] as Rect).h;
  layout.ops.forEach((p, i) =>
    drawText(g, OP_SYMBOL[s.puzzle.ops[i] ?? '+'], p, {
      font: `800 ${Math.round(size * 0.5)}px ${FONT}`,
      color: C.ink,
    }),
  );
  g.restore();
}

function drawTray(g: Ctx, f: Frame): void {
  const { state: s, layout } = f;
  s.tiles.forEach((tile) => {
    const r = layout.tray[tile.id] as Rect;
    const placed = s.fills.includes(tile.id);
    roundRect(g, r, 16);
    if (placed) {
      g.fillStyle = C.hole;
      g.fill();
      return;
    }
    roundRect(g, { ...r, y: r.y + 5 }, 16);
    g.fillStyle = C.tileEdge;
    g.fill();
    roundRect(g, r, 16);
    g.fillStyle = C.tile;
    g.fill();
    drawText(
      g,
      String(tile.value),
      { x: r.x + r.w / 2, y: r.y + r.h / 2 },
      { font: `800 ${Math.round(r.h * 0.46)}px ${FONT}`, color: C.tileText },
    );
  });
}

export function drawFrame(g: Ctx, view: View, f: Frame): void {
  g.fillStyle = C.bg;
  g.fillRect(0, 0, view.width, view.height);
  const header = { area: f.layout.header, noun: 'PUZZLE', dailyTotal: CONFIG.dailyPuzzles };
  drawPuzzleHeader(g, C, header, f.state);
  drawText(g, 'TARGET', f.layout.targetLabel, { font: `800 15px ${FONT}`, color: C.muted });
  drawText(g, String(f.state.puzzle.target), f.layout.targetNumber, {
    font: `800 84px ${FONT}`,
    color: C.ink,
  });
  drawEquation(g, f);
  drawTray(g, f);
  const { hints, phase } = f.state;
  drawHintButton(g, C, f.layout.hint, { hints, playing: phase === 'playing' });
  if (f.flashMs > 0) {
    g.fillStyle = `rgba(94,230,168,${0.14 * (f.flashMs / 500)})`;
    g.fillRect(0, 0, view.width, view.height);
  }
  drawPuzzlePopups(g, C.good, f.popups);
}
