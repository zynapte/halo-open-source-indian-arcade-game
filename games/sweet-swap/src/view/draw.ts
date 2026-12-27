import { easeOutCubic, drawText, roundRect, type View } from '@halo/game-utils';
import { CONFIG } from '../config';
import { colOf, rowOf } from '../logic/board';
import type { GameState } from '../logic/types';
import type { Effects } from './effects';
import { drawGoals, drawHeader } from './hud';
import { cellCenter, type Layout } from './layout';
import { candySprite } from './sprites';

export type Phase = 'idle' | 'swap' | 'unswap' | 'clear' | 'fall' | 'levelup';

export interface Frame {
  state: GameState;
  phase: Phase;
  /** 0..1 progress through the current animated phase. */
  progress: number;
  swap: readonly [number, number] | null;
  clearing: ReadonlySet<number>;
  drops: readonly number[];
  selected: number | null;
  hint: readonly [number, number] | null;
  clockMs: number;
  banner: string | null;
}

export interface Scene {
  view: View;
  layout: Layout;
  frame: Frame;
  fx: Effects;
}

interface Pose {
  x: number;
  y: number;
  sx: number;
  sy: number;
  rot: number;
  alpha: number;
  /** Draw order: higher is drawn later, on top. */
  z: number;
}

const FONT = '"Space Grotesk", system-ui, sans-serif';
const bounceOut = (t: number): number => {
  if (t < 1 / 2.75) return 7.5625 * t * t;
  if (t < 2 / 2.75) return 7.5625 * (t -= 1.5 / 2.75) * t + 0.75;
  if (t < 2.5 / 2.75) return 7.5625 * (t -= 2.25 / 2.75) * t + 0.9375;
  return 7.5625 * (t -= 2.625 / 2.75) * t + 0.984375;
};

/** Where one candy is this frame: swap arc, bouncy fall, burst-out, hint hop, selection wobble, idle breathing. */
function poseFor(frame: Frame, layout: Layout, i: number): Pose {
  const c = cellCenter(layout, i);
  const pose: Pose = { x: c.x, y: c.y, sx: 1, sy: 1, rot: 0, alpha: 1, z: 0 };
  const t = frame.clockMs / 1000;
  pose.sx = pose.sy = 1 + 0.018 * Math.sin(t * 2.2 + i * 0.7);
  if (frame.phase === 'idle') idlePose(pose, frame, layout, i);
  else if (frame.phase === 'swap' || frame.phase === 'unswap') swapPose(pose, frame, layout, i);
  else if (frame.phase === 'fall') fallPose(pose, frame, layout, i);
  else if (frame.phase === 'clear' && frame.clearing.has(i)) clearPose(pose, frame.progress);
  return pose;
}

function idlePose(pose: Pose, frame: Frame, layout: Layout, i: number): void {
  const t = frame.clockMs / 1000;
  if (i === frame.selected)
    Object.assign(pose, { sx: 1.12, sy: 1.12, rot: Math.sin(t * 9) * 0.08, z: 1 });
  else if (frame.hint?.includes(i)) pose.y -= Math.abs(Math.sin(t * 6)) * layout.cell * 0.12;
}

function clearPose(pose: Pose, p: number): void {
  pose.sx = pose.sy = p < 0.4 ? 1 + p * 0.7 : Math.max(0, 1.28 - (p - 0.4) * 2.2);
  pose.alpha = p < 0.5 ? 1 : Math.max(0, 1 - (p - 0.5) * 2.4);
  pose.z = 2;
}

function swapPose(pose: Pose, frame: Frame, layout: Layout, i: number): void {
  const swap = frame.swap;
  if (!swap || (swap[0] !== i && swap[1] !== i)) return;
  const other = swap[0] === i ? swap[1] : swap[0];
  const e = easeOutCubic(frame.progress);
  const from = cellCenter(layout, other);
  const to = cellCenter(layout, i);
  // The candy the player dragged (it now sits at swap[1]) arcs over; the other slips underneath.
  const over = i === swap[1];
  const arc = Math.sin(frame.progress * Math.PI);
  pose.x = to.x + (from.x - to.x) * (1 - e);
  pose.y = to.y + (from.y - to.y) * (1 - e) - (over ? arc * layout.cell * 0.28 : 0);
  const scale = over ? 1 + 0.22 * arc : 1 - 0.14 * arc;
  Object.assign(pose, { sx: scale, sy: scale, rot: (over ? 1 : -1) * arc * 0.25, z: over ? 3 : 1 });
}

function fallPose(pose: Pose, frame: Frame, layout: Layout, i: number): void {
  const drop = frame.drops[i] ?? 0;
  if (drop <= 0) return;
  const p = frame.progress;
  pose.y -= drop * layout.cell * (1 - bounceOut(p));
  const land = Math.max(0, (p - 0.62) / 0.38);
  const squash = Math.sin(land * Math.PI) * 0.13;
  pose.sx = 1 + squash;
  pose.sy = 1 - squash;
  pose.y += squash * layout.cell * 0.2;
}

function drawBoardBackground(g: CanvasRenderingContext2D, layout: Layout): void {
  const { board } = layout;
  const frame = { x: board.x - 8, y: board.y - 8, w: board.w + 16, h: board.h + 16 };
  roundRect(g, frame, 20);
  const glass = g.createLinearGradient(0, frame.y, 0, frame.y + frame.h);
  glass.addColorStop(0, '#2A2342');
  glass.addColorStop(1, '#14101F');
  g.fillStyle = glass;
  g.fill();
  g.lineWidth = 2;
  g.strokeStyle = 'rgba(255,255,255,0.14)';
  g.stroke();
  for (let i = 0; i < CONFIG.cols * CONFIG.rows; i += 1) {
    if ((colOf(i) + rowOf(i)) % 2 === 0) continue;
    g.fillStyle = 'rgba(255,255,255,0.035)';
    g.fillRect(
      board.x + colOf(i) * layout.cell,
      board.y + rowOf(i) * layout.cell,
      layout.cell,
      layout.cell,
    );
  }
}

function drawJelly(g: CanvasRenderingContext2D, layout: Layout, state: GameState, t: number): void {
  state.jelly.forEach((on, i) => {
    if (!on) return;
    const c = cellCenter(layout, i);
    const s = layout.cell - 4;
    const box = { x: c.x - s / 2, y: c.y - s / 2, w: s, h: s };
    roundRect(g, box, s * 0.22);
    const fill = g.createLinearGradient(0, box.y, 0, box.y + s);
    fill.addColorStop(0, 'rgba(255,170,215,0.55)');
    fill.addColorStop(1, 'rgba(224,72,154,0.5)');
    g.fillStyle = fill;
    g.fill();
    g.strokeStyle = 'rgba(255,200,230,0.7)';
    g.lineWidth = 2;
    g.stroke();
    g.fillStyle = `rgba(255,255,255,${0.35 + 0.15 * Math.sin(t * 2 + i)})`;
    g.beginPath();
    g.ellipse(c.x - s * 0.18, c.y - s * 0.32, s * 0.22, s * 0.08, -0.3, 0, Math.PI * 2);
    g.fill();
  });
}

function drawCandyAt(g: CanvasRenderingContext2D, scene: Scene, i: number, pose: Pose): void {
  const candy = scene.frame.state.board[i];
  if (!candy || pose.alpha <= 0.01) return;
  const size = scene.layout.cell;
  const dpr = typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1;
  g.save();
  g.globalAlpha = pose.alpha * 0.3;
  g.fillStyle = '#000';
  g.beginPath();
  g.ellipse(pose.x, pose.y + size * 0.3, size * 0.3 * pose.sx, size * 0.09, 0, 0, Math.PI * 2);
  g.fill();
  g.globalAlpha = pose.alpha;
  g.translate(pose.x, pose.y);
  g.rotate(pose.rot);
  g.scale(pose.sx, pose.sy);
  g.drawImage(candySprite(candy, size * dpr), -size / 2, -size / 2, size, size);
  g.restore();
}

function drawBanner(g: CanvasRenderingContext2D, scene: Scene): void {
  const { frame, layout } = scene;
  if (!frame.banner) return;
  const mid = { x: scene.view.width / 2, y: layout.board.y + layout.board.h / 2 };
  g.save();
  g.shadowColor = 'rgba(0,0,0,0.7)';
  g.shadowBlur = 14;
  drawText(g, frame.banner, mid, { font: `800 30px ${FONT}`, color: '#FFFFFF' });
  g.restore();
}

export function drawFrame(g: CanvasRenderingContext2D, scene: Scene): void {
  const { view, layout, frame, fx } = scene;
  g.fillStyle = CONFIG.colors.bg;
  g.fillRect(0, 0, view.width, view.height);
  const shake = fx.offset();
  g.save();
  g.translate(shake.x, shake.y);
  drawHeader(g, layout, frame.state);
  drawGoals(g, layout, frame.state);
  drawBoardBackground(g, layout);
  drawJelly(g, layout, frame.state, frame.clockMs / 1000);
  const poses = frame.state.board.map((_, i) => ({ i, pose: poseFor(frame, layout, i) }));
  poses.sort((a, b) => a.pose.z - b.pose.z);
  poses.forEach(({ i, pose }) => drawCandyAt(g, scene, i, pose));
  fx.draw(g);
  g.restore();
  if (fx.flash > 0.01) {
    g.fillStyle = `rgba(255,255,255,${fx.flash * 0.35})`;
    g.fillRect(0, 0, view.width, view.height);
  }
  drawBanner(g, scene);
}
