import type { Game, GameContext, LivesMode, StartOptions } from '@halo/game-sdk';
import {
  CampaignProgress,
  createGameLoop,
  LADDER_KEY,
  livesFor,
  type GameLoop,
  type SavedRun,
} from '@halo/game-utils';
import { CONFIG } from './config';
import { QuickMinAudio } from './audio';
import { QuickMinState } from './logic/game-state';
import { packQuickMin, resumeQuickMin, unpackQuickMin, type QuickMinFields } from './snapshot';
import { QuickMinBoardView } from './view/board-view';
import { QuickMinHud } from './view/hud';
import { buildShell } from './view/shell';

export class QuickMinGame implements Game {
  private ctx!: GameContext;
  private sound!: QuickMinAudio;
  private hud!: QuickMinHud;
  private board!: QuickMinBoardView;
  private bannerEl!: HTMLElement;
  private loop: GameLoop | null = null;
  private state!: QuickMinState;
  private saved: SavedRun<QuickMinFields> | null = null;
  private mode = 'rush';
  private livesMode: LivesMode = 'standard';
  private seed = '';
  private elapsedMs = 0;
  private reported = false;
  private previousMultiplier = 1;
  private ladder?: CampaignProgress;
  /** Survival round a new run starts on: picked in the shell, then kept current. */
  private level: number | undefined;

  async mount(ctx: GameContext): Promise<void> {
    this.ctx = ctx;
    this.sound = new QuickMinAudio(ctx.audio, ctx.haptics);
    const shell = buildShell(ctx.root);
    this.bannerEl = shell.bannerEl;
    this.hud = new QuickMinHud();
    shell.hudContainer.appendChild(this.hud.element);

    this.board = new QuickMinBoardView({
      onPick: (cardId) => this.handlePick(cardId),
    });
    shell.boardContainer.appendChild(this.board.element);
    this.ladder = await CampaignProgress.endless(ctx.storage, LADDER_KEY);
  }

  start(opts: StartOptions): void {
    this.mode = opts.mode;
    this.seed = opts.seed;
    this.livesMode = opts.livesMode ?? 'standard';
    this.reported = false;
    this.level = opts.level ?? this.level;
    const saved = opts.resume ? this.saved : null;
    this.saved = null;
    this.elapsedMs = saved?.elapsedMs ?? 0;
    this.state = saved ? resumeQuickMin(saved, this.ctx.rng(this.seed)) : this.newState();
    this.previousMultiplier = this.state.multiplier;

    this.ctx.report.score(this.state.score);
    this.trackLevel();
    this.hud.update(this.state);
    this.board.render(this.state);
    this.startLoop();
  }

  private newState(): QuickMinState {
    const lives = livesFor(this.livesMode, CONFIG.survivalLives);
    const state = new QuickMinState(this.mode, this.ctx.rng(this.seed), lives);
    if (this.mode === 'survival') state.startAt(this.level ?? this.ladder?.startLevel ?? 1);
    return state;
  }

  /** A round is crossed only by a correct pick: timeouts and misses deal a new round too. */
  private trackLevel(): void {
    if (this.mode !== 'survival' || !this.state.lastPickResult?.correct) return;
    const next = this.state.round + 1;
    if (next <= (this.level ?? 1)) return;
    this.level = next;
    this.ladder?.reach(next);
  }

  serialize(): unknown {
    if (this.reported || !this.state || this.state.status === 'over') return null;
    const { mode, seed, elapsedMs } = this;
    return packQuickMin({ mode, seed, elapsedMs }, this.state);
  }

  restore(saved: unknown): void {
    this.saved = unpackQuickMin(saved, (seed) => this.ctx.rng(seed));
  }

  private handlePick(cardId: string): void {
    const result = this.state.pick(cardId);
    if (!result) return;

    if (result.correct) {
      this.sound.correct(result.streak);
      if (this.state.multiplier > this.previousMultiplier) {
        this.sound.streakUp(this.state.multiplier);
      }
      this.previousMultiplier = this.state.multiplier;
      this.showBanner(
        `+${result.points} pts! ${result.streak >= 2 ? `${result.streak} STREAK` : ''}`,
      );
    } else {
      this.previousMultiplier = 1;
      this.sound.wrong();
      this.showBanner('Oops! Check the lowest value', '#EF4444');
    }

    this.ctx.report.score(this.state.score);
    this.trackLevel();
    this.hud.update(this.state);
    this.board.render(this.state);

    if (this.state.status === 'over') {
      this.handleGameOver();
    }
  }

  private showBanner(text: string, color = '#10B981'): void {
    const el = this.bannerEl;
    el.textContent = text;
    el.style.color = color;
    el.classList.remove('show');
    void el.offsetWidth;
    el.classList.add('show');
  }

  private startLoop(): void {
    this.loop?.stop();
    this.loop = createGameLoop({
      update: (dtMs: number) => {
        this.elapsedMs += dtMs;
        const overNow = this.state.tick(dtMs);

        this.hud.update(this.state);
        this.board.render(this.state);

        if (overNow) {
          this.handleGameOver();
        }
      },
    });
    this.loop.start();
  }

  private handleGameOver(): void {
    if (this.reported) return;
    this.reported = true;
    this.loop?.stop();
    this.sound.gameOver();

    this.ctx.report.gameOver({
      score: this.state.score,
      durationMs: Math.round(this.elapsedMs),
      mode: this.mode,
      seed: this.seed,
      cleared: this.mode === 'daily' && this.state.lives > 0,
    });
  }

  pause(): void {
    this.loop?.stop();
  }

  resume(): void {
    if (!this.reported && this.state.status !== 'over') {
      this.loop?.start();
    }
  }

  restart(opts: { seed: string; livesMode?: LivesMode }): void {
    this.start({
      mode: this.mode,
      seed: opts.seed,
      resume: false,
      livesMode: opts.livesMode ?? this.livesMode,
    });
  }

  destroy(): void {
    this.loop?.stop();
    this.loop = null;
    this.sound?.dispose();
    this.board?.destroy();
    this.ctx.root.innerHTML = '';
  }
}
