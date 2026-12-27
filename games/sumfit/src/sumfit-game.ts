import {
  LADDER_KEY,
  inside,
  PuzzleGame,
  type Point,
  type PuzzleProgress,
  type PuzzleStep,
  type View,
} from '@halo/game-utils';
import { Sfx } from './audio';
import { CONFIG } from './config';
import { atLevel, createGame, type GameEvent, type GameState } from './logic/game';
import { restoreRun, serializeRun, type SavedRun } from './logic/persistence';
import { advance, place, remove, tick, useHint } from './logic/rules';
import { drawFrame } from './view/draw';
import { blankAt, computeLayout, tileAt, type Layout } from './view/layout';

/** Sumfit: fill the boxes with the tiles so the equation equals the target. */
export class SumfitGame extends PuzzleGame<GameState, GameEvent> {
  protected readonly solvedPauseMs = CONFIG.solvedPauseMs;
  protected readonly overPauseMs = CONFIG.overPauseMs;
  private sfx!: Sfx;
  private layout!: Layout;
  private clockMs = 0;

  protected override async onMount(): Promise<void> {
    this.sfx = new Sfx(this.ctx.audio, this.ctx.haptics);
    await this.openLadder(LADDER_KEY, 'classic');
  }

  protected sound(): Sfx {
    return this.sfx;
  }

  protected jumpTo(state: GameState, level: number): GameState {
    return atLevel(state, level);
  }

  protected create(mode: string, seed: string): GameState {
    return createGame(mode, seed, this.livesMode);
  }

  protected progress(state: GameState): PuzzleProgress {
    return state;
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
    const { puzzle, tiles } = this.state;
    this.layout = computeLayout(this.view, puzzle.slots.length, tiles.length);
  }

  protected override onTap(at: Point): void {
    if (this.state.phase !== 'playing') return;
    if (inside(this.layout.hint, at)) return this.apply(useHint(this.state));
    const tile = tileAt(this.layout, at.x, at.y);
    if (tile >= 0) return this.apply(place(this.state, tile));
    const blank = blankAt(this.layout, this.state.puzzle.slots, at.x, at.y);
    if (blank >= 0) this.apply(remove(this.state, blank));
  }

  protected onEvent(e: GameEvent): void {
    if (e.type === 'place') this.sfx.place();
    else if (e.type === 'remove') this.sfx.remove();
    else if (e.type === 'hint') this.sfx.hint();
    else this.sfx.over();
  }

  protected popupAt(): Point {
    return { x: this.layout.targetNumber.x, y: this.layout.targetNumber.y + 70 };
  }

  protected override update(dtMs: number): void {
    this.clockMs += dtMs;
    super.update(dtMs);
  }

  protected draw(g: CanvasRenderingContext2D, view: View): void {
    drawFrame(g, view, {
      state: this.state,
      layout: this.layout,
      shakeMs: this.shakeMs,
      flashMs: this.flashMs,
      popups: this.popups,
      clockMs: this.clockMs,
    });
  }
}
