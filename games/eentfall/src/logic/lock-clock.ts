import { CONFIG } from '../config';

/** Gravity accumulator plus lock-delay bookkeeping (move reset limit, lowest row reached). */
export class LockClock {
  gravityMs = 0;
  lockMs = 0;
  private resets = 0;
  private lowestY = 0;

  /** Fresh piece at row `y`. */
  reset(y: number): void {
    this.gravityMs = 0;
    this.lockMs = 0;
    this.resets = 0;
    this.lowestY = y;
  }

  /** The piece reached row `y`; a new lowest row refills the move resets. */
  reached(y: number): void {
    if (y <= this.lowestY) return;
    this.lowestY = y;
    this.resets = 0;
  }

  /** A move or rotation while resting restarts the timer, a limited number of times. */
  refresh(grounded: boolean): void {
    if (!grounded || this.resets >= CONFIG.maxLockResets) return;
    this.lockMs = 0;
    this.resets++;
  }

  /** Add resting time; true when the delay has run out. */
  rest(dtMs: number): boolean {
    this.lockMs += dtMs;
    return this.lockMs >= CONFIG.lockDelayMs;
  }
}
