import { CampaignProgress, CanvasGame, type Point, type View } from '@halo/game-utils';
import { Sfx } from './audio';
import { LEVELS_KEY } from './config';
import { Director } from './director';
import { createState, startLevel } from './logic/game';
import { restoreRun, serializeRun, type SavedRun } from './logic/persistence';
import { nextSelection } from './logic/select';
import type { GameState } from './logic/types';
import { drawFrame, type Frame } from './view/draw';
import { Effects } from './view/effects';
import { cellAt, computeLayout, swipeTarget, type Layout } from './view/layout';
import { Prompts } from './view/prompts';

/** Sweet Swap: swap neighbouring sweets to line up three or more; clear each level's goals in the journey. */
export class SweetSwapGame extends CanvasGame {
  private sound!: Sfx;
  private layout!: Layout;
  private director!: Director;
  private fx = new Effects();
  private prompts = new Prompts();
  private selected: number | null = null;
  private clockMs = 0;
  private savedState: GameState | null = null;
  private progress!: CampaignProgress;

  protected override async onMount(): Promise<void> {
    this.sound = new Sfx(this.ctx.audio, this.ctx.haptics);
    this.layout = computeLayout(this.view);
    this.progress = await CampaignProgress.endless(this.ctx.storage, LEVELS_KEY);
  }

  protected override onDestroy(): void {
    this.sound.dispose();
  }

  protected begin(mode: string, seed: string, resume: boolean): void {
    const saved = resume ? this.savedState : null;
    const state = saved ?? this.newState(mode, seed);
    if (state.level > 0) this.pickedLevel = state.level;
    this.savedState = null;
    this.fx = new Effects();
    this.prompts = new Prompts();
    this.selected = null;
    this.layout = computeLayout(this.view, state.level > 0);
    this.director = new Director(state, {
      rng: (s) => this.ctx.rng(s),
      sound: this.sound,
      fx: this.fx,
      prompts: this.prompts,
      layout: () => this.layout,
      report: (score) => this.ctx.report.score(score),
    });
    this.ctx.report.score(state.score);
  }

  private newState(mode: string, seed: string): GameState {
    const rng = this.ctx.rng(`${seed}:init`);
    const state = createState(mode, seed, rng);
    if (state.level === 0) return state;
    return startLevel(state, this.pickedLevel ?? this.progress.startLevel, rng);
  }

  /** The journey moved on: remember it, and make a restart replay the new level. */
  private trackLevel(level: number): void {
    if (level === 0 || level === this.pickedLevel) return;
    this.pickedLevel = level;
    this.progress.reach(level);
  }

  protected update(dtMs: number): void {
    const d = this.director;
    this.clockMs += dtMs;
    this.fx.update(dtMs);
    this.prompts.update(dtMs, d.state.board, d.phase === 'idle');
    if (d.update(dtMs)) this.end();
    this.trackLevel(d.state.level);
  }

  private end(): void {
    if (this.finished) return;
    const s = this.director.state;
    this.sound.levelFailed();
    this.finish(s.score, { level: s.level, bestCascade: s.bestCascade, cleared: s.cleared });
  }

  protected override onTap(at: Point): void {
    if (!this.director.canAct()) return;
    const cell = cellAt(this.layout, at);
    if (cell === null) return;
    const out = nextSelection(this.selected, cell);
    this.selected = out.selected;
    if (out.swap) this.swapCells(out.swap[0], out.swap[1]);
    else if (out.selected !== null) this.sound.select();
  }

  protected override onDragEnd(at: Point, from: Point): void {
    if (!this.director.canAct()) return;
    const pair = swipeTarget(this.layout, from, at);
    if (!pair) return;
    this.selected = null;
    this.swapCells(pair[0], pair[1]);
  }

  private swapCells(a: number, b: number): void {
    this.prompts.touch();
    this.director.trySwap(a, b);
  }

  protected draw(g: CanvasRenderingContext2D, view: View): void {
    const d = this.director;
    this.layout = computeLayout(view, d.state.level > 0);
    const frame: Frame = {
      state: d.state,
      phase: d.phase,
      progress: d.progress,
      swap: d.swap,
      clearing: d.clearing,
      drops: d.drops,
      selected: this.selected,
      hint: this.prompts.hint,
      clockMs: this.clockMs,
      banner: this.prompts.banner,
    };
    drawFrame(g, { view, layout: this.layout, frame, fx: this.fx });
  }

  protected save(): unknown {
    const s = this.director?.stable;
    return s && !this.finished ? serializeRun(s) : null;
  }

  protected load(saved: unknown): { mode: string; seed: string } | null {
    const run = restoreRun(saved as SavedRun);
    if (!run) return null;
    this.savedState = run;
    return { mode: run.mode, seed: run.seed };
  }
}
