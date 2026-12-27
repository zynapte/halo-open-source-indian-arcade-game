export type EasingFn = (t: number) => number;

export const easeOutCubic: EasingFn = (t) => 1 - Math.pow(1 - t, 3);

export const easings: Record<string, EasingFn> = {
  linear: (t: number): number => t,
  easeOutCubic,
  easeInOutCubic: (t: number): number =>
    t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
  easeOutBack: (t: number): number => {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  },
};

export interface TweenOptions {
  from: number;
  to: number;
  durationMs: number;
  easing?: keyof typeof easings | EasingFn;
  onUpdate: (value: number) => void;
  onDone?: () => void;
}

export interface Tween {
  tick(dtMs: number): boolean; // returns true when completed
  readonly completed: boolean;
}

export function createTween(options: TweenOptions): Tween {
  const { from, to, durationMs, onUpdate, onDone } = options;
  const easeFn =
    typeof options.easing === 'function'
      ? options.easing
      : (easings[options.easing ?? 'easeOutCubic'] ?? easings['easeOutCubic']!);

  let elapsed = 0;
  let isDone = false;

  return {
    get completed(): boolean {
      return isDone;
    },
    tick(dtMs: number): boolean {
      if (isDone) return true;

      elapsed += dtMs;
      if (elapsed >= durationMs) {
        isDone = true;
        onUpdate(to);
        onDone?.();
        return true;
      }

      const progress = easeFn(elapsed / durationMs);
      const current = from + (to - from) * progress;
      onUpdate(current);
      return false;
    },
  };
}
