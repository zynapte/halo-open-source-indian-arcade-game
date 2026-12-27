import { LADDER_KEY, CanvasGame, livesFor, type Point, type View } from '@halo/game-utils';
import { Sfx } from './audio';
import { CONFIG, WAITS } from './config';
import {
  flip,
  isFinished,
  nextLevel,
  settle,
  tick,
  atLevel,
  createGame,
  type GameEvent,
  type GameState,
} from './logic/game';
import { restoreRun, serializeRun, type SavedRun } from './logic/persistence';
import { drawFrame } from './view/draw';
import { Fx } from './view/fx';
import { cardAt, computeLayout, type Layout } from './view/layout';
import { symbolColor } from './view/symbols';

/** Memory: peek at the board, then flip cards two at a time to find every pair. */
export class MemoryGame extends CanvasGame {
  private state!: GameState;
  private sound!: Sfx;
  private layout!: Layout;
  private fx = new Fx();
  private flips: number[] = [];
  private shakes: number[] = [];
  private glows: number[] = [];
  private shakeLeft: number[] = [];
  private clockMs = 0;
  private holdMs = 0;
  private waitMs = 0;
  private lastSecond = 0;
  private loaded: GameState | null = null;

  protected override async onMount(): Promise<void> {
    this.sound = new Sfx(this.ctx.audio, this.ctx.haptics);
    await this.openLadder(LADDER_KEY, 'classic');
  }

  protected override onDestroy(): void {
    this.sound.dispose();
  }

  protected begin(mode: string, seed: string, resume: boolean): void {
    const rng = this.ctx.rng(seed);
    const misses = livesFor(this.livesMode, CONFIG.extraMisses);
    this.state =
      resume && this.loaded
        ? this.loaded
        : atLevel(createGame(mode, seed, rng, misses), this.firstLevel(), rng);
    this.loaded = null;
    this.reachLevel(this.state.level);
    this.fx = new Fx();
    this.holdMs = 0;
    this.waitMs = 0;
    this.clockMs = 0;
    this.layoutFor(this.state);
    if (this.state.phase === 'preview') this.sound.preview();
    this.ctx.report.score(this.state.score);
  }

  /** Recompute the layout and per-card animation arrays for a (new) board. */
  private layoutFor(state: GameState): void {
    this.layout = computeLayout(this.view, state.cards.length);
    this.flips = state.cards.map((c) => (c.face === 'down' ? 0 : 1));
    this.shakes = state.cards.map(() => 0);
    this.glows = state.cards.map((c) => (c.face === 'matched' ? 1 : 0));
    this.shakeLeft = state.cards.map(() => 0);
  }

  protected override onTap(at: Point): void {
    const i = cardAt(this.layout, at.x, at.y);
    if (i < 0) return;
    const out = flip(this.state, i);
    this.state = out.state;
    out.events.forEach((e) => this.react(e));
  }

  private react(e: GameEvent): void {
    if (e.type === 'flip') this.sound.flip();
    else if (e.type === 'match') this.onMatch(e.cells, e.points, e.streak);
    else if (e.type === 'mismatch') this.onMismatch(e.cells);
    else if (e.type === 'cleared') this.onCleared(e.bonus);
    else this.sound.over();
  }

  private centre(i: number): { x: number; y: number } {
    const r = this.layout.cards[i] ?? { x: 0, y: 0, w: 0, h: 0 };
    return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
  }

  private onMatch(cells: [number, number], points: number, streak: number): void {
    const [a, b] = cells;
    const colour = symbolColor(this.state.cards[a]?.symbol ?? 0);
    cells.forEach((i) => {
      this.glows[i] = 1;
      this.fx.burst(this.centre(i), colour, 12);
    });
    const mid = {
      x: (this.centre(a).x + this.centre(b).x) / 2,
      y: (this.centre(a).y + this.centre(b).y) / 2,
    };
    this.fx.popup(mid, streak > 1 ? `+${points}  x${streak}` : `+${points}`, CONFIG.colors.gold);
    this.sound.match(streak);
    this.ctx.report.score(this.state.score);
  }

  private onMismatch(cells: [number, number]): void {
    cells.forEach((i) => (this.shakeLeft[i] = WAITS.shake));
    this.holdMs = CONFIG.mismatchHoldMs;
    this.sound.mismatch();
  }

  private onCleared(bonus: number): void {
    this.fx.popup(
      { x: this.view.width / 2, y: this.view.height * 0.4 },
      `Level ${this.state.level} clear  +${bonus}`,
      CONFIG.colors.gold,
      26,
    );
    this.sound.cleared();
    this.ctx.report.score(this.state.score);
    this.waitMs = WAITS.clear;
  }

  protected update(dtMs: number): void {
    this.clockMs += dtMs;
    this.fx.update(dtMs);
    this.animateCards(dtMs);
    if (
      this.state.phase === 'over' ||
      (this.state.phase === 'cleared' && this.state.mode === 'daily')
    )
      return this.finishSoon(dtMs);
    if (this.state.phase === 'cleared') return this.afterClear(dtMs);
    this.resolveMismatch(dtMs);
    const out = tick(this.state, dtMs);
    this.state = out.state;
    out.events.forEach((e) => this.react(e));
    this.warnLowTime();
  }

  private resolveMismatch(dtMs: number): void {
    if (!this.state.pending) return;
    this.holdMs -= dtMs;
    if (this.holdMs > 0) return;
    const out = settle(this.state);
    this.state = out.state;
    out.events.forEach((e) => this.react(e));
  }

  private warnLowTime(): void {
    const left = this.state.timeLeftMs;
    if (left === null || left > WAITS.lowTime) return;
    const second = Math.ceil(left / 1000);
    if (second !== this.lastSecond) this.sound.lowTime();
    this.lastSecond = second;
  }

  private animateCards(dtMs: number): void {
    const step = dtMs / CONFIG.flipMs;
    this.state.cards.forEach((card, i) => {
      const target = card.face === 'down' ? 0 : 1;
      const cur = this.flips[i] ?? 0;
      this.flips[i] = target > cur ? Math.min(target, cur + step) : Math.max(target, cur - step);
      const left = Math.max(0, (this.shakeLeft[i] ?? 0) - dtMs);
      this.shakeLeft[i] = left;
      this.shakes[i] = left > 0 ? Math.sin(left / 28) * 6 * (left / WAITS.shake) : 0;
      const glow = card.face === 'matched' ? 0.6 + 0.4 * Math.sin(this.clockMs / 260 + i) : 0;
      this.glows[i] = Math.max(glow, (this.glows[i] ?? 0) - dtMs / 400);
    });
  }

  private afterClear(dtMs: number): void {
    this.waitMs -= dtMs;
    if (this.waitMs > 0) return;
    this.state = nextLevel(this.state, this.ctx.rng(`${this.seed}:next`));
    this.reachLevel(this.state.level);
    this.layoutFor(this.state);
    this.sound.preview();
    this.ctx.report.score(this.state.score);
  }

  private finishSoon(dtMs: number): void {
    this.waitMs += dtMs;
    if (this.waitMs < WAITS.over) return;
    this.finish(this.state.score, {
      level: this.state.level,
      moves: this.state.moves,
      bestCombo: this.state.bestStreak,
    });
  }

  protected draw(g: CanvasRenderingContext2D, view: View): void {
    drawFrame(g, {
      view,
      layout: this.layout,
      frame: {
        state: this.state,
        flips: this.flips,
        shakes: this.shakes,
        glows: this.glows,
        clockMs: this.clockMs,
      },
      fx: this.fx,
    });
  }

  /** Only a settled, in-level board can be resumed (see restoreRun). */
  protected save(): unknown {
    const s = this.state;
    return s && s.phase === 'playing' && !s.pending && !isFinished(s) ? serializeRun(s) : null;
  }

  protected load(saved: unknown): { mode: string; seed: string } | null {
    const run = restoreRun(saved as SavedRun);
    if (!run) return null;
    this.loaded = run;
    return { mode: run.mode, seed: run.seed };
  }
}
