import { CanvasGame, SoundKit, type Point, type View } from '@halo/game-utils';
import { CONFIG, type Style } from './config';
import { createGame, finalScore, play, type Ball, type GameState } from './logic/game';
import { restoreRun, serializeRun, type SavedRun } from './logic/persistence';
import { drawBook, drawResult } from './book';
import { drawBoard, type Shown } from './board';
import { drawButtons, styleAt } from './buttons';
import { computeLayout, type Layout } from './view';

const MS = 1000;

const shownOf = (s: GameState): Shown => ({
  runs: s.runs,
  wickets: s.wickets,
  balls: s.balls,
  target: s.target,
  history: s.history,
});

/** Book Cricket: pick a batting style, open the book, and the last digit of the page is your shot. */
export class BookCricketGame extends CanvasGame {
  private state!: GameState;
  private shown!: Shown;
  private sound!: SoundKit;
  private layout!: Layout;
  private pending: { ball: Ball; state: GameState } | null = null;
  private flipMs = 0;
  private resultMs = 0;
  private lastBall: Ball | null = null;

  protected override onMount(): void {
    this.sound = new SoundKit(this.ctx.audio, this.ctx.haptics);
  }

  protected override onDestroy(): void {
    this.sound.dispose();
  }

  protected begin(mode: string, seed: string, resume: boolean): void {
    if (!resume) this.state = createGame(mode, seed, this.ctx.rng(seed));
    this.shown = shownOf(this.state);
    this.pending = null;
    this.flipMs = 0;
    this.resultMs = 0;
    this.lastBall = this.state.history[this.state.history.length - 1] ?? null;
    this.ctx.report.score(this.state.runs);
  }

  protected override onTap(at: Point): void {
    const style = this.layout && styleAt(this.layout.buttons, at);
    if (style) this.bat(style);
  }

  private bat(style: Style): void {
    if (this.pending || this.finished || this.state.status !== 'playing') return;
    const out = play(this.state, style, this.ctx.rng(this.seed));
    if (!out) return;
    this.pending = { ball: out.ball, state: out.state };
    this.flipMs = CONFIG.flipMs;
    this.sound.tone({ hz: 300, ms: 60, type: 'square', volume: 0.12 });
    this.sound.haptic('tap');
  }

  protected update(dtMs: number): void {
    if (this.resultMs > 0) this.resultMs = Math.max(0, this.resultMs - dtMs);
    if (this.flipMs <= 0 || !this.pending) return this.maybeFinish();
    this.flipMs -= dtMs;
    if (this.flipMs > 0) return;
    this.land(this.pending);
    this.pending = null;
  }

  private land({ ball, state }: { ball: Ball; state: GameState }): void {
    this.state = state;
    this.shown = shownOf(state);
    this.lastBall = ball;
    this.resultMs = CONFIG.resultMs * 2;
    this.ctx.report.score(state.runs);
    if (ball.out) {
      this.sound.melody([260, 200, 150], 90, { type: 'sawtooth', volume: 0.2 });
      this.sound.haptic('error');
    } else if (ball.runs >= 4) {
      this.sound.melody([523.25, 659.25, 783.99], 80, { type: 'sine' });
      this.sound.haptic('success');
    } else {
      this.sound.tone({ hz: 380 + ball.runs * 40, ms: 90, type: 'triangle' });
      this.sound.haptic('selection');
    }
  }

  private maybeFinish(): void {
    if (this.state.status === 'playing' || this.resultMs > 0 || this.finished) return;
    this.finish(finalScore(this.state), {
      won: this.state.status === 'won',
      runs: this.state.runs,
      target: this.state.target,
    });
  }

  protected draw(g: CanvasRenderingContext2D, view: View): void {
    this.layout = computeLayout(view);
    const sky = g.createLinearGradient(0, 0, 0, view.height);
    sky.addColorStop(0, CONFIG.colors.bgTop);
    sky.addColorStop(0.6, CONFIG.colors.bg);
    g.fillStyle = sky;
    g.fillRect(0, 0, view.width, view.height);
    drawBoard(g, this.layout.board, this.shown);
    drawBook(
      g,
      this.layout.book,
      this.lastBall?.page ?? null,
      this.flipMs > 0 ? this.flipMs / MS : 0,
    );
    drawResult(g, this.layout.book, this.lastBall, this.resultMs / (CONFIG.resultMs * 2));
    drawButtons(g, this.layout.buttons, !this.pending && this.state.status === 'playing');
  }

  protected save(): unknown {
    return this.state?.status === 'playing' && !this.pending ? serializeRun(this.state) : null;
  }

  protected load(saved: unknown): { mode: string; seed: string } | null {
    const run = restoreRun(saved as SavedRun);
    if (!run) return null;
    this.state = run;
    return { mode: run.mode, seed: run.seed };
  }
}
