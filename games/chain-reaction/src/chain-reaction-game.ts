import { LADDER_KEY, inside, CanvasGame, type Point } from '@halo/game-utils';
import type { Rng, Size } from '@halo/game-sdk';
import { SoundEffects } from './audio';
import { CONFIG } from './config';
import { nextLevel, startRun, tap, unusedTapBonus, useHint } from './logic/game';
import { restoreRun, serializeRun, type SavedRun } from './logic/persistence';
import type { Pos, RunState } from './logic/types';
import { cellAt } from './view/layout';
import { Renderer, type Banner } from './view/renderer';
import { Stage } from './view/stage';

type Phase = 'animating' | 'idle' | 'banner' | 'finished';

/** Orb Cascade: tap an orb, watch the cascade, clear the level goal in three taps. */
export class ChainReactionGame extends CanvasGame {
  private renderer!: Renderer;
  private readonly stage = new Stage();
  private sound!: SoundEffects;
  private rng!: Rng;
  private state!: RunState;
  private phase: Phase = 'animating';
  private banner: Banner | null = null;
  private hint: Pos | null = null;
  private bannerMs = 0;

  protected override async onMount(): Promise<void> {
    this.sound = new SoundEffects(this.ctx.audio, this.ctx.haptics);
    this.renderer = new Renderer(this.g);
    this.onResize(this.ctx.size());
    this.rng = this.ctx.rng('init');
    this.state = startRun(this.rng, 'init');
    this.stage.sync(this.state.board);
    await this.openLadder(LADDER_KEY, 'classic');
  }

  protected override onDestroy(): void {
    this.sound.dispose();
  }

  protected override onResize(size: Size): void {
    this.renderer?.resize(size.width, size.height, this.ctx.safeArea());
  }

  protected begin(_mode: string, seed: string, resume: boolean): void {
    this.rng = this.ctx.rng(seed);
    this.banner = null;
    this.hint = null;
    if (resume) {
      this.reachLevel(this.state.level);
      this.ctx.report.score(this.state.score);
      this.stage.sync(this.state.board);
      this.phase = 'idle';
      return;
    }
    this.state = startRun(this.rng, seed, this.firstLevel());
    this.reachLevel(this.state.level);
    this.ctx.report.score(0);
    this.enterLevel();
  }

  protected draw(): void {
    this.renderer.render(this.state, this.stage, this.banner, this.hint);
  }

  protected save(): unknown {
    if (this.phase === 'finished' || !this.state) return null;
    const live = this.phase === 'banner' ? nextLevel(this.state, this.rng) : this.state;
    return live.status === 'playing' ? serializeRun(live) : null;
  }

  protected load(saved: unknown): { mode: string; seed: string } | null {
    const run = restoreRun(saved as SavedRun);
    if (!run) return null;
    this.state = run;
    return { mode: '', seed: run.seed };
  }

  /** New board drops in; input unlocks when it lands. */
  private enterLevel(): void {
    this.phase = 'animating';
    this.stage.dropIn(this.state.board, () => {
      this.phase = 'idle';
    });
  }

  protected override afterFinish(dtMs: number): void {
    this.stage.update(dtMs);
  }

  protected update(dtMs: number): void {
    this.stage.update(dtMs);
    if (this.phase !== 'banner') return;
    this.bannerMs -= dtMs;
    if (this.bannerMs <= 0) this.advanceLevel();
  }

  protected override onTap({ x: px, y: py }: Point): void {
    if (this.phase !== 'idle') return;
    if (inside(this.renderer.layout.hint, { x: px, y: py })) return this.showHint();
    const pos = cellAt(this.renderer.layout, px, py);
    if (!pos) return;
    this.hint = null;
    const outcome = tap(this.state, pos);
    if (!outcome.chain) return;
    this.sound.spark();
    this.state = outcome.state;
    this.phase = 'animating';
    this.ctx.report.score(this.state.score);
    this.stage.playChain(outcome.chain, { onWave: (_wave, index) => this.sound.wave(index) }, () =>
      this.afterChain(outcome.bonus),
    );
  }

  /** Point at the best next tap; costs the level its third star. */
  private showHint(): void {
    const result = useHint(this.state);
    if (!result) return;
    this.state = result.state;
    this.hint = result.pos;
    this.sound.spark();
  }

  private afterChain(bonus: number): void {
    if (this.state.status === 'levelClear') {
      const extra = bonus + unusedTapBonus(this.state);
      this.sound.levelClear();
      this.banner = {
        stars: this.state.stars,
        title: 'LEVEL CLEAR',
        subtitle: extra > 0 ? `Bonus +${extra}` : `Level ${this.state.level + 1} next`,
      };
      this.bannerMs = CONFIG.timing.bannerMs;
      this.phase = 'banner';
    } else if (this.state.status === 'over') {
      this.endRun();
    } else {
      this.phase = 'idle';
    }
  }

  private advanceLevel(): void {
    this.state = nextLevel(this.state, this.rng);
    this.reachLevel(this.state.level);
    this.banner = null;
    this.hint = null;
    this.ctx.report.score(this.state.score);
    this.enterLevel();
  }

  private endRun(): void {
    if (this.finished) return;
    this.phase = 'finished';
    this.sound.gameOver();
    this.finish(this.state.score, { level: this.state.level, bestChain: this.state.bestChain });
  }
}
