import type { Point, Rect, View } from '@halo/game-utils';
import { CONFIG } from '../config';
import type { GameState } from '../logic/game';
import type { Geometry } from './board-view';
import { colorOf, shownSeat } from './hud-view';

type Ctx = CanvasRenderingContext2D;

export interface Circle {
  x: number;
  y: number;
  r: number;
}

export interface Controls {
  die: Rect;
  info: Rect;
  roll: Circle;
  reroll: Circle;
}

export type Action = 'roll' | 'move' | 'reroll';

const SIDE = 16;
const MAIN_R = 36;
const SIDE_R = 26;
const GAP = 14;
const TOUCH_SLOP = 6;
const TAU = Math.PI * 2;

export function computeControls(view: View, geo: Geometry): Controls {
  const top = geo.board.y + geo.board.h + 14;
  const cy = view.bottom - MAIN_R - 8;
  const dieSize = Math.max(52, Math.min(80, cy - MAIN_R - top - 8));
  const width = view.width - SIDE * 2;
  const reroll = view.width / 2 - (SIDE_R * 2 + GAP + MAIN_R * 2) / 2 + SIDE_R;
  return {
    die: { x: SIDE, y: top, w: dieSize, h: dieSize },
    info: { x: SIDE + dieSize + 14, y: top, w: width - dieSize - 14, h: dieSize },
    reroll: { x: reroll, y: cy, r: SIDE_R },
    roll: { x: reroll + SIDE_R + GAP + MAIN_R, y: cy, r: MAIN_R },
  };
}

const hit = (c: Circle, p: Point): boolean => Math.hypot(p.x - c.x, p.y - c.y) <= c.r + TOUCH_SLOP;

export function actionAt(c: Controls, p: Point, state: GameState): Action | null {
  if (hit(c.roll, p)) {
    return state.phase === 'rolled' ? 'move' : state.phase === 'idle' ? 'roll' : null;
  }
  const canReroll = state.phase === 'rolled' && (state.rerolls[state.turn] ?? 0) > 0;
  return canReroll && hit(c.reroll, p) ? 'reroll' : null;
}

function glyphDie(g: Ctx, r: number, color: string): void {
  const s = r * 0.62;
  g.strokeStyle = color;
  g.fillStyle = color;
  g.lineWidth = Math.max(2, r * 0.12);
  g.beginPath();
  g.roundRect(-s, -s, s * 2, s * 2, s * 0.35);
  g.stroke();
  for (const [x, y] of [
    [-0.45, -0.45],
    [0, 0],
    [0.45, 0.45],
  ] as const) {
    g.beginPath();
    g.arc(x * s * 1.4, y * s * 1.4, s * 0.17, 0, TAU);
    g.fill();
  }
}

function glyphArrow(g: Ctx, r: number, color: string): void {
  const s = r * 0.5;
  g.strokeStyle = color;
  g.lineWidth = Math.max(2.5, r * 0.16);
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(-s, 0);
  g.lineTo(s, 0);
  g.moveTo(s * 0.2, -s * 0.75);
  g.lineTo(s, 0);
  g.lineTo(s * 0.2, s * 0.75);
  g.stroke();
}

function glyphRefresh(g: Ctx, r: number, color: string): void {
  const s = r * 0.62;
  g.strokeStyle = color;
  g.fillStyle = color;
  g.lineWidth = Math.max(2, r * 0.13);
  g.lineCap = 'round';
  g.beginPath();
  g.arc(0, 0, s, -Math.PI * 0.35, Math.PI * 1.15);
  g.stroke();
  const tip = { x: Math.cos(-Math.PI * 0.35) * s, y: Math.sin(-Math.PI * 0.35) * s };
  g.beginPath();
  g.moveTo(tip.x + s * 0.55, tip.y - s * 0.05);
  g.lineTo(tip.x - s * 0.05, tip.y - s * 0.5);
  g.lineTo(tip.x - s * 0.15, tip.y + s * 0.3);
  g.closePath();
  g.fill();
}

interface DiscLook {
  fill: string;
  glyph: (g: Ctx, r: number, color: string) => void;
  ink: string;
  glow: number;
  scale: number;
}

function drawDisc(g: Ctx, c: Circle, look: DiscLook): void {
  g.save();
  g.translate(c.x, c.y);
  g.scale(look.scale, look.scale);
  g.shadowColor = look.fill;
  g.shadowBlur = look.glow;
  g.fillStyle = look.fill;
  g.beginPath();
  g.arc(0, 0, c.r, 0, TAU);
  g.fill();
  g.shadowBlur = 0;
  const gloss = g.createRadialGradient(-c.r * 0.3, -c.r * 0.4, 1, 0, 0, c.r);
  gloss.addColorStop(0, 'rgba(255,255,255,0.35)');
  gloss.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gloss;
  g.beginPath();
  g.arc(0, 0, c.r, 0, TAU);
  g.fill();
  look.glyph(g, c.r, look.ink);
  g.restore();
}

/** Gold ring that fills clockwise as the hold or shake charge builds. */
function drawChargeRing(g: Ctx, c: Circle, charge: number): void {
  g.save();
  g.lineWidth = 5;
  g.lineCap = 'round';
  g.strokeStyle = 'rgba(255,255,255,0.12)';
  g.beginPath();
  g.arc(c.x, c.y, c.r + 9, 0, TAU);
  g.stroke();
  if (charge > 0.01) {
    g.strokeStyle = CONFIG.colors.gold;
    g.shadowColor = CONFIG.colors.gold;
    g.shadowBlur = 10;
    g.beginPath();
    g.arc(c.x, c.y, c.r + 9, -Math.PI / 2, -Math.PI / 2 + TAU * charge);
    g.stroke();
  }
  g.restore();
}

function drawPips(g: Ctx, c: Circle, left: number): void {
  const total = CONFIG.rerolls;
  for (let i = 0; i < total; i += 1) {
    g.fillStyle = i < left ? CONFIG.colors.gold : 'rgba(255,255,255,0.18)';
    g.beginPath();
    g.arc(c.x + (i - (total - 1) / 2) * 11, c.y + c.r + 12, 3.5, 0, TAU);
    g.fill();
  }
}

export interface ActionLook {
  busy: boolean;
  /** Hold or shake charge, 0..1. */
  charge: number;
  holding: boolean;
  /** Seconds; drives the idle pulse. */
  time: number;
}

type RollMode = 'roll' | 'move' | 'off';

const rollMode = (state: GameState, busy: boolean): RollMode => {
  if (busy) return 'off';
  return state.phase === 'rolled' ? 'move' : state.phase === 'idle' ? 'roll' : 'off';
};

function drawRoll(g: Ctx, c: Controls, state: GameState, look: ActionLook): void {
  const mode = rollMode(state, look.busy);
  const on = mode !== 'off';
  if (mode === 'roll') drawChargeRing(g, c.roll, look.charge);
  drawDisc(g, c.roll, {
    fill: on ? colorOf(state.turn) : 'rgba(255,255,255,0.08)',
    glyph: mode === 'move' ? glyphArrow : glyphDie,
    ink: on ? '#0F0B1A' : CONFIG.colors.muted,
    glow: on ? 8 + Math.sin(look.time * 4) * 5 : 0,
    scale: look.holding ? 0.94 : 1,
  });
}

function drawReroll(g: Ctx, c: Controls, state: GameState, busy: boolean): void {
  const left = state.rerolls[shownSeat(state)] ?? 0;
  const can = state.phase === 'rolled' && !busy && left > 0;
  drawDisc(g, c.reroll, {
    fill: can ? 'rgba(255,200,87,0.22)' : 'rgba(255,255,255,0.06)',
    glyph: glyphRefresh,
    ink: can ? CONFIG.colors.gold : CONFIG.colors.muted,
    glow: 0,
    scale: 1,
  });
  drawPips(g, c.reroll, left);
}

/** Roll / move and reroll as icon buttons: no words, just a die, an arrow and circular arrows. */
export function drawActions(g: Ctx, c: Controls, state: GameState, look: ActionLook): void {
  drawRoll(g, c, state, look);
  drawReroll(g, c, state, look.busy);
}
