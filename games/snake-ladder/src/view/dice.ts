import { roundRect, type Rect } from '@halo/game-utils';
import { CONFIG } from '../config';
import { axisAngle, drawCube, faceToward, IDENTITY, mul, rotX, rotY, rotZ, type M3 } from './cube';

type Ctx = CanvasRenderingContext2D;

/** Where the tumbling die is this frame, relative to its resting spot. */
export interface DicePose {
  /** Sideways drift in die sizes. */
  dx: number;
  /** Height above the ground in die sizes. */
  lift: number;
  /** Tumble: rotation about an axis, ending at 0 so the rolled face points at the viewer. */
  spin: M3;
  squash: number;
  /** 0..1 age of the last ground impact's shockwave; 1 when none is visible. */
  shock: number;
  /** 0..1 progress of the landing pop ring after the die stops; 1 when idle. */
  pop: number;
}

const BOUNCES = 3;
const BASE_MS = 1000;
const EXTRA_MS = 350;
const POP_MS = 380;
const SHOCK_MS = 420;
const HEIGHT = 0.95;
const TAU = Math.PI * 2;
export const REST: DicePose = { dx: 0, lift: 0, spin: IDENTITY, squash: 0, shock: 1, pop: 1 };

/** A die that is thrown, bounces three times with shrinking height, tumbles in 3D and settles. */
export class DiceRoll {
  private t = 0;
  private len = 0;
  private dir = 1;
  private axis: [number, number, number] = [1, 1, 0];
  private impactsDone = 0;
  private popMs = POP_MS;
  private shockMs = SHOCK_MS;
  private pending = 0;

  get rolling(): boolean {
    return this.t < this.len;
  }

  /** A stronger shake throws the die for a little longer. */
  start(power: number): void {
    this.len = BASE_MS + EXTRA_MS * power;
    this.t = 0;
    this.dir = Math.random() < 0.5 ? -1 : 1;
    this.axis = [Math.random() - 0.5, Math.random() - 0.5, Math.random() * 0.6];
    this.impactsDone = 0;
    this.popMs = POP_MS;
    this.shockMs = SHOCK_MS;
  }

  update(dtMs: number): void {
    this.shockMs = Math.min(SHOCK_MS, this.shockMs + dtMs);
    if (!this.rolling) {
      this.popMs = Math.min(POP_MS, this.popMs + dtMs);
      return;
    }
    this.t = Math.min(this.len, this.t + dtMs);
    const hit = Math.floor((this.t / this.len) * BOUNCES);
    const fresh = Math.max(0, hit - this.impactsDone);
    if (fresh > 0) this.shockMs = 0;
    this.pending += fresh;
    this.impactsDone = Math.max(this.impactsDone, hit);
  }

  /** Number of times the die hit the ground since last asked (for sound, haptics and dust). */
  takeImpacts(): number {
    const n = this.pending;
    this.pending = 0;
    return n;
  }

  /** True during the first frames after the die comes to rest. */
  get justLanded(): boolean {
    return !this.rolling && this.popMs === 0;
  }

  pose(): DicePose {
    const shock = this.shockMs / SHOCK_MS;
    if (!this.rolling) return { ...REST, shock, pop: this.popMs / POP_MS };
    const p = this.t / this.len;
    const swing = Math.abs(Math.sin(p * BOUNCES * Math.PI));
    const fade = Math.pow(1 - p, 1.4);
    return {
      dx: Math.sin(p * Math.PI * 1.5) * 0.18 * this.dir * (1 - p),
      lift: HEIGHT * fade * swing,
      spin: axisAngle(this.axis, this.dir * Math.pow(1 - p, 1.7) * TAU * 3),
      squash: Math.max(0, 1 - swing * 6) * 0.16 * fade,
      shock,
      pop: 0,
    };
  }
}

export interface DieLook {
  value: number;
  pose: DicePose;
  /** Hold or shake charge 0..1: rattles the die and lights it up. */
  charge: number;
  /** Seconds, for the rattle. */
  time: number;
}

const TILT = mul(rotX(-0.4), rotY(0.5));

function rattle(charge: number, t: number): M3 {
  if (charge < 0.02) return IDENTITY;
  const a = charge * 0.16;
  return mul(
    rotZ(Math.sin(t * 52) * a),
    mul(rotY(Math.cos(t * 43) * a), rotX(Math.sin(t * 37) * a * 0.8)),
  );
}

function drawGround(ctx: Ctx, rect: Rect, pose: DicePose): void {
  const x = rect.x + rect.w / 2;
  const y = rect.y + rect.h * 0.97;
  const squeeze = 1 - Math.min(0.55, pose.lift * 0.6);
  ctx.save();
  ctx.globalAlpha = 0.38 * squeeze;
  ctx.fillStyle = '#000';
  ctx.beginPath();
  ctx.ellipse(x, y, rect.w * 0.4 * squeeze, rect.h * 0.09, 0, 0, TAU);
  ctx.fill();
  if (pose.shock < 1) {
    ctx.globalAlpha = (1 - pose.shock) * 0.6;
    ctx.strokeStyle = CONFIG.colors.gold;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(
      x,
      y,
      rect.w * (0.4 + pose.shock * 0.7),
      rect.h * (0.09 + pose.shock * 0.14),
      0,
      0,
      TAU,
    );
    ctx.stroke();
  }
  ctx.restore();
}

function drawAura(ctx: Ctx, at: { x: number; y: number; size: number }, charge: number): void {
  if (charge < 0.02) return;
  const { x: cx, y: cy, size } = at;
  const r = size * (0.6 + charge * 0.5);
  const glow = ctx.createRadialGradient(cx, cy, size * 0.1, cx, cy, r);
  glow.addColorStop(0, `rgba(255,200,87,${0.45 * charge})`);
  glow.addColorStop(1, 'rgba(255,200,87,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.fill();
}

function drawPop(ctx: Ctx, rect: Rect, pop: number): void {
  if (pop >= 1) return;
  ctx.save();
  ctx.globalAlpha = (1 - pop) * 0.75;
  ctx.strokeStyle = CONFIG.colors.gold;
  ctx.lineWidth = 3;
  const grow = pop * 16;
  roundRect(
    ctx,
    { x: rect.x - grow, y: rect.y - grow, w: rect.w + grow * 2, h: rect.h + grow * 2 },
    18 + grow,
  );
  ctx.stroke();
  ctx.restore();
}

/** The die: ground shadow and shockwave, charge aura, a lit 3D cube that tumbles, squashes and rattles. */
export function drawDie(ctx: Ctx, rect: Rect, look: DieLook): void {
  const { pose, charge } = look;
  const size = rect.w;
  drawGround(ctx, rect, pose);
  drawPop(ctx, rect, pose.pop);
  const cx = rect.x + size / 2 + pose.dx * size;
  const cy = rect.y + size / 2 - pose.lift * size;
  drawAura(ctx, { x: cx, y: cy, size }, charge);
  const m = mul(TILT, mul(rattle(charge, look.time), mul(pose.spin, faceToward(look.value))));
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1 + pose.squash, 1 - pose.squash);
  if (charge > 0.02) {
    ctx.shadowColor = CONFIG.colors.gold;
    ctx.shadowBlur = 6 + charge * 18;
  }
  drawCube(ctx, m, { cx: 0, cy: 0, scale: size * 0.3 }, charge);
  ctx.restore();
}

/** Thin gold bar under the hint that shows the charge built by holding or shaking. */
export function drawLuckMeter(ctx: Ctx, rect: Rect, charge: number): void {
  const y = rect.y + rect.h - 4;
  roundRect(ctx, { x: rect.x, y, w: rect.w, h: 5 }, 3);
  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  ctx.fill();
  if (charge <= 0.01) return;
  roundRect(ctx, { x: rect.x, y, w: Math.max(6, rect.w * charge), h: 5 }, 3);
  ctx.fillStyle = CONFIG.colors.gold;
  ctx.fill();
}
