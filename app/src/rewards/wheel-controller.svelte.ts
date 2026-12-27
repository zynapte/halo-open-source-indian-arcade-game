import { stopAngle } from '@halo/game-utils';
import type { SpinOutcome } from '../state/rewards.svelte';
import { uiFx } from '../ui/feedback';
import {
  AUTO_STOP_MS,
  calcDecelFrame,
  calcSpinFrame,
  calcStopTarget,
  MIN_SPIN_MS,
  stepPointer,
  type DecelState,
  type PointerState,
} from './wheel-anim';

export type WheelPhase = 'idle' | 'spinning' | 'stopping';

export interface WheelControllerOptions {
  onspin: () => SpinOutcome | null;
  onWin: (result: SpinOutcome) => void;
  onReset: () => void;
}

function isReduced(): boolean {
  return (
    getComputedStyle(document.documentElement).getPropertyValue('--motion-base').trim() === '0ms' ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export class WheelController {
  rotation = $state(0);
  pointerAngle = $state(0);
  phase = $state<WheelPhase>('idle');
  outcome = $state<SpinOutcome | null>(null);
  winningIndex = $state<number | null>(null);
  activeLedAngle = $state(0);

  private readonly options: WheelControllerOptions;
  private animId: number | null = null;
  private autoStopTimer: ReturnType<typeof setTimeout> | null = null;
  private spinStartTime = 0;
  private decel: DecelState = { startTime: 0, duration: 0, startRot: 0, targetRot: 0 };
  private activeOutcome: SpinOutcome | null = null;
  private pointerState: PointerState = { angle: 0, vel: 0, lastTickTime: 0 };
  private lastRot = 0;
  private lastFrameTime = 0;

  constructor(options: WheelControllerOptions) {
    this.options = options;
  }

  private onComplete(targetRot: number, result: SpinOutcome): void {
    this.rotation = targetRot;
    this.pointerAngle = 0;
    this.phase = 'idle';
    this.outcome = result;
    this.winningIndex = result.index;
    this.activeOutcome = null;
    uiFx.levelUp();
    this.options.onWin(result);
  }

  private stepFrame(now: number): boolean {
    if (this.phase === 'spinning') {
      const f = calcSpinFrame(now, this.spinStartTime, this.lastFrameTime, this.rotation);
      this.rotation = f.currentRot;
      this.activeLedAngle = f.activeLedAngle;
      return false;
    }
    if (this.phase === 'stopping') {
      const f = calcDecelFrame(now, this.decel);
      this.rotation = f.currentRot;
      this.activeLedAngle = f.activeLedAngle;
      if (f.isComplete) {
        this.onComplete(this.decel.targetRot, this.activeOutcome!);
        return true;
      }
    }
    return false;
  }

  private loop = (now: number): void => {
    if (this.phase === 'idle') return;

    if (this.stepFrame(now)) return;

    this.pointerState = stepPointer(
      { current: this.rotation, last: this.lastRot },
      this.pointerState,
      now,
      (vol) => uiFx.wheelTick(vol),
    );
    this.pointerAngle = this.pointerState.angle;
    this.lastRot = this.rotation;
    this.lastFrameTime = now;
    this.animId = requestAnimationFrame(this.loop);
  };

  private startSpin(result: SpinOutcome): void {
    this.activeOutcome = result;
    this.phase = 'spinning';
    this.spinStartTime = performance.now();
    this.lastFrameTime = this.spinStartTime;
    this.lastRot = this.rotation;
    this.pointerState = { angle: 0, vel: 0, lastTickTime: 0 };
    uiFx.start();

    if (this.autoStopTimer) clearTimeout(this.autoStopTimer);
    this.autoStopTimer = setTimeout(() => {
      if (this.phase === 'spinning') this.stop();
    }, AUTO_STOP_MS);

    if (this.animId) cancelAnimationFrame(this.animId);
    this.animId = requestAnimationFrame(this.loop);
  }

  spin(): void {
    if (this.phase !== 'idle') return;
    const result = this.options.onspin();
    if (!result) return;

    this.outcome = null;
    this.winningIndex = null;
    this.options.onReset();

    if (isReduced()) {
      this.rotation = stopAngle(result.index);
      this.outcome = result;
      this.winningIndex = result.index;
      uiFx.levelUp();
      this.options.onWin(result);
      return;
    }

    this.startSpin(result);
  }

  stop(): void {
    if (this.phase !== 'spinning' || !this.activeOutcome) return;
    const now = performance.now();
    if (now - this.spinStartTime < MIN_SPIN_MS) {
      setTimeout(() => this.stop(), MIN_SPIN_MS - (now - this.spinStartTime));
      return;
    }

    if (this.autoStopTimer) {
      clearTimeout(this.autoStopTimer);
      this.autoStopTimer = null;
    }

    this.phase = 'stopping';
    const plan = calcStopTarget(this.rotation, this.activeOutcome.index);
    this.decel = {
      startTime: now,
      duration: plan.durationMs,
      startRot: this.rotation,
      targetRot: plan.targetRot,
    };
    this.lastFrameTime = now;
    this.lastRot = this.rotation;
  }

  cleanup(): void {
    if (this.animId) cancelAnimationFrame(this.animId);
    if (this.autoStopTimer) clearTimeout(this.autoStopTimer);
  }
}
