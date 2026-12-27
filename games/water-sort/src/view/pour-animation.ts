import { lerp, type Rect } from '@halo/game-utils';
import { CONFIG, LIQUID_COLORS } from '../config';
import type { PourMove, TubeState } from '../logic/types';
import { clamp01, easeInOutCubic, smoothstep } from './ease';
import { drawTubeLocal, segHeight, type Layer } from './tube-draw';

type Ctx = CanvasRenderingContext2D;

export interface PourAnimationState {
  readonly move: PourMove;
  readonly fromBounds: Rect;
  readonly toBounds: Rect;
  readonly sourceTube: TubeState;
  readonly targetTube: TubeState;
  progress: number; // 0..1
}

interface Point {
  x: number;
  y: number;
}

/** Timeline: [0,T1] fly + tilt, [T1,T2] liquid flows, [T2,1] return. */
const T1 = 0.28;
const T2 = 0.78;
const MAX_TILT = (82 * Math.PI) / 180;

export interface PourPose {
  readonly dir: 1 | -1;
  readonly anchor: Point; // world position of the lip corner
  readonly tilt: number; // signed radians, positive = clockwise
  readonly fill: number; // liquid units still in the source
  readonly poured: number; // liquid units received by the target
  readonly gate: number; // 0..1 stream strength
  readonly land: Point; // where the stream meets the target liquid
}

/** Tilt at which the liquid surface just reaches the lip for a given fill. */
function spillTilt(h: number, w: number, fill: number): number {
  const yRef = h - fill * segHeight(h);
  return Math.min(MAX_TILT, Math.atan2(2 * yRef, w));
}

interface Route {
  readonly home: Point;
  readonly pourAt: Point;
  readonly dir: 1 | -1;
}

function routeOf(anim: PourAnimationState): Route {
  const { fromBounds: from, toBounds: to } = anim;
  const dir: 1 | -1 = to.x > from.x ? 1 : -1;
  return {
    dir,
    home: { x: from.x + (dir > 0 ? from.w : 0), y: from.y - CONFIG.liftHeight },
    pourAt: { x: to.x + to.w / 2 - dir * 10, y: to.y - from.h * 0.2 },
  };
}

/** Lip position and signed tilt for the current moment of the timeline. */
function motion(
  anim: PourAnimationState,
  route: Route,
  fill: number,
): { anchor: Point; tilt: number } {
  const { w, h } = anim.fromBounds;
  const { home, pourAt, dir } = route;
  const n = anim.sourceTube.segments.length;
  if (anim.progress < T1) {
    const t = anim.progress / T1;
    const e = easeInOutCubic(t);
    return {
      anchor: {
        x: lerp(home.x, pourAt.x, e),
        y: lerp(home.y, pourAt.y, e) - Math.sin(Math.PI * e) * 22,
      },
      tilt: dir * spillTilt(h, w, n) * smoothstep((t - 0.2) / 0.8),
    };
  }
  if (anim.progress < T2) return { anchor: pourAt, tilt: dir * spillTilt(h, w, fill) };
  const t = (anim.progress - T2) / (1 - T2);
  const e = easeInOutCubic(t);
  return {
    anchor: { x: lerp(pourAt.x, home.x, e), y: lerp(pourAt.y, home.y, e) },
    tilt: dir * spillTilt(h, w, n - anim.move.count) * (1 - smoothstep(t * 1.5)),
  };
}

export function pourPose(anim: PourAnimationState): PourPose {
  const { toBounds: to, move, sourceTube, targetTube } = anim;
  const route = routeOf(anim);
  const p = clamp01((anim.progress - T1) / (T2 - T1));
  const fill = lerp(sourceTube.segments.length, sourceTube.segments.length - move.count, p);
  const poured = move.count * p;
  const { anchor, tilt } = motion(anim, route, fill);
  const surface = to.y + to.h - (targetTube.segments.length + poured) * segHeight(to.h);
  return {
    dir: route.dir,
    anchor,
    tilt,
    fill,
    poured,
    gate: p <= 0 || p >= 1 ? 0 : Math.min(1, p / 0.08, (1 - p) / 0.12),
    land: { x: anchor.x + route.dir * 8, y: surface },
  };
}

function drawStream(g: Ctx, pose: PourPose, colorId: number, time: number): void {
  if (pose.gate <= 0.01) return;
  const p = LIQUID_COLORS[colorId] ?? LIQUID_COLORS[0]!;
  const { anchor, land, dir, gate } = pose;
  const start = { x: anchor.x + dir * 1, y: anchor.y + 2 };
  const drop = Math.max(8, land.y - start.y);
  const sway = Math.sin(time * 31) * 1.2;
  const ctrl = { x: start.x + dir * 9 + sway, y: start.y + drop * 0.12 };
  const end = { x: land.x + sway * 0.4, y: land.y };
  const width = 8.5 * gate;

  const strokeStream = (lw: number, style: string | CanvasGradient, alpha: number): void => {
    g.beginPath();
    g.moveTo(start.x, start.y);
    g.quadraticCurveTo(ctrl.x, ctrl.y, end.x, end.y);
    g.lineWidth = lw;
    g.strokeStyle = style;
    g.globalAlpha = alpha;
    g.stroke();
  };

  g.save();
  g.lineCap = 'round';
  strokeStream(width + 7, p.fill, 0.22);
  const body = g.createLinearGradient(start.x - width, 0, start.x + width, 0);
  body.addColorStop(0, p.shadow);
  body.addColorStop(0.45, p.fill);
  body.addColorStop(1, p.shadow);
  strokeStream(width, body, 0.96);
  // Moving glint along the stream.
  g.setLineDash([10, 14]);
  g.lineDashOffset = -time * 140;
  strokeStream(Math.max(1.5, width * 0.28), p.highlight, 0.85);
  g.setLineDash([]);
  g.restore();
}

export function drawPourAnimation(g: Ctx, anim: PourAnimationState, time: number): void {
  const pose = pourPose(anim);
  const { fromBounds, move, sourceTube } = anim;
  const { w } = fromBounds;

  const layers: Layer[] = sourceTube.segments.map((c, i) => ({
    colorId: c,
    amount: clamp01(pose.fill - i),
  }));

  g.save();
  g.translate(pose.anchor.x, pose.anchor.y);
  g.rotate(pose.tilt);
  g.translate(-(pose.dir > 0 ? w : 0), 0);
  drawTubeLocal(g, fromBounds, { layers, tilt: pose.tilt, time, wobble: 0.35 * pose.gate });
  g.restore();

  drawStream(g, pose, move.color, time);
}
