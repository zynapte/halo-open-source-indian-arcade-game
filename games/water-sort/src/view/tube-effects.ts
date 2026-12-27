import { CONFIG } from '../config';
import { isTubeCompleted } from '../logic/puzzle';
import type { TubeState } from '../logic/types';
import type { BoardLayout } from './layout';
import type { ParticleSystem } from './particles';
import { pourPose, type PourAnimationState } from './pour-animation';
import { newTubeFx, segHeight, type TubeFx } from './tube-draw';

/** Everything the effects need to know about the current frame. */
export interface FxWorld {
  readonly tubes: readonly TubeState[];
  readonly layout: BoardLayout | undefined;
  readonly anim: PourAnimationState | null;
  readonly selectedId: number | null;
  readonly won: boolean;
  readonly particles: ParticleSystem;
}

/** Owns per-tube animation state: lift springs, sloshing, corks and ambient particles. */
export class TubeEffects {
  readonly map = new Map<number, TubeFx>();
  private rippleClock = 0;
  time = 0;
  /** Seconds since the puzzle was solved (0 while unsolved). */
  winT = 0;
  /** Smoothed fraction of tubes sorted. */
  progress = 0;

  clear(): void {
    this.map.clear();
    this.progress = 0;
  }

  of(tube: TubeState): TubeFx {
    let f = this.map.get(tube.id);
    if (!f) {
      f = newTubeFx(isTubeCompleted(tube));
      this.map.set(tube.id, f);
    }
    return f;
  }

  update(world: FxWorld, dt: number): void {
    this.time += dt;
    this.winT = world.won ? this.winT + dt : 0;
    this.trackProgress(world, dt);
    this.advance(world, dt);
    this.emitAmbient(world, dt);
    this.emitPour(world, dt);
  }

  /** Called when a pour lands: slosh the target and pop the cork if it is now complete. */
  poured(world: FxWorld, target: TubeState, color: number): void {
    const f = this.of(target);
    f.wobble = 1;
    if (!isTubeCompleted(target)) return;
    f.cork = 0;
    f.pulse = 0;
    const tl = world.layout?.tubes.find((t) => t.id === target.id);
    if (tl) world.particles.corkPop(tl.bounds.x + tl.bounds.w / 2, tl.bounds.y, color);
  }

  private trackProgress(world: FxWorld, dt: number): void {
    const sorted = world.tubes.filter((t) => isTubeCompleted(t)).length;
    const goal = Math.max(1, world.tubes.length - CONFIG.emptyTubes);
    const target = world.won ? 1 : Math.min(1, sorted / goal);
    this.progress += (target - this.progress) * (1 - Math.exp(-dt * 6));
  }

  private advance(world: FxWorld, dt: number): void {
    for (const tube of world.tubes) {
      const f = this.of(tube);
      const held = world.selectedId === tube.id || world.anim?.move.from === tube.id;
      // Underdamped spring: a little overshoot reads as a bouncy lift.
      f.vel += (((held ? 1 : 0) - f.lift) * 380 - f.vel * 21) * dt;
      f.lift += f.vel * dt;
      f.wobble *= Math.exp(-dt * 2.6);
      const done = isTubeCompleted(tube);
      f.cork = done ? Math.min(1, f.cork + dt * 2.2) : 0;
      f.pulse = done ? Math.min(1, f.pulse + dt * 1.5) : 1;
    }
  }

  private emitAmbient(world: FxWorld, dt: number): void {
    if (!world.layout) return;
    const busy = world.anim ? [world.anim.move.from, world.anim.move.to] : [];
    for (const tl of world.layout.tubes) {
      const tube = world.tubes.find((t) => t.id === tl.id);
      if (!tube || tube.segments.length === 0 || busy.includes(tube.id)) continue;
      if (Math.random() > 1.1 * dt) continue;
      const lift = (this.map.get(tube.id)?.lift ?? 0) * CONFIG.liftHeight;
      const b = { ...tl.bounds, y: tl.bounds.y - lift };
      const surfaceY = b.y + b.h - tube.segments.length * segHeight(b.h);
      world.particles.bubble(b, tube.segments[tube.segments.length - 1]!, surfaceY);
    }
  }

  private emitPour(world: FxWorld, dt: number): void {
    const { anim, particles } = world;
    if (!anim) return;
    const pose = pourPose(anim);
    if (pose.gate <= 0.05) return;
    const c = anim.move.color;
    if (Math.random() < 38 * dt) particles.splash(pose.land.x, pose.land.y, c, 1);
    if (Math.random() < 9 * dt) particles.drip(pose.anchor.x, pose.anchor.y + 3, c);
    this.rippleClock -= dt;
    if (this.rippleClock <= 0) {
      this.rippleClock = 0.14;
      particles.ripple(pose.land.x, pose.land.y, c, anim.toBounds.w * 0.8);
    }
    const target = world.tubes.find((t) => t.id === anim.move.to);
    if (target) this.of(target).wobble = Math.max(this.of(target).wobble, 0.6 * pose.gate);
  }
}
