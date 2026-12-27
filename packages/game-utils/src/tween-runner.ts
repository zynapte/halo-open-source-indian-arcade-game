import { createTween, type Tween, type TweenOptions } from './tween';

export interface ScheduledTween extends TweenOptions {
  /** Wait this long before the tween starts (use it to stagger waves). */
  delayMs?: number;
}

interface Pending {
  tween: Tween;
  delayMs: number;
}

/**
 * Runs many tweens at once from one `tick(dt)`: supports start delays and a one-shot
 * "everything finished" callback, so animation sequences need no timers of their own.
 */
export class TweenRunner {
  private active: Pending[] = [];
  private idleCallbacks: (() => void)[] = [];

  add(options: ScheduledTween): void {
    this.active.push({ tween: createTween(options), delayMs: options.delayMs ?? 0 });
  }

  get idle(): boolean {
    return this.active.length === 0;
  }

  /** Call `callback` once, as soon as no tween is running or waiting (immediately if already idle). */
  whenIdle(callback: () => void): void {
    if (this.idle) callback();
    else this.idleCallbacks.push(callback);
  }

  tick(dtMs: number): void {
    // Tweens added from a completion callback land in the fresh list and run from the next tick.
    const running = this.active;
    this.active = [];
    for (const item of running) {
      const waited = Math.min(item.delayMs, dtMs);
      item.delayMs -= waited;
      const finished = item.delayMs <= 0 && item.tween.tick(dtMs - waited);
      if (!finished) this.active.push(item);
    }
    if (this.idle) this.flushIdle();
  }

  /** Drop every tween without running its completion callbacks. */
  clear(): void {
    this.active = [];
    this.idleCallbacks = [];
  }

  private flushIdle(): void {
    const callbacks = this.idleCallbacks;
    this.idleCallbacks = [];
    callbacks.forEach((callback) => callback());
  }
}

export function createTweenRunner(): TweenRunner {
  return new TweenRunner();
}
