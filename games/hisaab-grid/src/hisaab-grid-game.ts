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
  tapBlank,
  tick,
  useHint,
  type GameEvent,
  type GameState,
} from './logic/game';
import { restoreRun, serializeRun, type SavedRun } from './logic/persistence';
import { drawFrame } from './view/draw';
import { cellAt, computeLayout, tileAt, type Layout } from './view/layout';

/** Hisaab Grid: fill the empty squares so every row and column equation holds. */
export class HisaabGridGame extends PuzzleGame<GameState, GameEvent> {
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
    this.layout = computeLayout(this.view, this.state.puzzle.size, this.state.tiles.length);
  }

  protected override onTap(at: Point): void {
    if (this.state.run.phase !== 'playing') return;
    if (inside(this.layout.hint, at)) return this.apply(useHint(this.state));
    const tile = tileAt(this.layout, at.x, at.y);
    if (tile >= 0) return this.apply(place(this.state, tile));
    const cell = this.state.puzzle.cells[cellAt(this.layout, at.x, at.y)];
    if (cell && cell.blank >= 0) this.apply(tapBlank(this.state, cell.blank));
  }

  protected onEvent(e: GameEvent): void {
    if (e.type === 'place') this.sfx.place();
    else if (e.type === 'remove') this.sfx.remove();
    else if (e.type === 'select') this.sfx.select();
    else if (e.type === 'hint') this.sfx.hint();
    else this.sfx.over();
  }

  protected popupAt(): Point {
    return { x: this.view.width / 2, y: this.view.top + 100 };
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
