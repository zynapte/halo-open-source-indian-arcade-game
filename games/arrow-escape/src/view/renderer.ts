import { roundRect, type View } from '@halo/game-utils';
import { PALETTE } from '../config';
import type { HudViewModel } from '../hud-model';
import { DIR_DELTA, buildOccupancy, castArrowRay, getHeadCell } from '../logic/grid';
import type { ArrowEntity, BoardState, Cell } from '../logic/types';
import { drawArrowEntity, drawEscapingSnakeArrow } from './arrow-draw';
import { drawAtmosphere } from './backdrop';
import { drawBannerOverlay } from './banner';
import { drawDotMatrixGrid } from './dot-grid';
import { dampedSpring, easeLaunch } from './ease';
import { drawHud } from './hud';
import { computeSceneLayout, type BoardLayout, type SceneLayout } from './layout';
import { drawParticles, type Particle } from './particles';

export interface EscapingArrowAnim {
  readonly arrow: ArrowEntity;
  progress: number;
  readonly rayLength: number;
}

export interface WiggleAnim {
  readonly arrowId: string;
  readonly blockerCell: Cell;
  progress: number;
}

export interface RenderState {
  readonly board: BoardState;
  readonly hud: HudViewModel;
  readonly escaping: readonly EscapingArrowAnim[];
  readonly wiggle: WiggleAnim | null;
  readonly particles: readonly Particle[];
  readonly showGuides: boolean;
  readonly hintArrowId: string | null;
  readonly hintTimer: number;
  readonly bannerTitle: string | null;
  readonly bannerSubtitle: string | null;
  /** Screen-shake strength in px (0 = still). */
  readonly shake?: number;
}

function drawTrajectoryGuides(
  g: CanvasRenderingContext2D,
  board: BoardLayout,
  arrows: readonly ArrowEntity[],
  occupied: ReadonlyMap<string, string>,
): void {
  g.save();
  g.setLineDash([4, 6]);
  g.lineWidth = 1.6;
  for (const arrow of arrows) {
    const head = getHeadCell(arrow);
    if (!head) continue;
    const ray = castArrowRay({ arrow, occupancy: occupied, rows: board.rows, cols: board.cols });
    const d = DIR_DELTA[arrow.dir];
    const startX = board.boardX + board.padding + (head.c + 0.5) * board.cellSize;
    const startY = board.boardY + board.padding + (head.r + 0.5) * board.cellSize;
    const steps = ray.rayCells.length + (ray.blockedBy ? 0.65 : 0.85);
    const endX = startX + d.c * steps * board.cellSize;
    const endY = startY + d.r * steps * board.cellSize;
    g.strokeStyle = ray.blockedBy ? 'rgba(251, 113, 133, 0.42)' : 'rgba(6, 182, 212, 0.42)';
    g.beginPath();
    g.moveTo(startX, startY);
    g.lineTo(endX, endY);
    g.stroke();
  }
  g.restore();
}

function drawBlockerFlash(
  g: CanvasRenderingContext2D,
  board: BoardLayout,
  wiggle: WiggleAnim | null,
): void {
  if (!wiggle) return;
  const pulse = Math.sin(Math.min(1, wiggle.progress * 2) * Math.PI);
  const cx = board.boardX + board.padding + (wiggle.blockerCell.c + 0.5) * board.cellSize;
  const cy = board.boardY + board.padding + (wiggle.blockerCell.r + 0.5) * board.cellSize;
  const ringR = board.cellSize * (0.26 + wiggle.progress * 0.35);

  g.save();
  g.globalAlpha = pulse * 0.85;
  g.strokeStyle = PALETTE.danger;
  g.shadowColor = PALETTE.danger;
  g.shadowBlur = 12;
  g.lineWidth = 2.4;
  g.beginPath();
  g.arc(cx, cy, ringR, 0, Math.PI * 2);
  g.stroke();

  g.fillStyle = 'rgba(251, 113, 133, 0.38)';
  g.beginPath();
  g.arc(cx, cy, board.cellSize * 0.16 * (1 - wiggle.progress), 0, Math.PI * 2);
  g.fill();
  g.restore();
}

function computeWiggleOffset(
  arrow: ArrowEntity,
  wiggle: WiggleAnim | null,
  cellSize: number,
): { x: number; y: number; elevation: number } {
  if (!wiggle || wiggle.arrowId !== arrow.id) return { x: 0, y: 0, elevation: 0 };
  const amp = cellSize * 0.18;
  const spring = dampedSpring(wiggle.progress, 7.0, 7.5);
  const d = DIR_DELTA[arrow.dir];
  return { x: d.c * spring * amp, y: d.r * spring * amp, elevation: Math.max(0, -spring * 0.35) };
}

function drawStationaryArrows(
  g: CanvasRenderingContext2D,
  board: BoardLayout,
  state: RenderState,
  timeSec: number,
): void {
  for (const arrow of state.board.arrows) {
    const offset = computeWiggleOffset(arrow, state.wiggle, board.cellSize);
    const isHinted = state.hintArrowId === arrow.id && state.hintTimer > 0;
    const hintPulse = isHinted ? 0.55 + 0.45 * Math.sin(state.hintTimer * Math.PI * 5) : 0;
    const idleElevation = 0.1 * (1 + Math.sin(timeSec * 1.6 + arrow.colorIndex * 1.3));
    const elevation = Math.max(0, idleElevation + offset.elevation);

    drawArrowEntity(g, {
      arrow,
      board,
      offsetX: offset.x,
      offsetY: offset.y,
      alpha: 1,
      hintPulse,
      elevation,
    });
  }
}

/** The framed play area, so it is clear where arrows live and where they leave. */
function drawBoardPanel(g: CanvasRenderingContext2D, board: BoardLayout): void {
  g.save();
  roundRect(g, { x: board.boardX, y: board.boardY, w: board.boardW, h: board.boardH }, 18);
  g.fillStyle = PALETTE.hudBg;
  g.fill();
  g.lineWidth = 1.5;
  g.strokeStyle = PALETTE.hudBorder;
  g.stroke();
  g.restore();
}

export function renderScene(
  g: CanvasRenderingContext2D,
  view: View,
  state: RenderState,
): SceneLayout {
  const layout = computeSceneLayout(view, state.board.rows, state.board.cols);
  const occupied = buildOccupancy(state.board.arrows);
  const timeSec = (typeof performance !== 'undefined' ? performance.now() : Date.now()) * 0.001;

  drawAtmosphere(g, view, layout.board);
  const shake = state.shake ?? 0;
  g.save();
  g.translate(Math.sin(timeSec * 83) * shake, Math.cos(timeSec * 71) * shake);
  drawBoardPanel(g, layout.board);
  drawDotMatrixGrid(g, layout.board, occupied);
  if (state.showGuides) drawTrajectoryGuides(g, layout.board, state.board.arrows, occupied);
  drawBlockerFlash(g, layout.board, state.wiggle);
  drawStationaryArrows(g, layout.board, state, timeSec);

  for (const anim of state.escaping) {
    drawEscapingSnakeArrow(g, {
      arrow: anim.arrow,
      board: layout.board,
      easedProgress: easeLaunch(anim.progress),
      rawProgress: anim.progress,
    });
  }

  drawParticles(g, state.particles);
  g.restore();
  drawHud(g, layout, state.hud, timeSec);
  if (state.bannerTitle) {
    drawBannerOverlay(g, {
      board: layout.board,
      title: state.bannerTitle,
      subtitle: state.bannerSubtitle,
      time: timeSec,
    });
  }
  return layout;
}
