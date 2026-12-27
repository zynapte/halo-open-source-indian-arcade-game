import type { Rng } from '@halo/game-sdk';
import type { Sfx } from './audio';
import { CONFIG } from './config';
import { hasMoves, isValidSwap, shuffleBoard, swapCells } from './logic/board';
import { advanceLevel, isOver, refillSeed, spendMove, tickTime } from './logic/game';
import { creditClear, goalDone, levelWon } from './logic/goals';
import { applyClear, collapse, resolveBombSwap, resolveMatches } from './logic/resolve';
import type { ClearResult, GameState } from './logic/types';
import type { Phase } from './view/draw';
import type { Effects } from './view/effects';
import type { Prompts } from './view/prompts';
import { clearEffects, createdEffects, fireEffects, levelClearEffects } from './view/reactions';
import type { Layout } from './view/layout';

export interface Hooks {
  rng: (seed: string) => Rng;
  sound: Sfx;
  fx: Effects;
  prompts: Prompts;
  layout: () => Layout;
  report: (score: number) => void;
}

const LEVEL_UP_MS = 1900;
const LOW_MOVES = 3;

/** Runs one turn at a time: swap, clear, fall, cascade, settle, then level-up or game over. */
export class Director {
  phase: Phase = 'idle';
  swap: [number, number] | null = null;
  clearing = new Set<number>();
  drops: number[] = [];
  /** Last settled state: what we save, so a half-animated move is never persisted. */
  stable: GameState;
  private phaseMs = 0;
  private phaseLen = 1;
  private swapValid = false;
  private pending: ClearResult | null = null;
  private cascade = 1;

  constructor(
    public state: GameState,
    private readonly h: Hooks,
  ) {
    this.stable = state;
    if (state.level > 0) h.prompts.show(`Level ${state.level}`, 1400);
  }

  get progress(): number {
    return this.phase === 'idle' ? 1 : Math.min(1, this.phaseMs / this.phaseLen);
  }

  canAct(): boolean {
    return this.phase === 'idle' && !isOver(this.state);
  }

  /** Advance the clock and the current phase. Returns true once the run has ended. */
  update(dtMs: number): boolean {
    if (this.state.timeLeftMs !== null) this.state = tickTime(this.state, dtMs);
    if (this.phase === 'idle') return isOver(this.state);
    this.phaseMs += dtMs;
    if (this.phaseMs >= this.phaseLen) this.endPhase();
    return false;
  }

  private start(phase: Phase, ms: number): void {
    this.phase = phase;
    this.phaseMs = 0;
    this.phaseLen = ms;
  }

  private endPhase(): void {
    if (this.phase === 'swap') this.afterSwap();
    else if (this.phase === 'unswap') this.settle();
    else if (this.phase === 'clear') this.afterClear();
    else if (this.phase === 'fall') this.afterFall();
    else if (this.phase === 'levelup') this.nextLevel();
  }

  trySwap(a: number, b: number): void {
    this.swapValid = isValidSwap(this.state.board, a, b);
    this.swap = [a, b];
    this.state = { ...this.state, board: swapCells(this.state.board, a, b) };
    this.cascade = 1;
    this.start('swap', CONFIG.timing.swapMs);
    this.h.sound.swap();
  }

  private afterSwap(): void {
    const swap = this.swap;
    if (!swap) return this.settle();
    if (!this.swapValid) {
      this.state = { ...this.state, board: swapCells(this.state.board, swap[0], swap[1]) };
      this.start('unswap', CONFIG.timing.swapMs);
      this.h.sound.invalid();
      return;
    }
    this.state = spendMove(this.state);
    if (
      this.state.movesLeft !== null &&
      this.state.movesLeft > 0 &&
      this.state.movesLeft <= LOW_MOVES
    )
      this.h.sound.lowMoves();
    this.beginClear(
      resolveBombSwap(this.state.board, swap[0], swap[1], this.cascade) ??
        resolveMatches(this.state.board, swap, this.cascade),
    );
  }

  private beginClear(result: ClearResult | null): void {
    if (!result) return this.settle();
    const { fx, sound, layout } = this.h;
    const before = this.state;
    this.pending = result;
    this.clearing = new Set(result.cleared);
    this.state = creditClear(before, before.board, {
      cells: result.cleared,
      points: result.points,
      cascade: this.cascade,
    });
    this.h.report(this.state.score);
    clearEffects({ fx, layout: layout() }, before.board, result, this.cascade);
    createdEffects(fx, layout(), result);
    fireEffects(fx, layout(), result);
    sound.match(this.cascade, result.cleared.length);
    result.fires.forEach((f) => f.special !== 'none' && sound.fire(f.special));
    if (result.created.size > 0) sound.created();
    sound.praise(this.cascade);
    if (this.goalJustMet(before)) sound.goal();
    this.start('clear', CONFIG.timing.clearMs);
  }

  private goalJustMet(before: GameState): boolean {
    return this.state.goals.some((g, i) => {
      const old = before.goals[i];
      return !!old && !goalDone(old, before.levelScore) && goalDone(g, this.state.levelScore);
    });
  }

  private afterClear(): void {
    if (!this.pending) return this.settle();
    const cleared = applyClear(this.state.board, this.pending);
    const out = collapse(cleared, this.h.rng(refillSeed(this.state)), this.state.kinds);
    this.state = { ...this.state, board: out.board, fills: this.state.fills + 1 };
    this.drops = out.drops;
    this.pending = null;
    this.clearing = new Set();
    const tallest = Math.max(...out.drops, 1);
    this.start('fall', Math.max(CONFIG.timing.fallMinMs, tallest * CONFIG.timing.fallMsPerRow));
  }

  private afterFall(): void {
    this.drops = [];
    this.cascade += 1;
    this.beginClear(resolveMatches(this.state.board, null, this.cascade));
  }

  /** Back to idle: reshuffle if stuck, then check for a level win or the end. */
  private settle(): void {
    this.phase = 'idle';
    this.swap = null;
    this.reshuffleIfStuck();
    if (levelWon(this.state)) return this.beginLevelUp();
    this.stable = this.state;
  }

  private reshuffleIfStuck(): void {
    if (hasMoves(this.state.board)) return;
    const rng = this.h.rng(`${refillSeed(this.state)}:shuffle`);
    this.state = {
      ...this.state,
      board: shuffleBoard(this.state.board, rng),
      fills: this.state.fills + 1,
    };
    this.h.prompts.show('Shuffle!');
    this.h.sound.shuffle();
  }

  private beginLevelUp(): void {
    this.h.sound.levelComplete();
    levelClearEffects(this.h.fx, this.h.layout());
    this.h.prompts.show(`Level ${this.state.level} complete!`, LEVEL_UP_MS - 200);
    this.start('levelup', LEVEL_UP_MS);
  }

  private nextLevel(): void {
    const { state, bonus } = advanceLevel(this.state, this.h.rng(`${this.state.seed}:journey`));
    this.state = state;
    this.stable = state;
    this.phase = 'idle';
    this.h.report(state.score);
    this.h.prompts.show(`Level ${state.level}  +${bonus}`, 1500);
  }
}
