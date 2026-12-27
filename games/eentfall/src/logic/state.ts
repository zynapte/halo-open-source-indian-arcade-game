import type { Rng } from '@halo/game-sdk';
import { CONFIG, getGravityMs, levelForLines, type TetrominoType } from '../config';
import { PieceBag } from './bag';
import {
  clearLines,
  createEmptyGrid,
  fits,
  ghostY,
  isEmptyGrid,
  isLockOut,
  lockInto,
  type Grid,
} from './board';
import { shifted, spawnPiece, type Piece } from './pieces';
import { scoreClear, sprintScore, winTarget } from './scoring';
import { detectSpin, type Spin } from './spin';
import { tryRotate } from './srs';
import { LockClock } from './lock-clock';
import { parseSaved } from './persistence';
import type { LockResult, EentfallSaved } from './types';

export type { LockResult, EentfallSaved } from './types';

/** Pure game rules (no DOM, no audio): the view layer reads this and calls the action methods. */
export class GameState {
  grid: Grid = createEmptyGrid();
  piece: Piece;
  hold: TetrominoType | null = null;
  canHold = true;
  score = 0;
  lines = 0;
  level = 1;
  /** Level the run began on; cleared lines count up from here. */
  startLevel = 1;
  combo = 0;
  backToBack = false;
  gameOver = false;
  won = false;
  elapsedMs = 0;
  pieces = 0;
  private readonly bag: PieceBag;
  private readonly clock = new LockClock();
  private lastWasRotation = false;
  private lastKick = 0;

  constructor(
    public readonly mode: string,
    rng: Rng,
  ) {
    this.bag = new PieceBag(rng);
    this.piece = this.spawn(this.bag.next());
  }

  get next(): TetrominoType[] {
    return this.bag.peek(CONFIG.nextCount);
  }

  get ghostY(): number {
    return ghostY(this.grid, this.piece);
  }

  get grounded(): boolean {
    return !fits(this.grid, shifted(this.piece, 0, 1));
  }

  move(dx: number): boolean {
    if (this.gameOver) return false;
    const moved = shifted(this.piece, dx, 0);
    if (!fits(this.grid, moved)) return false;
    this.piece = moved;
    this.lastWasRotation = false;
    this.clock.refresh(this.grounded);
    return true;
  }

  rotate(direction: 1 | -1): boolean {
    if (this.gameOver) return false;
    const result = tryRotate(this.grid, this.piece, direction);
    if (!result) return false;
    this.piece = result.piece;
    this.lastWasRotation = true;
    this.lastKick = result.kickIndex;
    this.clock.refresh(this.grounded);
    return true;
  }

  /** Move down one row and score it. Returns false when resting on the stack. */
  softDropStep(): boolean {
    if (this.gameOver || this.grounded) return false;
    this.stepDown();
    this.score += CONFIG.scores.softDropPerCell;
    return true;
  }

  hardDrop(): { rows: number; result: LockResult | null } {
    if (this.gameOver) return { rows: 0, result: null };
    const rows = this.ghostY - this.piece.y;
    if (rows > 0) this.lastWasRotation = false;
    this.piece = { ...this.piece, y: this.ghostY };
    this.score += rows * CONFIG.scores.hardDropPerCell;
    return { rows, result: this.lockPiece() };
  }

  swapHold(): boolean {
    if (this.gameOver || !this.canHold) return false;
    const incoming = this.hold ?? this.bag.next();
    this.hold = this.piece.type;
    this.piece = this.spawn(incoming);
    this.canHold = false;
    return true;
  }

  /** Advance gravity, lock delay and the clock. Returns a result when a piece locked. */
  update(dtMs: number, softDrop: boolean): LockResult | null {
    if (this.gameOver) return null;
    this.elapsedMs += dtMs;
    this.applyGravity(dtMs, softDrop);
    if (!this.grounded) {
      this.clock.lockMs = 0;
      return null;
    }
    return this.clock.rest(dtMs) ? this.lockPiece() : null;
  }

  /** The score the host records: points normally, time-based for a Sprint. */
  finalScore(): number {
    return this.mode === 'sprint' ? sprintScore(this.won, this.elapsedMs, this.lines) : this.score;
  }

  private applyGravity(dtMs: number, softDrop: boolean): void {
    const gravity = getGravityMs(this.level);
    const interval = softDrop
      ? Math.max(CONFIG.minSoftDropMs, gravity / CONFIG.softDropFactor)
      : gravity;
    this.clock.gravityMs += dtMs;
    while (this.clock.gravityMs >= interval && !this.grounded) {
      this.clock.gravityMs -= interval;
      this.stepDown();
      if (softDrop) this.score += CONFIG.scores.softDropPerCell;
    }
    if (this.grounded) this.clock.gravityMs = 0;
  }

  private stepDown(): void {
    this.piece = shifted(this.piece, 0, 1);
    this.lastWasRotation = false;
    this.clock.reached(this.piece.y);
  }

  private spawn(type: TetrominoType): Piece {
    const piece = spawnPiece(type);
    this.clock.reset(piece.y);
    this.lastWasRotation = false;
    if (!fits(this.grid, piece)) this.gameOver = true;
    return piece;
  }

  private lockPiece(): LockResult {
    const spin = detectSpin(this.grid, this.piece, this.lastWasRotation, this.lastKick);
    const lockedOut = isLockOut(this.piece);
    const cleared = clearLines(lockInto(this.grid, this.piece));
    this.grid = cleared.grid;
    this.pieces++;
    const result = this.applyClear(cleared.rows, spin);
    this.canHold = true;
    if (lockedOut) this.gameOver = true;
    if (!this.gameOver) this.piece = this.spawn(this.bag.next());
    return result;
  }

  private applyClear(rows: number[], spin: Spin): LockResult {
    const lines = rows.length;
    const perfect = lines > 0 && isEmptyGrid(this.grid);
    const outcome = scoreClear({
      lines,
      spin,
      perfect,
      backToBack: this.backToBack,
      combo: this.combo,
      level: this.level,
    });
    this.score += outcome.points;
    this.combo = lines > 0 ? this.combo + 1 : 0;
    if (lines > 0) this.backToBack = outcome.difficult;
    this.lines += lines;
    const previous = this.level;
    this.level = this.startLevel - 1 + levelForLines(this.lines);
    this.checkFinished();
    return {
      linesCleared: lines,
      clearedRows: rows,
      points: outcome.points,
      label: outcome.label,
      spin,
      perfect,
      levelUp: this.level > previous,
    };
  }

  private checkFinished(): void {
    if (this.lines < winTarget(this.mode)) return;
    this.won = true;
    this.gameOver = true;
  }

  serialize(): EentfallSaved {
    const { score, lines, combo, backToBack, hold, canHold, elapsedMs, pieces, mode, startLevel } =
      this;
    return {
      grid: this.grid.map((row) => [...row]),
      piece: { ...this.piece },
      bag: this.bag.serialize(),
      ...{ score, lines, combo, backToBack, hold, canHold, elapsedMs, pieces, mode, startLevel },
    };
  }

  /** Load a saved run; returns false (leaving state untouched) when the data is not valid. */
  restore(data: Partial<EentfallSaved> | null | undefined): boolean {
    const saved = parseSaved(data);
    if (!saved) return false;
    const { bag, ...fields } = saved;
    Object.assign(this, fields, { level: saved.startLevel - 1 + levelForLines(saved.lines) });
    this.bag.restore(bag);
    this.clock.reset(saved.piece.y);
    return true;
  }
}
