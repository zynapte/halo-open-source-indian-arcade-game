import { CanvasGame, type Point, type View } from '@halo/game-utils';
import { Sfx } from './audio';
import { CONFIG } from './config';
import {
  createGame,
  step,
  stepMsFor,
  tickBonus,
  turn,
  type Cell,
  type Dir,
  type GameEvent,
  type GameState,
} from './logic/game';
import { restoreRun, serializeRun, type SavedRun } from './logic/persistence';
import { drawFrame } from './view/draw';
import { Fx } from './view/fx';
import { centreOf, computeLayout, type Layout } from './view/layout';

const SWIPE_PX = 18;
const OVER_WAIT_MS = 800;
const TURN_RIGHT: Record<Dir, Dir> = { up: 'right', right: 'down', down: 'left', left: 'up' };
const TURN_LEFT: Record<Dir, Dir> = { up: 'left', left: 'down', down: 'right', right: 'up' };
const KEYS: Record<string, Dir> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
};

/** Snake: swipe (or tap left/right) to steer, eat to grow, never touch yourself or the wall. */
export class SnakeGame extends CanvasGame {
  private state!: GameState;
  private sound!: Sfx;
  private layout!: Layout;
  private fx = new Fx();
  private prev: Cell[] = [];
  private acc = 0;
  private clockMs = 0;
  private overMs = 0;
  private anchor: Point | null = null;
  private loaded: GameState | null = null;

  protected override onMount(): void {
    this.sound = new Sfx(this.ctx.audio, this.ctx.haptics);
    this.layout = computeLayout(this.view);
  }

  protected override onDestroy(): void {
    this.sound.dispose();
  }

  protected begin(mode: string, seed: string, resume: boolean): void {
    this.layout = computeLayout(this.view);
    const rng = (s: string) => this.ctx.rng(s);
    this.state =
      resume && this.loaded
        ? this.loaded
        : createGame(mode, seed, { cols: CONFIG.cols, rows: this.layout.rows }, rng);
    this.loaded = null;
    this.prev = this.state.snake;
    this.fx = new Fx();
    this.acc = 0;
    this.overMs = 0;
    this.ctx.report.score(this.state.score);
  }

  // --- input -------------------------------------------------------------

  private steer(dir: Dir): void {
    const next = turn(this.state, dir);
    if (next === this.state) return;
    this.state = next;
    this.sound.turn();
  }

  protected override onDragStart(at: Point): void {
    this.anchor = at;
  }

  /** Each time the finger travels far enough in one direction, that is a turn; the next swipe starts from there. */
  protected override onDragMove(at: Point): void {
    const a = this.anchor;
    if (!a) return;
    const dx = at.x - a.x;
    const dy = at.y - a.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_PX) return;
    this.steer(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up');
    this.anchor = at;
  }

  protected override onDragEnd(): void {
    this.anchor = null;
  }

  /** One-thumb play: tap the left half to turn left, the right half to turn right. */
  protected override onTap(at: Point): void {
    const heading = this.state.queue.at(-1) ?? this.state.dir;
    this.steer((at.x < this.view.width / 2 ? TURN_LEFT : TURN_RIGHT)[heading]);
  }

  protected override onKey(key: string, pressed: boolean): void {
    const dir = KEYS[key];
    if (pressed && dir) this.steer(dir);
  }

  // --- loop --------------------------------------------------------------

  protected update(dtMs: number): void {
    this.clockMs += dtMs;
    this.fx.update(dtMs);
    if (!this.state.alive) return this.afterDeath(dtMs);
    const bonus = tickBonus(this.state, dtMs);
    this.state = bonus.state;
    this.acc += dtMs;
    let stepMs = stepMsFor(this.state);
    while (this.acc >= stepMs && this.state.alive) {
      this.acc -= stepMs;
      this.prev = this.state.snake;
      const out = step(this.state, (s) => this.ctx.rng(s));
      this.state = out.state;
      out.events.forEach((e) => this.react(e));
      stepMs = stepMsFor(this.state);
    }
  }

  private react(e: GameEvent): void {
    const head = centreOf(this.layout, this.state.snake[0] as Cell);
    if (e.type === 'eat') {
      this.fx.burst(head, CONFIG.colors.food, 12, 130);
      this.fx.popup(head, `+${e.points}`, '#FFFFFF');
      this.sound.eat(this.state.eaten);
      this.ctx.report.score(this.state.score);
    } else if (e.type === 'bonus') {
      this.fx.burst(head, CONFIG.colors.bonus, 18, 170);
      this.fx.popup(head, `+${e.points}`, CONFIG.colors.bonus);
      this.sound.bonus();
      this.ctx.report.score(this.state.score);
    } else if (e.type === 'bonusSpawn') {
      this.fx.burst(centreOf(this.layout, e.at), CONFIG.colors.bonus, 8, 90);
      this.sound.bonusSpawn();
    } else if (e.type === 'die') {
      this.fx.burst(head, CONFIG.colors.head, 26, 220);
      this.fx.shake(10);
      this.sound.die();
    }
  }

  private afterDeath(dtMs: number): void {
    this.overMs += dtMs;
    if (this.overMs < OVER_WAIT_MS) return;
    this.finish(this.state.score, {
      length: this.state.snake.length,
      eaten: this.state.eaten,
      reason: this.state.deathReason,
    });
  }

  protected draw(g: CanvasRenderingContext2D, view: View): void {
    this.layout = computeLayout(view);
    const t = this.state.alive ? Math.min(1, this.acc / stepMsFor(this.state)) : 1;
    drawFrame(
      g,
      {
        view,
        layout: this.layout,
        frame: { state: this.state, prev: this.prev, t, clockMs: this.clockMs },
      },
      this.fx,
    );
  }

  protected save(): unknown {
    return this.state?.alive ? serializeRun(this.state) : null;
  }

  protected load(saved: unknown): { mode: string; seed: string } | null {
    const run = restoreRun(saved as SavedRun);
    if (!run) return null;
    this.loaded = run;
    return { mode: run.mode, seed: run.seed };
  }
}
