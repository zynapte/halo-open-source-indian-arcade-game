import type { Game, LivesMode } from '@halo/game-sdk';
import { MODE_RULES } from '@halo/game-utils';

/** A moment of a run that can be returned to: the game's own snapshot (as JSON) and the score at that time. */
export interface RevivePoint {
  stateJson: string;
  score: number;
}

const SAMPLE_MS = 1500;
/** Go back at least this far, so the player is not dropped straight into the situation that ended the run. */
const REWIND_MS = 4000;
const KEEP = 8;

/**
 * While a run is playing, takes a snapshot of it every second or so. When the run ends, `pick` returns a moment from
 * a few seconds earlier so the player can continue from there (the app charges a life for it).
 */
export class ReviveKeeper {
  private points: { at: number; point: RevivePoint }[] = [];
  private clock = 0;
  /** Revives already spent on this run. Saved with the run, so quitting and resuming does not refill them. */
  used = 0;
  private timer: ReturnType<typeof setInterval> | null = null;

  /** Start (or restart) sampling. `sample` returns the current state or null when it cannot be saved right now. */
  begin(
    sample: () => { state: unknown; score: number } | null,
    active: () => boolean,
    from?: RevivePoint,
  ): void {
    this.end();
    this.clock = 0;
    this.points = from ? [{ at: 0, point: from }] : [];
    this.timer = setInterval(() => {
      if (!active()) return;
      this.clock += SAMPLE_MS;
      const now = sample();
      if (!now) return;
      this.points = [
        ...this.points,
        { at: this.clock, point: { stateJson: JSON.stringify(now.state), score: now.score } },
      ].slice(-KEEP);
    }, SAMPLE_MS);
  }

  /** Sample the game's own `serialize()` while `active()` is true; `from` seeds the list (a point just returned to). */
  watch(
    run: { game: () => Game | null; score: () => number; active: () => boolean },
    from?: RevivePoint,
    used = 0,
  ): void {
    this.used = used;
    const sample = (): { state: unknown; score: number } | null => {
      const state = run.game()?.serialize?.();
      return state === null || state === undefined ? null : { state, score: run.score() };
    };
    this.begin(sample, run.active, from);
  }

  end(): void {
    if (this.timer !== null) clearInterval(this.timer);
    this.timer = null;
  }

  /** Whether a run in this lives mode can still be continued. */
  allows(livesMode: LivesMode): boolean {
    return this.points.length > 0 && this.used < MODE_RULES[livesMode].adRevives;
  }

  /** The newest moment at least a few seconds back, or the earliest one when the run was short. */
  pick(livesMode: LivesMode): RevivePoint | null {
    if (!this.allows(livesMode)) return null;
    const old = this.points.filter((p) => p.at <= this.clock - REWIND_MS);
    return (old[old.length - 1] ?? this.points[0])?.point ?? null;
  }
}
