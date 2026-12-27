import {
  LADDER_KEY,
  CanvasGame,
  drawButton,
  inside,
  SoundKit,
  type Point,
  type View,
} from '@halo/game-utils';
import { CONFIG } from './config';
import {
  advance,
  atLevel,
  createGame,
  guess,
  hint,
  isDaily,
  isSolved,
  type GameState,
} from './logic/game';
import { restoreRun, serializeRun, type SavedRun } from './logic/persistence';
import {
  computeLayout,
  drawBanner,
  bodyParts,
  drawGallows,
  drawHeader,
  drawKeys,
  drawWord,
  keyAt,
  type Layout,
} from './view';

/** Hangman: tap letters to find the hidden word before six wrong guesses build the gallows. */
export class HangmanGame extends CanvasGame {
  private state!: GameState;
  private sound!: SoundKit;
  private layout!: Layout;
  private advanceMs = 0;

  protected override async onMount(): Promise<void> {
    this.sound = new SoundKit(this.ctx.audio, this.ctx.haptics);
    await this.openLadder(LADDER_KEY, 'endless');
  }

  protected override onDestroy(): void {
    this.sound.dispose();
  }

  protected begin(mode: string, seed: string, resume: boolean): void {
    this.advanceMs = 0;
    if (!resume) {
      const fresh = createGame(mode, seed, this.ctx.rng(seed), this.livesMode);
      this.state = atLevel(fresh, this.firstLevel(), this.ctx.rng(seed));
    }
    this.ctx.report.score(this.state.score);
  }

  protected update(dtMs: number): void {
    this.reachLevel(this.state.round + 1);
    const { status } = this.state;
    if (status !== 'won' && status !== 'lost') return;
    this.advanceMs += dtMs;
    if (this.advanceMs < CONFIG.advanceMs) return;
    this.advanceMs = 0;
    this.state = advance(this.state, this.ctx.rng(this.seed));
    if (this.state.status === 'over')
      this.finish(
        this.state.score,
        { solved: this.state.solved },
        { cleared: isDaily(this.state.mode) && this.state.solved >= CONFIG.dailyRounds },
      );
  }

  protected override onTap(at: Point): void {
    if (this.state.status !== 'playing' || !this.layout) return;
    const letter = keyAt(this.layout, at);
    if (letter) return this.tryGuess(letter);
    if (inside(this.layout.hint, at)) this.useHint();
  }

  protected override onKey(key: string, pressed: boolean): void {
    if (pressed && /^[a-zA-Z]$/.test(key)) this.tryGuess(key);
  }

  private tryGuess(letter: string): void {
    const before = this.state;
    this.state = guess(before, letter);
    if (this.state === before) return;
    this.feedback(before);
  }

  private useHint(): void {
    const before = this.state;
    this.state = hint(before, this.ctx.rng(`${this.seed}:hint:${before.round}:${before.hints}`));
    if (this.state !== before) this.feedback(before);
  }

  private feedback(before: GameState): void {
    const now = this.state;
    this.ctx.report.score(now.score);
    if (now.status === 'won') {
      this.sound.melody([523.25, 659.25, 783.99], 90, { type: 'sine' });
      this.sound.haptic('success');
    } else if (now.status === 'lost') {
      this.sound.melody([220, 196, 164.81], 110, { type: 'sawtooth' });
      this.sound.haptic('error');
    } else if (now.wrong > before.wrong) {
      this.sound.tone({ hz: 180, ms: 140, type: 'sawtooth', volume: 0.2 });
      this.sound.haptic('warning');
    } else {
      this.sound.tone({ hz: 520, ms: 70, type: 'sine' });
      this.sound.haptic('selection');
    }
  }

  protected draw(g: CanvasRenderingContext2D, view: View): void {
    this.layout = computeLayout(view);
    g.fillStyle = CONFIG.colors.bg;
    g.fillRect(0, 0, view.width, view.height);
    drawHeader(g, view, this.state);
    drawGallows(g, this.layout.gallows, bodyParts(this.state));
    drawWord(g, this.layout.word, this.state);
    drawKeys(g, this.layout, this.state);
    const canHint =
      this.state.hints > 0 && this.state.status === 'playing' && !isSolved(this.state);
    drawButton(g, this.layout.hint, `Hint (${this.state.hints})  -${CONFIG.hintCost}`, {
      fill: canHint ? 'rgba(255,200,87,0.16)' : 'rgba(255,255,255,0.05)',
      text: canHint ? CONFIG.colors.accent : CONFIG.colors.muted,
    });
    drawBanner(g, view, this.state);
  }

  protected save(): unknown {
    return this.state?.status === 'playing' ? serializeRun(this.state) : null;
  }

  protected load(saved: unknown): { mode: string; seed: string } | null {
    const run = restoreRun(saved as SavedRun);
    if (!run) return null;
    this.state = run;
    return { mode: run.mode, seed: run.seed };
  }
}
