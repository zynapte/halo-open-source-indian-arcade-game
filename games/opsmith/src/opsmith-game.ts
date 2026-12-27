import {
  LADDER_KEY,
  PuzzleGame,
  type PuzzleProgress,
  type PuzzleStep,
  PuzzleSfx,
  inside,
  type Point,
  type View,
} from '@halo/game-utils';
import { CONFIG } from './config';
import {
  advance,
  atLevel,
  createGame,
  place,
  tapGap,
  tick,
  useHint,
  type GameEvent,
  type GameState,
} from './logic/game';
import { restoreRun, serializeRun, type SavedRun } from './logic/persistence';
import { drawFrame } from './view/draw';
import { computeLayout, gapAt, keyAt, type Layout } from './view/layout';

/** Opsmith: pick the sign for every gap so the numbers add up to the target. */
export class OpsmithGame extends PuzzleGame<GameState, GameEvent> {
  protected readonly solvedPauseMs = CONFIG.solvedPauseMs;
  protected readonly overPauseMs = CONFIG.overPauseMs;
  private sfx!: PuzzleSfx;
  private layout!: Layout;

  protected override async onMount(): Promise<void> {
    this.sfx = new PuzzleSfx(this.ctx.audio, this.ctx.haptics);
    await this.openLadder(LADDER_KEY, 'classic');
  }

  protected sound(): PuzzleSfx {
    return this.sfx;
  }

  protected jumpTo(state: GameState, level: number): GameState {
    return atLevel(state, level);
  }

  protected create(mode: string, seed: string): GameState {
    return createGame(mode, seed, this.livesMode);
  }

  protected progress(state: GameState): PuzzleProgress {
    return state.run;
  }

  protected tick(state: GameState, dtMs: number): PuzzleStep<GameState, GameEvent> {
    return tick(state, dtMs);
  }

  protected advance(state: GameState): PuzzleStep<GameState, GameEvent> {
    return advance(state);
  }

  protected pack(state: GameState): SavedRun {
    return serializeRun(state);
  }

  protected unpack(saved: unknown): GameState | null {
    return restoreRun(saved as SavedRun);
  }

  protected layoutFor(): void {
    const { numbers, ops } = this.state.puzzle;
    this.layout = computeLayout(this.view, numbers.length, ops);
  }

  protected override onTap(at: Point): void {
    if (this.state.run.phase !== 'playing') return;
    if (inside(this.layout.hint, at)) return this.apply(useHint(this.state));
    const op = keyAt(this.layout, at.x, at.y);
    if (op) return this.apply(place(this.state, op));
    const gap = gapAt(this.layout, at.x, at.y);
    if (gap >= 0) this.apply(tapGap(this.state, gap));
  }

  protected onEvent(e: GameEvent): void {
    if (e.type === 'place') this.sfx.place();
    else if (e.type === 'remove') this.sfx.remove();
    else if (e.type === 'select') this.sfx.select();
    else if (e.type === 'hint') this.sfx.hint();
    else this.sfx.over();
  }

  protected popupAt(): Point {
    return { x: this.layout.targetNumber.x, y: this.layout.targetNumber.y + 70 };
  }

  protected draw(g: CanvasRenderingContext2D, view: View): void {
    drawFrame(g, view, {
      state: this.state,
      layout: this.layout,
      shakeMs: this.shakeMs,
      flashMs: this.flashMs,
      popups: this.popups,
    });
  }
}
