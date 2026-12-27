import { drawText, type View } from '@halo/game-utils';
import { CONFIG } from '../config';
import type { GameState } from '../logic/game';
import { drawCard } from './card';
import type { Fx } from './fx';
import type { Layout } from './layout';

type Ctx = CanvasRenderingContext2D;
const FONT = '"Space Grotesk", system-ui, sans-serif';

export interface Frame {
  state: GameState;
  /** Per-card flip amount, 0..1. */
  flips: readonly number[];
  shakes: readonly number[];
  glows: readonly number[];
  clockMs: number;
}

function drawStat(
  g: Ctx,
  label: string,
  value: string,
  at: { x: number; y: number; align: CanvasTextAlign },
): void {
  drawText(
    g,
    label,
    { x: at.x, y: at.y },
    { font: `700 11px ${FONT}`, color: CONFIG.colors.muted, align: at.align },
  );
  drawText(
    g,
    value,
    { x: at.x, y: at.y + 26 },
    { font: `800 26px ${FONT}`, color: CONFIG.colors.text, align: at.align },
  );
}

function drawHeader(g: Ctx, layout: Layout, s: GameState): void {
  const { x, y, w } = layout.header;
  drawStat(g, `LEVEL ${s.level}`, s.score.toLocaleString(), { x, y: y + 10, align: 'left' });
  if (s.timeLeftMs !== null) {
    const secs = Math.ceil(s.timeLeftMs / 1000);
    drawStat(g, 'TIME', `${secs}s`, { x: x + w, y: y + 10, align: 'right' });
  } else if (s.maxMisses !== null) {
    drawStat(g, 'MISTAKES', `${s.misses} / ${s.maxMisses}`, {
      x: x + w,
      y: y + 10,
      align: 'right',
    });
  } else {
    drawStat(g, 'MOVES', String(s.moves), { x: x + w, y: y + 10, align: 'right' });
  }
  if (s.streak >= 2) {
    drawText(
      g,
      `COMBO x${s.streak}`,
      { x: x + w / 2, y: y + 22 },
      { font: `800 15px ${FONT}`, color: CONFIG.colors.gold },
    );
  }
}

function drawPreviewBar(g: Ctx, layout: Layout, s: GameState): void {
  if (s.phase !== 'preview') return;
  const { x, y, w } = layout.header;
  const t = Math.max(0, s.previewLeftMs) / CONFIG.previewBaseMs;
  g.fillStyle = 'rgba(255,255,255,0.1)';
  g.fillRect(x, y + 62, w, 4);
  g.fillStyle = CONFIG.colors.gold;
  g.fillRect(x, y + 62, w * Math.min(1, t), 4);
  drawText(
    g,
    'MEMORISE',
    { x: x + w / 2, y: y + 24 },
    { font: `800 14px ${FONT}`, color: CONFIG.colors.gold },
  );
}

export function drawFrame(
  g: Ctx,
  scene: { view: View; layout: Layout; frame: Frame; fx: Fx },
): void {
  const { view, layout, frame, fx } = scene;
  const bg = g.createLinearGradient(0, 0, 0, view.height);
  bg.addColorStop(0, '#1A1240');
  bg.addColorStop(1, CONFIG.colors.bg);
  g.fillStyle = bg;
  g.fillRect(0, 0, view.width, view.height);
  drawHeader(g, layout, frame.state);
  drawPreviewBar(g, layout, frame.state);
  frame.state.cards.forEach((card, i) => {
    const rect = layout.cards[i];
    if (!rect) return;
    drawCard(g, rect, {
      symbol: card.symbol,
      flip: frame.flips[i] ?? 0,
      shake: frame.shakes[i] ?? 0,
      glow: frame.glows[i] ?? 0,
      time: frame.clockMs / 1000,
    });
  });
  fx.draw(g);
}
