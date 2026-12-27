import type { GameContext } from './context';
import type { GameManifest, LivesMode } from './manifest';

export interface StartOptions {
  mode: string;
  seed: string;
  resume: boolean;
  /** Lives mode of this run, fixed once it starts. Read it only if the manifest sets `lives`. Default: standard. */
  livesMode?: LivesMode;
  /** Level the player picked for a new run (games with `manifest.levels`). Absent on resume. */
  level?: number;
}

export interface GameResult {
  score: number; // integer
  durationMs: number;
  mode: string;
  seed: string;
  meta?: Record<string, unknown>; // JSON-serialisable; e.g. move log
  /** Level-based games: the level this run ended on, and whether it was cleared. Feeds the Relaxed offer. */
  level?: number;
  cleared?: boolean;
}

export interface Game {
  mount(ctx: GameContext): Promise<void>; // build DOM/canvas inside ctx.root; load assets
  start(opts: StartOptions): void; // begin a run (if opts.resume, restore() was already called)
  pause(): void; // stop loop/timers; idempotent
  resume(): void; // idempotent
  restart(opts: { seed: string; livesMode?: LivesMode }): void; // new run, same mode
  serialize?(): unknown | null; // JSON-serialisable snapshot, or null if nothing to save
  restore?(state: unknown): void; // called before start({resume:true})
  destroy(): void; // remove ALL listeners/timers/DOM/audio; idempotent
}

export interface GameModule {
  manifest: GameManifest;
  createGame: () => Game;
}
