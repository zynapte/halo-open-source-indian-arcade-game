import type { Game, GameContext, Insets, LivesMode, Size, StartOptions } from '@halo/game-sdk';
import type { Point } from './canvas-draw';
import { createGameLoop, type GameLoop } from './game-loop';

/** Drawing area in CSS pixels. `top` and `bottom` already include the shell HUD and device insets. */
import { CampaignProgress } from './campaign-progress';

export interface View {
  width: number;
  height: number;
  top: number;
  bottom: number;
}

const SHELL_HUD = 64;
const FOOTER_PAD = 16;

/**
 * Base for canvas games: owns the canvas, resize, game loop, input wiring, save/resume plumbing
 * and the "report game over exactly once" rule. A game supplies its rules and its drawing.
 */
export abstract class CanvasGame implements Game {
  protected ctx!: GameContext;
  protected g!: CanvasRenderingContext2D;
  protected mode = '';
  protected seed = '';
  /** Lives mode of the current run (Standard unless the shell says otherwise). Only games with `manifest.lives` get one. */
  protected livesMode: LivesMode = 'standard';
  /** Level-based games: the level to play. Set from the shell's pick, then kept current so restart replays it. */
  protected pickedLevel: number | undefined;
  /** Saved progress of a level-based game, opened from `onMount`. */
  protected ladder: CampaignProgress | undefined;
  /** The one mode that climbs it; other modes always start on level 1 and record nothing. */
  private ladderMode = '';
  protected elapsedMs = 0;
  protected finished = false;
  private canvas: HTMLCanvasElement | null = null;
  private loop: GameLoop | null = null;
  private restored = false;
  private insets: Insets = { top: 0, right: 0, bottom: 0, left: 0 };
  private size: Size = { width: 390, height: 844, dpr: 1 };
  private dragFrom: Point | null = null;
  private offs: (() => void)[] = [];

  /** Start a run (or, when `resume` is true, keep the state `load` just restored). */
  protected abstract begin(mode: string, seed: string, resume: boolean): void;
  protected abstract update(dtMs: number): void;
  /** `alpha` is how far (0..1) the display is into the next fixed step, for smooth motion above 60 Hz. */
  protected abstract draw(g: CanvasRenderingContext2D, view: View, alpha?: number): void;
  /** JSON-safe snapshot of the current run, or null when there is nothing worth saving. */
  protected abstract save(): unknown;
  /** Apply a saved run; return its mode and seed, or null when the data is not usable. */
  protected abstract load(saved: unknown): { mode: string; seed: string } | null;

  /** Return a promise to load saved data before the first run begins. */
  protected onMount(): void | Promise<void> {}
  /** The canvas changed size; `ctx.size()` and `view` are already up to date. Also runs before `onMount`. */
  protected onResize(_size: Size): void {}
  /** Frames after `finish`, for games whose last animation is still playing. */
  protected afterFinish(_dtMs: number): void {}
  protected async openLadder(key: string, mode: string): Promise<void> {
    this.ladderMode = mode;
    this.ladder = await CampaignProgress.endless(this.ctx.storage, key);
  }

  /** Level a new run starts on: the picked one, or else the first not cleared yet. */
  protected firstLevel(): number {
    if (this.mode !== this.ladderMode) return 1;
    return this.pickedLevel ?? this.ladder?.startLevel ?? 1;
  }

  /** Call with the level on screen: it is remembered, and a restart replays it. */
  protected reachLevel(level: number): void {
    if (this.mode !== this.ladderMode || level === this.pickedLevel) return;
    this.pickedLevel = level;
    this.ladder?.reach(level);
  }

  protected onDestroy(): void {}
  protected onTap(_at: Point): void {}
  /** Finger down / up, before any gesture is decided. Use for hold-to-charge controls. */
  protected onPress(_at: Point): void {}
  protected onRelease(_at: Point): void {}
  protected onDragStart(_at: Point): void {}
  protected onDragMove(_at: Point, _from: Point): void {}
  protected onDragEnd(_at: Point, _from: Point): void {}
  protected onKey(_key: string, _pressed: boolean): void {}

  protected get view(): View {
    return {
      width: this.size.width,
      height: this.size.height,
      top: SHELL_HUD + this.insets.top,
      bottom: this.size.height - this.insets.bottom - FOOTER_PAD,
    };
  }

  async mount(ctx: GameContext): Promise<void> {
    this.ctx = ctx;
    const canvas = document.createElement('canvas');
    Object.assign(canvas.style, {
      width: '100%',
      height: '100%',
      display: 'block',
      touchAction: 'none',
    });
    const context = canvas.getContext('2d');
    if (!context) throw new Error('2D canvas is not supported on this device');
    ctx.root.append(canvas);
    this.canvas = canvas;
    this.g = context;
    this.resize(ctx.size());
    const { input } = ctx;
    this.offs.push(
      ctx.onResize((size) => this.resize(size)),
      input.on('tap', (e) => this.onTap(this.local(e))),
      input.on('press', (e) => this.onPress(this.local(e))),
      input.on('release', (e) => this.onRelease(this.local(e))),
      input.on('dragStart', (e) => this.handleDragStart(e)),
      input.on('dragMove', (e) => this.dragFrom && this.onDragMove(this.local(e), this.dragFrom)),
      input.on('dragEnd', (e) => this.handleDragEnd(e)),
      input.on('key', (e) => this.onKey(e.key, e.pressed)),
    );
    await this.onMount();
  }

  start(options: StartOptions): void {
    const resume = options.resume && this.restored;
    // A save format without its own mode or seed returns '' from `load`: the host's values apply.
    if (!resume || !this.mode) this.mode = options.mode;
    if (!resume || !this.seed) this.seed = options.seed;
    this.livesMode = options.livesMode ?? 'standard';
    this.pickedLevel = options.level ?? this.pickedLevel;
    this.restored = false;
    this.finished = false;
    this.elapsedMs = 0;
    this.begin(this.mode, this.seed, resume);
    this.startLoop();
  }

  restart(options: { seed: string; livesMode?: LivesMode }): void {
    this.start({
      mode: this.mode,
      seed: options.seed,
      resume: false,
      livesMode: options.livesMode ?? this.livesMode,
    });
  }

  pause(): void {
    this.loop?.pause();
  }

  resume(): void {
    this.loop?.resume();
  }

  serialize(): unknown {
    return this.finished ? null : this.save();
  }

  restore(saved: unknown): void {
    const loaded = this.load(saved);
    if (!loaded) return;
    this.mode = loaded.mode;
    this.seed = loaded.seed;
    this.restored = true;
  }

  destroy(): void {
    this.loop?.stop();
    this.loop = null;
    this.offs.forEach((off) => off());
    this.offs = [];
    this.onDestroy();
    this.canvas?.remove();
    this.canvas = null;
  }

  /** Hand the final result to the host exactly once and stop the loop. */
  protected finish(
    score: number,
    meta?: Record<string, unknown>,
    attempt?: { level?: number; cleared?: boolean },
  ): void {
    if (this.finished) return;
    this.finished = true;
    this.ctx.report.gameOver({
      score,
      durationMs: Math.round(this.elapsedMs),
      mode: this.mode,
      seed: this.seed,
      meta,
      ...attempt,
    });
  }

  private startLoop(): void {
    this.loop?.stop();
    this.loop = createGameLoop({
      update: (dtMs) => {
        if (this.finished) return this.afterFinish(dtMs);
        this.elapsedMs += dtMs;
        this.update(dtMs);
      },
      render: (alpha) => this.draw(this.g, this.view, alpha),
    });
    this.loop.start();
  }

  private resize(size: Size): void {
    if (!this.canvas) return;
    this.size = size;
    this.insets = this.ctx.safeArea();
    this.canvas.width = size.width * size.dpr;
    this.canvas.height = size.height * size.dpr;
    this.g.setTransform(size.dpr, 0, 0, size.dpr, 0, 0);
    this.onResize(size);
  }

  protected local(e: { x: number; y: number }): Point {
    const rect = this.canvas?.getBoundingClientRect();
    return { x: e.x - (rect?.left ?? 0), y: e.y - (rect?.top ?? 0) };
  }

  private handleDragStart(e: { x: number; y: number }): void {
    this.dragFrom = this.local(e);
    this.onDragStart(this.dragFrom);
  }

  private handleDragEnd(e: { x: number; y: number }): void {
    if (this.dragFrom) this.onDragEnd(this.local(e), this.dragFrom);
    this.dragFrom = null;
  }
}
