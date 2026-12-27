import { CONFIG } from '../config';
import { findHint } from '../logic/board';
import type { Board } from '../logic/types';

const BANNER_MS = 1200;

/** Idle hint and short centre-screen messages. Purely presentational. */
export class Prompts {
  hint: [number, number] | null = null;
  banner: string | null = null;
  private idleMs = 0;
  private bannerMs = 0;

  /** Player acted or a move started: hide the hint and restart the idle timer. */
  touch(): void {
    this.hint = null;
    this.idleMs = 0;
  }

  reset(): void {
    this.touch();
    this.banner = null;
    this.bannerMs = 0;
  }

  show(text: string, ms = BANNER_MS): void {
    this.banner = text;
    this.bannerMs = ms;
  }

  /** `idle` is true while the board is waiting for input. */
  update(dtMs: number, board: Board, idle: boolean): void {
    if (this.bannerMs > 0 && (this.bannerMs -= dtMs) <= 0) this.banner = null;
    if (!idle) return;
    this.idleMs += dtMs;
    if (!this.hint && this.idleMs > CONFIG.hintAfterMs) this.hint = findHint(board);
  }
}
