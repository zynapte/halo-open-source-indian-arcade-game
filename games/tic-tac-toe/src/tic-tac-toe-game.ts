import { CanvasGame, type Point, type View } from '@halo/game-utils';
import { TicTacToeAudio } from './audio';
import { CONFIG } from './config';
import { chooseAiMove } from './logic/ai';
import { createGame, isPlayerTurn, nextRound, playMove } from './logic/game';
import { restoreRun, serializeRun, type SavedRun } from './logic/persistence';
import type { GameState, Player } from './logic/types';
import { cellAt, computeLayout, isActionBtnClicked, type BoardLayout } from './view/layout';
import { ParticleSystem } from './view/particles';
import { TicTacToeRenderer } from './view/renderer';

export class TicTacToeGame extends CanvasGame {
  private state!: GameState;
  private sound!: TicTacToeAudio;
  private readonly renderer = new TicTacToeRenderer();
  private readonly particles = new ParticleSystem();
  private layout!: BoardLayout;
  private aiWaitMs = 0;
  private strikeProgress = 0;
  private animTime = 0;
  private autoAdvanceMs = 0;
  private loaded: GameState | null = null;

  protected override onMount(): void {
    this.sound = new TicTacToeAudio(this.ctx.audio, this.ctx.haptics);
  }

  protected override onDestroy(): void {
    this.sound.dispose();
  }

  protected begin(mode: string, seed: string, resume: boolean): void {
    if (resume && this.loaded) {
      this.state = this.loaded;
      this.loaded = null;
    } else {
      this.state = createGame(mode, seed);
    }

    this.strikeProgress = this.state.winLine ? 1 : 0;
    this.animTime = 0;
    this.particles.clear();
    this.ctx.report.score(this.state.score);

    if (this.shouldTriggerAi()) {
      this.aiWaitMs = CONFIG.timings.aiThinkMs;
    }
  }

  protected update(dtMs: number): void {
    this.animTime += dtMs;
    this.particles.update(dtMs);

    if (this.state.winLine && this.strikeProgress < 1) {
      this.strikeProgress = Math.min(1, this.strikeProgress + dtMs / CONFIG.timings.strikeAnimMs);
    }

    if (this.shouldTriggerAi() && this.aiWaitMs > 0) {
      this.aiWaitMs -= dtMs;
      if (this.aiWaitMs <= 0) {
        this.executeAiTurn();
      }
    }

    if (
      this.state.mode === 'streak' &&
      this.state.status === 'round-won' &&
      this.state.winner === 'X'
    ) {
      this.autoAdvanceMs += dtMs;
      if (this.autoAdvanceMs >= CONFIG.timings.roundAdvanceMs) {
        this.handleNextRound();
      }
    }
  }

  protected draw(g: CanvasRenderingContext2D, view: View): void {
    this.layout = computeLayout(view, this.state.size);
    this.renderer.draw(g, {
      view,
      layout: this.layout,
      state: this.state,
      particles: this.particles,
      strikeProgress: this.strikeProgress,
      animTime: this.animTime,
    });
  }

  protected override onTap(at: Point): void {
    if (!this.layout) return;

    if (isActionBtnClicked(this.layout, at)) {
      this.handleActionButton();
      return;
    }

    if (this.state.status !== 'playing' || !isPlayerTurn(this.state)) return;

    const cellIndex = cellAt(this.layout, at);
    if (cellIndex !== null) {
      this.executeMove(cellIndex);
    }
  }

  private handleActionButton(): void {
    if (this.state.status === 'round-won' || this.state.status === 'round-draw') {
      this.sound.tapButton();
      this.handleNextRound();
    } else if (this.state.status === 'game-over') {
      this.sound.tapButton();
      this.begin(this.state.mode, `${this.state.seed}-${Date.now()}`, false);
    } else if (this.state.mode === 'pass2') {
      this.sound.tapButton();
      this.begin(this.state.mode, this.state.seed, false);
    }
  }

  private executeMove(index: number): void {
    const currentTurn = this.state.turn;
    const { success, result } = playMove(this.state, index);
    if (!success) return;

    this.sound.playMove(currentTurn);
    this.ctx.report.score(this.state.score);

    if (result) {
      this.handleRoundEnd(result.winner);
    } else if (this.shouldTriggerAi()) {
      this.aiWaitMs = CONFIG.timings.aiThinkMs;
    }
  }

  private executeAiTurn(): void {
    if (this.state.status !== 'playing' || isPlayerTurn(this.state)) return;

    const rng = this.ctx.rng(
      `${this.state.seed}-${this.state.round}-${this.state.moveHistory.length}`,
    );
    const aiMove = chooseAiMove(this.state, rng);
    if (aiMove < 0) return;

    const aiTurn = this.state.turn;
    const { success, result } = playMove(this.state, aiMove);
    if (!success) return;

    this.sound.playMove(aiTurn);
    this.ctx.report.score(this.state.score);

    if (result) {
      this.handleRoundEnd(result.winner);
    }
  }

  private handleRoundEnd(winner: Player | 'draw'): void {
    this.strikeProgress = 0;
    this.autoAdvanceMs = 0;

    if (winner === 'X') {
      this.sound.win();
      this.burstWinCelebration();
    } else if (winner === 'O') {
      this.handleLossOrO();
    } else {
      this.sound.draw();
    }
  }

  private burstWinCelebration(): void {
    if (!this.state.winLine || !this.layout) return;
    const start = this.layout.cells[this.state.winLine.startIndex];
    const end = this.layout.cells[this.state.winLine.endIndex];
    if (start && end) {
      this.particles.burst(
        { x: (start.center.x + end.center.x) / 2, y: (start.center.y + end.center.y) / 2 },
        36,
      );
    }
  }

  private handleLossOrO(): void {
    if (this.state.mode === 'pass2') {
      this.sound.win();
      this.burstWinCelebration();
    } else {
      this.sound.loss();
    }

    if (this.state.status === 'game-over') {
      this.finish(this.state.score, {
        rounds: this.state.round,
        bestStreak: this.state.bestStreak,
        winsX: this.state.winsX,
      });
    }
  }

  private handleNextRound(): void {
    nextRound(this.state);
    this.strikeProgress = 0;
    this.autoAdvanceMs = 0;
    this.particles.clear();

    if (this.shouldTriggerAi()) {
      this.aiWaitMs = CONFIG.timings.aiThinkMs;
    }
  }

  private shouldTriggerAi(): boolean {
    return (
      this.state.status === 'playing' && this.state.mode !== 'pass2' && this.state.turn === 'O'
    );
  }

  protected save(): unknown {
    if (!this.state || this.state.status === 'game-over') return null;
    return { ...serializeRun(this.state), mode: this.mode };
  }

  protected load(saved: unknown): { mode: string; seed: string } | null {
    const run = restoreRun(saved);
    if (!run) return null;
    this.loaded = run;
    return { mode: (saved as SavedRun).mode, seed: run.seed };
  }
}
