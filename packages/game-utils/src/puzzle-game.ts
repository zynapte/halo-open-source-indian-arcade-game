import type { Point } from './canvas-draw';
import { CanvasGame } from './canvas-game';
import { motionReduced } from './motion';
import { difficultyOf } from './puzzle-run';

const SHAKE_MS = 420;
const FLASH_MS = 500;
const POPUP_MS = 900;

export interface PuzzlePopup {
  x: number;
  y: number;
  text: string;
  ttl: number;
}

/** The part of a run the shared loop reads. */
export interface PuzzleProgress {
  phase: 'playing' | 'solved' | 'over';
  mode: string;
  seed: string;
  level: number;
  score: number;
  solved: number;
  bestStreak: number;
  overReason: string | null;
}

export interface PuzzleSound {
  wrong(): void;
  solved(streak: number): void;
  dispose(): void;
}

export type PuzzleEvent = { type: string; points?: number; streak?: number };

export interface PuzzleStep<S, E extends PuzzleEvent> {
  state: S;
  events: E[];
}

/** Loop, feedback and resume shared by the one-puzzle-after-another maths games. */
export abstract class PuzzleGame<S, E extends PuzzleEvent> extends CanvasGame {
  protected state!: S;
  protected shakeMs = 0;
  protected flashMs = 0;
  protected popups: PuzzlePopup[] = [];
  private loaded: S | null = null;
  private waitMs = 0;

  protected abstract readonly solvedPauseMs: number;
  protected abstract readonly overPauseMs: number;
  protected abstract sound(): PuzzleSound;
  protected abstract create(mode: string, seed: string): S;
  /** The same new run, dealt at `level`. Classic runs climb the level ladder. */
  protected abstract jumpTo(state: S, level: number): S;
  protected abstract progress(state: S): PuzzleProgress;
  protected abstract tick(state: S, dtMs: number): PuzzleStep<S, E>;
  protected abstract advance(state: S): PuzzleStep<S, E>;
  protected abstract pack(state: S): unknown;
  protected abstract unpack(saved: unknown): S | null;
  protected abstract layoutFor(): void;
  protected abstract popupAt(): Point;
  /** Every event except a wrong answer and a solve. */
  protected abstract onEvent(event: E): void;

  protected override onDestroy(): void {
    this.sound().dispose();
  }

  protected begin(mode: string, seed: string, resume: boolean): void {
    this.state =
      resume && this.loaded ? this.loaded : this.jumpTo(this.create(mode, seed), this.firstLevel());
    this.loaded = null;
    this.waitMs = 0;
    this.shakeMs = 0;
    this.flashMs = 0;
    this.popups = [];
    this.reachLevel(this.progress(this.state).level);
    this.layoutFor();
    this.reportScore();
  }

  protected apply(step: PuzzleStep<S, E>): void {
    this.state = step.state;
    step.events.forEach((e) => this.react(e));
  }

  private react(e: E): void {
    if (e.type === 'wrong') this.onWrong();
    else if (e.type === 'solved') this.onSolved(e.points ?? 0, e.streak ?? 0);
    else this.onEvent(e);
  }

  private reportScore(): void {
    this.ctx.report.score(this.progress(this.state).score);
  }

  private onWrong(): void {
    this.shakeMs = motionReduced() ? 0 : SHAKE_MS;
    this.sound().wrong();
  }

  private onSolved(points: number, streak: number): void {
    this.flashMs = FLASH_MS;
    this.waitMs = this.solvedPauseMs;
    this.sound().solved(streak);
    const text = streak > 1 ? `+${points}  x${streak}` : `+${points}`;
    this.popups.push({ ...this.popupAt(), text, ttl: POPUP_MS });
    this.reportScore();
  }

  protected update(dtMs: number): void {
    this.shakeMs = Math.max(0, this.shakeMs - dtMs);
    this.flashMs = Math.max(0, this.flashMs - dtMs);
    this.popups = this.popups.map((p) => ({ ...p, ttl: p.ttl - dtMs })).filter((p) => p.ttl > 0);
    const { phase } = this.progress(this.state);
    if (phase === 'over') return this.finishSoon(dtMs);
    if (phase === 'solved') return this.afterSolve(dtMs);
    this.apply(this.tick(this.state, dtMs));
  }

  private afterSolve(dtMs: number): void {
    this.waitMs -= dtMs;
    if (this.waitMs > 0) return;
    this.apply(this.advance(this.state));
    if (this.progress(this.state).phase === 'playing') {
      this.reachLevel(this.progress(this.state).level);
      this.layoutFor();
    }
    this.reportScore();
  }

  private finishSoon(dtMs: number): void {
    this.waitMs += dtMs;
    if (this.waitMs < this.overPauseMs) return;
    const run = this.progress(this.state);
    this.finish(
      run.score,
      { solved: run.solved, level: difficultyOf(run.mode, run.level), bestStreak: run.bestStreak },
      { cleared: run.overReason === 'done' },
    );
  }

  /** Any puzzle in progress can be resumed (the puzzle is rebuilt from the seed). */
  protected save(): unknown {
    if (!this.state || this.progress(this.state).phase !== 'playing') return null;
    return this.pack(this.state);
  }

  protected load(saved: unknown): { mode: string; seed: string } | null {
    const state = this.unpack(saved);
    if (!state) return null;
    this.loaded = state;
    const { mode, seed } = this.progress(state);
    return { mode, seed };
  }
}
