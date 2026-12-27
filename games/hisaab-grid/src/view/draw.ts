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
import { valueAt, type GameState } from '../logic/game';
import type { Layout } from './layout';

type Ctx = CanvasRenderingContext2D;
const FONT = '"Space Grotesk", system-ui, sans-serif';
const C = CONFIG.colors;
const INSET = 2;

export interface Frame {
  state: GameState;
  layout: Layout;
  shakeMs: number;
  flashMs: number;
  popups: readonly PuzzlePopup[];
}

function drawNumberCell(
  g: Ctx,
  r: Rect,
  look: { text: string | null; shape: 'fixed' | 'blank' | 'placed'; selected: boolean },
): void {
  const { text, shape, selected } = look;
  const box = { x: r.x + INSET, y: r.y + INSET, w: r.w - INSET * 2, h: r.h - INSET * 2 };
  roundRect(g, box, 10);
  g.fillStyle = shape === 'fixed' ? C.box : shape === 'placed' ? C.tile : C.blank;
  g.fill();
  if (selected) {
    g.lineWidth = 3;
    g.strokeStyle = C.accent;
    g.stroke();
  }
  const at = { x: r.x + r.w / 2, y: r.y + r.h / 2 };
  const font = `800 ${Math.round(r.h * 0.46)}px ${FONT}`;
  if (text !== null)
    drawText(g, text, at, { font, color: shape === 'fixed' ? C.boxInk : C.tileInk });
}

function drawGrid(g: Ctx, f: Frame): void {
  const { state: s, layout } = f;
  const shake = f.shakeMs > 0 ? Math.sin(f.shakeMs / 24) * 8 * (f.shakeMs / 420) : 0;
  g.save();
  g.translate(shake, 0);
  s.puzzle.cells.forEach((cell, i) => {
    const r = layout.cells[i] as Rect;
    const at = { x: r.x + r.w / 2, y: r.y + r.h / 2 };
    if (cell.kind === 'op' && cell.op) {
      drawText(g, OP_SYMBOL[cell.op], at, {
        font: `800 ${Math.round(r.h * 0.5)}px ${FONT}`,
        color: C.ink,
      });
    } else if (cell.kind === 'eq') {
      drawText(g, '=', at, { font: `800 ${Math.round(r.h * 0.5)}px ${FONT}`, color: C.muted });
    } else if (cell.kind === 'num') {
      const value = valueAt(s, i);
      if (cell.blank < 0)
        return drawNumberCell(g, r, { text: String(cell.value), shape: 'fixed', selected: false });
      const selected = s.selected === cell.blank && value === null && s.run.phase === 'playing';
      const text = value === null ? null : String(value);
      drawNumberCell(g, r, { text, shape: value === null ? 'blank' : 'placed', selected });
    }
  });
  g.restore();
}

function drawTray(g: Ctx, f: Frame): void {
  const { state: s, layout } = f;
  s.tiles.forEach((tile) => {
    const r = layout.tray[tile.id] as Rect;
    const placed = s.fills.includes(tile.id);
    roundRect(g, r, 14);
    if (placed) {
      g.fillStyle = C.hole;
      g.fill();
      return;
    }
    roundRect(g, { ...r, y: r.y + 4 }, 14);
    g.fillStyle = C.tileEdge;
    g.fill();
    roundRect(g, r, 14);
    g.fillStyle = C.tile;
    g.fill();
    const at = { x: r.x + r.w / 2, y: r.y + r.h / 2 };
    drawText(g, String(tile.value), at, {
      font: `800 ${Math.round(r.h * 0.46)}px ${FONT}`,
      color: C.tileInk,
    });
  });
}

export function drawFrame(g: Ctx, view: View, f: Frame): void {
  g.fillStyle = C.bg;
  g.fillRect(0, 0, view.width, view.height);
  const header = { area: f.layout.header, noun: 'GRID', dailyTotal: RUN.dailyPuzzles };
  drawPuzzleHeader(g, C, header, f.state.run);
  drawGrid(g, f);
  drawTray(g, f);
  const { hints, phase } = f.state.run;
  drawHintButton(g, C, f.layout.hint, { hints, playing: phase === 'playing' });
  if (f.flashMs > 0) {
    g.fillStyle = `rgba(125,227,163,${0.14 * (f.flashMs / 500)})`;
    g.fillRect(0, 0, view.width, view.height);
  }
  drawPuzzlePopups(g, C.good, f.popups);
}
