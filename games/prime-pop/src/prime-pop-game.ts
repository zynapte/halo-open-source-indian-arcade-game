import { inside, CanvasGame, type Point } from '@halo/game-utils';
import type { Rng, Size } from '@halo/game-sdk';
import { SoundEffects } from './audio';
import { playReward } from './rewards-fx';
import { CONFIG } from './config';
import { inDanger } from './logic/board';
import { clearSelection, createGame, popSelection, tick, toggleTile, useHint } from './logic/game';
import { levelOf } from './logic/progress';
import { restoreRun, serializeRun, type SavedRun } from './logic/persistence';
import type { GameState } from './logic/types';
import { cellAt } from './view/layout';
import { ParticleSystem } from './view/particles';
import { Renderer } from './view/renderer';
import { Stage } from './view/stage';

/** Prime Pop: select tiles, pop prime sums, keep the rising rows from reaching the top. */
export class PrimePopGame extends CanvasGame {
  private renderer!: Renderer;
  private readonly stage = new Stage();
  private particles = new ParticleSystem();
  private sound!: SoundEffects;
  private rng!: Rng;
  private state!: GameState;

  protected override onMount(): void {
    this.sound = new SoundEffects(this.ctx.audio, this.ctx.haptics);
    this.renderer = new Renderer(this.g);
    this.onResize(this.ctx.size());
    this.rng = this.ctx.rng('init');
    this.state = createGame('classic', 'init', this.rng);
    this.stage.sync(this.state.tiles);
  }

  protected override onDestroy(): void {
    this.sound.dispose();
  }

  protected override onResize(size: Size): void {
    this.renderer?.resize(size.width, size.height, this.ctx.safeArea());
  }

  protected begin(mode: string, seed: string, resume: boolean): void {
    this.rng = this.ctx.rng(seed);
    if (!resume) {
      this.state = createGame(mode, seed, this.rng);
      this.particles = new ParticleSystem();
    }
    this.ctx.report.score(this.state.score);
    this.stage.sync(this.state.tiles);
  }

  protected draw(): void {
    this.renderer.render(this.state, this.stage, this.particles);
  }

  protected save(): unknown {
    return this.state && this.state.status === 'playing' ? serializeRun(this.state) : null;
  }

  /** The saved blob carries its own seed, so rows keep dealing exactly as they would have. */
  protected load(saved: unknown): { mode: string; seed: string } | null {
    const run = restoreRun(saved as SavedRun);
    if (!run) return null;
    this.state = run;
    return { mode: run.mode, seed: run.seed };
  }

  protected update(dtMs: number): void {
    this.stage.update(dtMs);
    this.particles.update(dtMs / 1000);
    if (this.state.status !== 'playing') return;
    const out = tick(this.state, dtMs, this.rng);
    this.state = out.state;
    if (out.rowPushed) {
      this.stage.apply(this.state.tiles);
      this.sound.rowUp(inDanger(this.state.tiles));
    }
    if (this.state.status === 'over') this.endRun();
  }

  protected override onKey(key: string, pressed: boolean): void {
    if (!pressed) return;
    if (key === ' ' || key === 'Enter') this.pop();
    else if (key === 'Escape' || key === 'Backspace') this.clear();
  }

  protected override onTap({ x: px, y: py }: Point): void {
    if (this.state.status !== 'playing') return;
    const { layout } = this.renderer;
    if (inside(layout.pop, { x: px, y: py })) return this.pop();
    if (inside(layout.clear, { x: px, y: py })) return this.clear();
    if (inside(layout.hint, { x: px, y: py })) return this.hint();
    const cell = cellAt(layout, px, py);
    const tile = cell && this.state.tiles.find((t) => t.row === cell.row && t.col === cell.col);
    if (tile) this.toggle(tile.id);
  }

  private toggle(id: number): void {
    const next = toggleTile(this.state, id);
    if (next === this.state) return;
    this.state = next;
    if (next.selected.includes(id)) this.sound.select(next.selected.length);
    else this.sound.deselect();
  }

  private clear(): void {
    if (this.state.selected.length === 0) return;
    this.state = clearSelection(this.state);
    this.sound.deselect();
  }

  private hint(): void {
    const next = useHint(this.state);
    if (next === this.state) return;
    this.state = next;
    this.sound.hint();
  }

  private pop(): void {
    const out = popSelection(this.state);
    if (out.kind === 'empty') return;
    this.state = out.state;
    if (out.kind === 'invalid') {
      this.stage.wobble();
      this.sound.invalid();
      return;
    }
    this.stage.apply(this.state.tiles, out.removed);
    this.sound.prime(this.state.combo);
    this.ctx.report.score(this.state.score);
    this.celebrate(out.removed, out.points, out.sum);
    const fx = { layout: this.renderer.layout, particles: this.particles, sound: this.sound };
    out.events.forEach((event) => playReward(event, fx));
  }

  private celebrate(removed: { col: number; row: number }[], points: number, sum: number): void {
    const { layout } = this.renderer;
    const step = layout.tile + layout.gap;
    for (const tile of removed) {
      const x = layout.board.x + tile.col * step + layout.tile / 2;
      const y = layout.board.y + tile.row * step + layout.tile / 2;
      this.particles.burst(x, y, CONFIG.colors.accent, 14);
    }
    const mid = layout.pop;
    this.particles.addText(mid.x + mid.w / 2, mid.y - 16, `${sum}  +${points}`);
  }

  private endRun(): void {
    if (this.finished) return;
    this.sound.gameOver();
    this.elapsedMs = this.state.elapsedMs;
    this.finish(this.state.score, {
      primes: this.state.primesPopped,
      highestPrime: this.state.highestPrime,
      level: levelOf(this.state.primesPopped),
      discovered: this.state.discovered.length,
      bestCombo: this.state.bestCombo,
      reason: this.state.overReason,
    });
  }
}
