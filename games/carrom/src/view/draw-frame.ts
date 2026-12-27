import type { View } from '@halo/game-utils';
import { COLORS, type BoardSide } from '../config';
import { getPlayer, teamColor, type GameState } from '../logic/carrom-state';
import type { Vec } from '../logic/frame';
import { drawAim } from './draw-aim';
import { drawBoardCached, type SeatColors } from './draw-board';
import { drawTopPointSystem } from './draw-cards';
import { drawStatus, drawSlider } from './draw-hud';
import { drawIntro, drawNotice, drawResult } from './draw-overlay';
import { drawPiece, drawPieces } from './draw-pieces';
import { applyBoardTransform, type Layout } from './layout';

type Ctx = CanvasRenderingContext2D;

export interface Ui {
  clockMs: number;
  intro: boolean;
  notice: string;
  noticeAlpha: number;
  canAct: boolean;
}

export interface FrameInput {
  view: View;
  layout: Layout;
  state: GameState;
  angle: number;
  viewSide: BoardSide;
  ratio: number;
  pull: Vec | null;
  ui: Ui;
}

function seatColors(state: GameState): SeatColors {
  const seats: SeatColors = {};
  for (const p of state.players) {
    seats[p.side] = p.team === 1 ? COLORS.whiteCoin : COLORS.blackCoin;
  }
  return seats;
}

function drawTable(g: Ctx, view: View): void {
  const sky = g.createLinearGradient(0, 0, 0, view.height);
  sky.addColorStop(0, COLORS.tableTop);
  sky.addColorStop(1, COLORS.tableBottom);
  g.fillStyle = sky;
  g.fillRect(0, 0, view.width, view.height);
}

function drawBoardLayer(g: Ctx, f: FrameInput): void {
  const { state, ui } = f;
  const shooter = getPlayer(state, state.activePlayer);
  const glow = ui.canAct && state.mode !== 'solo' ? teamColor(shooter.team) : null;
  const pieceOpts = { angle: f.angle, glow, clockMs: ui.clockMs };
  g.save();
  applyBoardTransform(g, f.layout, f.angle);
  drawBoardCached(g, {
    seats: seatColors(state),
    activeSide: state.phase === 'aim' ? shooter.side : null,
  });
  drawPieces(g, state.pieces, pieceOpts);
  if (f.pull && state.phase === 'aim') {
    drawAim(g, state.striker, { pull: f.pull, pieces: state.pieces, clockMs: ui.clockMs });
  }
  drawPiece(g, state.striker, pieceOpts);
  g.restore();
}

function drawCards(g: Ctx, f: FrameInput): void {
  drawTopPointSystem(g, f.layout.topCard, f.state, f.viewSide);
}

export function drawFrameOf(g: Ctx, f: FrameInput): void {
  drawTable(g, f.view);
  drawCards(g, f);
  drawBoardLayer(g, f);
  if (f.layout.status.h > 0) drawStatus(g, f.layout.status, f.state);
  drawSlider(g, f.layout.slider, f.ratio, f.ui.canAct);
  const { board } = f.layout;
  if (f.ui.intro) drawIntro(g, board, f.state);
  else drawNotice(g, board, f.ui.notice, f.ui.noticeAlpha);
  if (f.state.phase === 'game-over') drawResult(g, board, f.state);
}
