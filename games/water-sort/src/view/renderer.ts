import type { Rect, View } from '@halo/game-utils';
import { isTubeCompleted } from '../logic/puzzle';
import type { TubeState } from '../logic/types';
import { drawHeader, drawControls, type HudModel } from './hud';
import { drawWinOverlay } from './win-overlay';
import type { BoardLayout } from './layout';
import { ParticleSystem } from './particles';
import { drawPourAnimation, pourPose, type PourAnimationState } from './pour-animation';
import { drawContactShadow, drawTube, newTubeFx, type TubeFx } from './tube-draw';

type Ctx = CanvasRenderingContext2D;

export interface RenderState {
  readonly tubes: readonly TubeState[];
  readonly selectedTubeId: number | null;
  readonly anim: PourAnimationState | null;
  readonly hud: HudModel;
  readonly layout: BoardLayout;
  readonly particles: ParticleSystem;
  readonly fx: ReadonlyMap<number, TubeFx>;
  readonly time: number;
}

const ORBS = [
  { x: 0.18, y: 0.28, r: 0.55, color: '6,182,212', speed: 0.11, phase: 0 },
  { x: 0.82, y: 0.52, r: 0.6, color: '139,92,246', speed: 0.08, phase: 2 },
  { x: 0.4, y: 0.86, r: 0.5, color: '236,72,153', speed: 0.1, phase: 4 },
] as const;

function renderBackground(g: Ctx, view: View, time: number): void {
  const bg = g.createLinearGradient(0, 0, 0, view.height);
  bg.addColorStop(0, '#111B33');
  bg.addColorStop(1, '#070B18');
  g.fillStyle = bg;
  g.fillRect(0, 0, view.width, view.height);

  for (const o of ORBS) {
    const cx = view.width * (o.x + Math.sin(time * o.speed + o.phase) * 0.12);
    const cy = view.height * (o.y + Math.cos(time * o.speed * 1.3 + o.phase) * 0.06);
    const r = Math.max(view.width, view.height) * o.r;
    const grad = g.createRadialGradient(cx, cy, 0, cx, cy, r);
    grad.addColorStop(0, `rgba(${o.color},0.16)`);
    grad.addColorStop(1, `rgba(${o.color},0)`);
    g.fillStyle = grad;
    g.fillRect(0, 0, view.width, view.height);
  }

  const vig = g.createRadialGradient(
    view.width / 2,
    view.height / 2,
    view.height * 0.35,
    view.width / 2,
    view.height / 2,
    view.height * 0.85,
  );
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.45)');
  g.fillStyle = vig;
  g.fillRect(0, 0, view.width, view.height);
}

/** Glossy glass shelf that each row of tubes stands on. */
function renderShelves(g: Ctx, view: View, layout: BoardLayout): void {
  const rows = new Map<number, Rect>();
  for (const t of layout.tubes) {
    const key = Math.round(t.bounds.y);
    const r = rows.get(key);
    const right = t.bounds.x + t.bounds.w;
    if (r) {
      const minX = Math.min(r.x, t.bounds.x);
      rows.set(key, { ...r, x: minX, w: Math.max(r.x + r.w, right) - minX });
    } else {
      rows.set(key, { x: t.bounds.x, y: t.bounds.y + t.bounds.h, w: t.bounds.w, h: 0 });
    }
  }
  for (const r of rows.values()) {
    const x = Math.max(8, r.x - 22);
    const w = Math.min(view.width - 16, r.w + 44);
    const top = r.y + 2;
    const grad = g.createLinearGradient(0, top, 0, top + 14);
    grad.addColorStop(0, 'rgba(148,163,184,0.38)');
    grad.addColorStop(0.15, 'rgba(71,85,105,0.55)');
    grad.addColorStop(1, 'rgba(15,23,42,0.2)');
    g.beginPath();
    g.roundRect(x, top, w, 14, 7);
    g.fillStyle = grad;
    g.fill();
    g.fillStyle = 'rgba(255,255,255,0.22)';
    g.fillRect(x + 8, top + 1, w - 16, 1);
    // Soft light pool on the shelf.
    const pool = g.createRadialGradient(x + w / 2, top, 0, x + w / 2, top, w / 2);
    pool.addColorStop(0, 'rgba(6,182,212,0.12)');
    pool.addColorStop(1, 'rgba(6,182,212,0)');
    g.fillStyle = pool;
    g.fillRect(x, top - 20, w, 34);
  }
}

function renderTubes(g: Ctx, state: RenderState): void {
  const { tubes, selectedTubeId, anim, layout, fx, time } = state;
  // Lifted tubes draw last so they overlap neighbours.
  const ordered = [...layout.tubes].sort(
    (a, b) => (fx.get(a.id)?.lift ?? 0) - (fx.get(b.id)?.lift ?? 0),
  );
  for (const tubeLayout of ordered) {
    const tube = tubes.find((t) => t.id === tubeLayout.id);
    if (!tube) continue;
    if (anim && anim.move.from === tube.id) {
      drawContactShadow(g, tubeLayout.bounds, 1);
      continue;
    }

    const tubeFx = fx.get(tube.id) ?? newTubeFx(isTubeCompleted(tube));
    const isTarget = anim !== null && anim.move.to === tube.id;
    const inflow =
      isTarget && anim ? { colorId: anim.move.color, amount: pourPose(anim).poured } : undefined;

    drawTube(g, tube, tubeLayout.bounds, {
      selected: selectedTubeId === tube.id,
      isCompleted: isTubeCompleted(tube),
      fx: tubeFx,
      time,
      inflow,
    });
  }
}

export function renderGame(
  g: Ctx,
  view: View,
  state: RenderState,
): { undoBtn: Rect; restartBtn: Rect } {
  renderBackground(g, view, state.time);
  renderShelves(g, view, state.layout);
  renderTubes(g, state);
  if (state.anim) drawPourAnimation(g, state.anim, state.time);
  state.particles.render(g);
  drawHeader(g, state.layout.header, state.hud);
  const controls = drawControls(g, state.layout.footer, state.hud);
  if (state.hud.won) {
    drawWinOverlay(g, { x: 0, y: 0, w: view.width, h: view.height }, state.hud);
  }
  return controls;
}
