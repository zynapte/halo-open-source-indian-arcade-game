import { AI_CONFIGS, CONFIG, type AIDifficulty, type BoardSide } from '../config';
import { dist, insidePlayArea, pathClear, rotate, unit, type Body } from './ai-geometry';
import { clampBaseline, toFrame, vecFromFrame, type Vec } from './frame';
import { getPockets, speedForDistance, travelDistance, type CarromPiece } from './physics';

/** A planned flick: where on the baseline to stand (shooter frame) and the launch velocity (board frame). */
export interface AIShot {
  sliderX: number;
  vx: number;
  vy: number;
}

interface Plan {
  sliderX: number;
  dir: Vec;
  speed: number;
  score: number;
}

const SLIDER_SAMPLES = 13;
/** A heavy striker passes on about this much of its speed to a coin hit head-on. */
const TRANSFER = 1.45;

function toBodies(pieces: readonly CarromPiece[], side: BoardSide): Body[] {
  return pieces
    .filter((p) => !p.pocketed && p.kind !== 'striker')
    .map((p) => ({ ...toFrame(side, p), id: p.id, r: p.radius, kind: p.kind as Body['kind'] }));
}

function sliderCandidates(ghost: Vec, dir: Vec): number[] {
  const xs = Array.from(
    { length: SLIDER_SAMPLES },
    (_, i) =>
      CONFIG.baselineMinX +
      ((CONFIG.baselineMaxX - CONFIG.baselineMinX) * i) / (SLIDER_SAMPLES - 1),
  );
  const run = dir.y < -0.05 ? (ghost.y - CONFIG.baselineY) / dir.y : -1;
  if (run > 0) xs.push(clampBaseline(ghost.x - dir.x * run));
  return xs;
}

function power(shot: { dir: Vec; ghostDist: number; cut: number; pocketDist: number }): number {
  const objectSpeed = speedForDistance(shot.pocketDist + 70);
  const impact = objectSpeed / (TRANSFER * Math.max(0.35, shot.cut));
  return Math.min(CONFIG.maxSpeed, speedForDistance(shot.ghostDist + travelDistance(impact)));
}

interface Aim {
  target: Body;
  pocket: Vec;
  sliderX: number;
}

function evaluate(aim: Aim, bodies: readonly Body[], bonus: number): Plan | null {
  const { target, pocket, sliderX } = aim;
  const toPocket = unit(target, pocket);
  const reach = target.r + CONFIG.strikerRadius;
  const ghost = { x: target.x - toPocket.x * reach, y: target.y - toPocket.y * reach };
  const start = { x: sliderX, y: CONFIG.baselineY };
  const dir = unit(start, ghost);
  const cut = dir.x * toPocket.x + dir.y * toPocket.y;
  if (dir.y > -0.1 || cut < 0.2 || !insidePlayArea(ghost, CONFIG.strikerRadius)) return null;
  const free = bodies.every((o) => dist(o, start) > o.r + CONFIG.strikerRadius + 1);
  const clear =
    pathClear({ from: start, to: ghost }, CONFIG.strikerRadius, bodies, target.id) &&
    pathClear({ from: target, to: pocket }, target.r, bodies, target.id);
  if (!free || !clear) return null;
  const ghostDist = dist(start, ghost);
  const pocketDist = dist(target, pocket);
  const speed = power({ dir, ghostDist, cut, pocketDist });
  return { sliderX, dir, speed, score: cut * 100 + bonus - ghostDist * 0.06 - pocketDist * 0.1 };
}

function plansFor(target: Body, bodies: readonly Body[], bonus: number): Plan[] {
  const plans: Plan[] = [];
  for (const pocket of getPockets()) {
    const toPocket = unit(target, pocket);
    const reach = target.r + CONFIG.strikerRadius;
    const ghost = { x: target.x - toPocket.x * reach, y: target.y - toPocket.y * reach };
    for (const sliderX of sliderCandidates(ghost, toPocket)) {
      const plan = evaluate({ target, pocket, sliderX }, bodies, bonus);
      if (plan) plans.push(plan);
    }
  }
  return plans;
}

/** No clean pocketing line: just drive into the nearest coin so the bot always plays something. */
function fallback(targets: readonly Body[]): Plan {
  const near = targets[0] ?? { x: CONFIG.boardSize / 2, y: CONFIG.boardSize / 2, r: 13 };
  const sliderX = clampBaseline(near.x);
  const start = { x: sliderX, y: CONFIG.baselineY };
  const dir = unit(start, near);
  return { sliderX, dir, speed: speedForDistance(dist(start, near) + 120), score: 0 };
}

function chooseTargets(bodies: readonly Body[], team: 'white' | 'black'): Body[] {
  const own = bodies.filter((b) => b.kind === team);
  const pool = own.length > 0 ? [...own, ...bodies.filter((b) => b.kind === 'queen')] : [...bodies];
  return pool.sort((a, b) => b.y - a.y);
}

export interface Seat {
  side: BoardSide;
  team: 'white' | 'black';
}

export function computeAIShot(
  pieces: readonly CarromPiece[],
  seat: Seat,
  difficulty: AIDifficulty,
  rand: () => number = Math.random,
): AIShot {
  const { side, team } = seat;
  const cfg = AI_CONFIGS[difficulty];
  const bodies = toBodies(pieces, side);
  const targets = chooseTargets(bodies, team);
  const plans = targets
    .flatMap((t) => plansFor(t, bodies, t.kind === 'queen' ? cfg.queenPriority : 20))
    .sort((a, b) => b.score - a.score);
  const pick =
    plans[Math.floor(rand() * Math.min(cfg.pickFrom, plans.length))] ?? fallback(targets);
  const dir = rotate(pick.dir, (rand() * 2 - 1) * cfg.angleJitter);
  const speed = Math.min(CONFIG.maxSpeed, pick.speed * (1 + (rand() * 2 - 1) * cfg.powerJitter));
  const v = vecFromFrame(side, { x: dir.x * speed, y: dir.y * speed });
  return { sliderX: pick.sliderX, vx: v.x, vy: v.y };
}
