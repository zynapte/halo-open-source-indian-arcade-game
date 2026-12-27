import type { Point } from '@halo/game-utils';
import { DIR_ANGLE, PALETTE, type ArrowTone } from '../config';
import { DIR_DELTA } from '../logic/grid';
import type { ArrowEntity, Direction } from '../logic/types';
import { render3DArrowHead, render3DTubeShaft } from './arrow-3d';
import type { BoardLayout } from './layout';
import { cellToPixel, sampleArrowTrack, sliceTrackWindow } from './spline';

export interface ArrowDrawParams {
  readonly arrow: ArrowEntity;
  readonly board: BoardLayout;
  readonly offsetX: number;
  readonly offsetY: number;
  readonly alpha: number;
  readonly hintPulse: number;
  readonly elevation?: number;
}

const FALLBACK_TONE: ArrowTone = {
  fill: '#38BDF8',
  bevel: '#A5F3FC',
  shadow: '#0E7490',
  glow: 'rgba(56, 189, 248, 0.45)',
};

interface ExitBeamOpts {
  headPx: Point;
  dir: Direction;
  board: BoardLayout;
  rayAlpha: number;
  tone: ArrowTone;
}

export interface EscapingSnakeOpts {
  arrow: ArrowEntity;
  board: BoardLayout;
  easedProgress: number;
  rawProgress: number;
}

function getTone(colorIndex: number): ArrowTone {
  const idx =
    ((colorIndex % PALETTE.arrowTones.length) + PALETTE.arrowTones.length) %
    PALETTE.arrowTones.length;
  return PALETTE.arrowTones[idx] ?? FALLBACK_TONE;
}

function drawExitBeam(g: CanvasRenderingContext2D, opts: ExitBeamOpts): void {
  const { headPx, dir, board, rayAlpha, tone } = opts;
  if (rayAlpha <= 0.01) return;
  const d = DIR_DELTA[dir];
  const dist = Math.max(board.boardW, board.boardH) * 1.15;
  const endX = headPx.x + d.c * dist;
  const endY = headPx.y + d.r * dist;

  g.save();
  g.globalAlpha = rayAlpha * 0.55;
  const grad = g.createLinearGradient(headPx.x, headPx.y, endX, endY);
  grad.addColorStop(0, tone.fill);
  grad.addColorStop(1, 'rgba(77, 232, 244, 0)');
  g.strokeStyle = grad;
  g.lineWidth = Math.max(2.5, board.cellSize * 0.14);
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(headPx.x, headPx.y);
  g.lineTo(endX, endY);
  g.stroke();
  g.restore();
}

interface ArrowShape {
  readonly points: readonly Point[];
  readonly tip: Point;
  readonly shaftW: number;
}

/** The head sits a little past the shaft's end, so the shaft never pokes out around it. */
function headAhead(end: Point, dir: Direction, board: BoardLayout): Point {
  const d = DIR_DELTA[dir];
  const reach = board.cellSize * 0.12;
  return { x: end.x + d.c * reach, y: end.y + d.r * reach };
}

/** The shaft's centre line and the arrow tip in pixels, or null when the arrow has no cells. */
function shapeFor(params: ArrowDrawParams): ArrowShape | null {
  const { arrow, board, offsetX, offsetY } = params;
  const head = arrow.cells[arrow.cells.length - 1];
  if (!head) return null;
  // Same geometry as the escape at progress 0 (a full cell of exit run), so a tap does not make it jump.
  const track = sampleArrowTrack(arrow.cells, arrow.dir, board, board.cellSize);
  const sliced = sliceTrackWindow(track, 0, track.bodyLen, arrow.dir);
  const points = sliced.points.map((p) => ({ x: p.x + offsetX, y: p.y + offsetY }));
  const end = points[points.length - 1];
  if (!end) return null;
  return {
    points,
    tip: headAhead(end, arrow.dir, board),
    shaftW: Math.max(3.4, Math.round(board.cellSize * 0.22)),
  };
}

export function drawArrowEntity(g: CanvasRenderingContext2D, params: ArrowDrawParams): void {
  if (params.arrow.cells.length === 0 || params.alpha <= 0.01) return;
  const shape = shapeFor(params);
  if (!shape) return;
  const tone = getTone(params.arrow.colorIndex);
  const elevation = params.elevation ?? 0;
  g.save();
  g.globalAlpha = params.alpha;
  render3DTubeShaft(g, {
    points: shape.points,
    shaftW: shape.shaftW,
    tone,
    elevation,
    hintPulse: params.hintPulse,
  });
  render3DArrowHead(g, {
    tip: shape.tip,
    angle: DIR_ANGLE[params.arrow.dir],
    cellSize: params.board.cellSize,
    tone,
    elevation,
  });
  g.restore();
}

/** Where the head is while escaping, so effects can follow it. */
export function escapeTip(arrow: ArrowEntity, board: BoardLayout, eased: number): Point | null {
  if (arrow.cells.length === 0) return null;
  const exitRun = Math.max(board.boardW, board.boardH) * 1.25;
  const track = sampleArrowTrack(arrow.cells, arrow.dir, board, exitRun);
  const travel = (track.bodyLen + exitRun * 0.75) * eased;
  const sStart = Math.min(track.totalLen, travel);
  const sEnd = Math.min(track.totalLen, track.bodyLen + travel);
  if (sEnd - sStart < 2) return null;
  const sliced = sliceTrackWindow(track, sStart, sEnd, arrow.dir);
  return sliced.points[sliced.points.length - 1] ?? null;
}

export function drawEscapingSnakeArrow(g: CanvasRenderingContext2D, opts: EscapingSnakeOpts): void {
  const { arrow, board, easedProgress, rawProgress } = opts;
  if (arrow.cells.length === 0) return;
  const tone = getTone(arrow.colorIndex);
  const exitRun = Math.max(board.boardW, board.boardH) * 1.25;
  const track = sampleArrowTrack(arrow.cells, arrow.dir, board, exitRun);
  const head = arrow.cells[arrow.cells.length - 1];
  if (head) {
    const rayAlpha = Math.max(0, 1 - rawProgress * 1.6);
    drawExitBeam(g, { headPx: cellToPixel(head, board), dir: arrow.dir, board, rayAlpha, tone });
  }

  const travel = (track.bodyLen + exitRun * 0.75) * easedProgress;
  const sStart = Math.min(track.totalLen, travel);
  const sEnd = Math.min(track.totalLen, track.bodyLen + travel);
  if (sEnd - sStart < 2) return;

  const sliced = sliceTrackWindow(track, sStart, sEnd, arrow.dir);
  const tip = sliced.points[sliced.points.length - 1];
  if (!tip) return;

  const shaftW = Math.max(3.4, Math.round(board.cellSize * 0.22));
  // 3D elevation curve: rises up off board on launch, peaks, then maintains height
  const liftArc = Math.sin(Math.min(1, rawProgress / 0.4) * (Math.PI / 2));
  const elevation = liftArc * 1.2;

  g.save();
  g.globalAlpha = Math.max(0, 1 - Math.max(0, easedProgress - 0.58) / 0.42);
  render3DTubeShaft(g, {
    points: sliced.points,
    shaftW,
    tone,
    elevation,
    hintPulse: 0,
  });
  render3DArrowHead(g, {
    tip: headAhead(tip, arrow.dir, board),
    angle: DIR_ANGLE[arrow.dir],
    cellSize: board.cellSize,
    tone,
    elevation,
  });
  g.restore();
}
