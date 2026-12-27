import { CanvasGame, SoundKit, type Point, type View, motionReduced } from '@halo/game-utils';
import { CONFIG } from './config';
import {
  createGame,
  erase,
  evaluate,
  isOver,
  keyMarks,
  nextRound,
  submit,
  typeLetter,
  type GameState,
  type Mark,
  type Problem,
} from './logic/game';
import { restoreRun, serializeRun, type SavedRun } from './logic/persistence';
import { drawHeader, drawKeys, drawMessage, drawTile, keyAt } from './view/draw';
import { computeLayout, type Layout } from './view/layout';

const STAGGER_MS = 180;
const WIN_WORDS = ['Cracked it', 'Master key', 'Sharp', 'Smooth', 'Unlocked', 'Just in time'];
const PROBLEMS: Record<Problem, string> = {
  short: 'Not enough letters',
  unknown: 'Not a known word',
  repeat: 'Already guessed',
};

/** Letter Lock: six tries to crack the hidden five-letter word. */
export class LetterLockGame extends CanvasGame {
  private state!: GameState;
  private sound!: SoundKit;
  private layout!: Layout;
  private revealMs = -1;
  private shakeMs = 0;
  private message = '';
  private messageMs = 0;
  private waitMs = 0;

  protected override onMount(): void {
    this.sound = new SoundKit(this.ctx.audio, this.ctx.haptics);
  }

  protected override onDestroy(): void {
    this.sound.dispose();
  }

  protected begin(mode: string, seed: string, resume: boolean): void {
    if (!resume) this.state = createGame(mode, seed, this.ctx.rng(seed));
    this.revealMs = -1;
    this.shakeMs = 0;
    this.message = '';
    this.waitMs = 0;
    this.ctx.report.score(this.state.score);
  }

  protected override onTap(at: Point): void {
    const id = this.layout ? keyAt(this.layout.keys, at) : null;
    if (id) this.press(id);
  }

  protected override onKey(key: string, pressed: boolean): void {
    if (!pressed) return;
    if (key === 'Enter') this.press('ENTER');
    else if (key === 'Backspace') this.press('DEL');
    else if (/^[a-zA-Z]$/.test(key)) this.press(key.toUpperCase());
  }

  private press(id: string): void {
    if (this.revealMs >= 0 || this.finished || this.state.status !== 'playing') return;
    if (id === 'ENTER') return this.enter();
    const next = id === 'DEL' ? erase(this.state) : typeLetter(this.state, id);
    if (next === this.state) return;
    this.state = next;
    this.sound.tone({ hz: id === 'DEL' ? 240 : 420, ms: 40, type: 'triangle', volume: 0.1 });
    this.sound.haptic('selection');
  }

  private enter(): void {
    const out = submit(this.state);
    if (out.problem) return this.reject(out.problem);
    this.state = out.state;
    this.revealMs = 0;
    this.sound.haptic('tap');
  }

  private reject(problem: Problem): void {
    this.shakeMs = motionReduced() ? 0 : CONFIG.shakeMs;
    this.say(PROBLEMS[problem]);
    this.sound.tone({ hz: 180, ms: 120, type: 'sawtooth', volume: 0.15 });
    this.sound.haptic('error');
  }

  private say(text: string): void {
    this.message = text;
    this.messageMs = CONFIG.messageMs;
  }

  protected update(dtMs: number): void {
    this.shakeMs = Math.max(0, this.shakeMs - dtMs);
    this.messageMs = Math.max(0, this.messageMs - dtMs);
    if (this.revealMs >= 0) return this.reveal(dtMs);
    if (this.state.status !== 'playing') this.afterRound(dtMs);
  }

  private reveal(dtMs: number): void {
    this.revealMs += dtMs;
    if (this.revealMs < STAGGER_MS * (CONFIG.length - 1) + CONFIG.revealTileMs) return;
    this.revealMs = -1;
    this.ctx.report.score(this.state.score);
    const s = this.state;
    if (s.status === 'won') this.celebrate(WIN_WORDS[s.guesses.length - 1] ?? 'Nice');
    else if (s.status === 'lost') this.lose();
  }

  private celebrate(text: string): void {
    this.say(text);
    this.sound.melody([523.25, 659.25, 783.99], 100, { type: 'sine' });
    this.sound.haptic('success');
  }

  private lose(): void {
    this.say(this.state.answer);
    this.messageMs = CONFIG.nextRoundMs * 2;
    this.sound.haptic('error');
  }

  private afterRound(dtMs: number): void {
    this.waitMs += dtMs;
    if (isOver(this.state)) {
      if (this.waitMs < CONFIG.overMs || this.finished) return;
      this.finish(this.state.score, {
        solved: this.state.solved,
        answer: this.state.answer,
        won: this.state.status === 'won',
      });
      return;
    }
    if (this.waitMs < CONFIG.nextRoundMs) return;
    this.waitMs = 0;
    this.state = nextRound(this.state, this.ctx.rng(this.seed));
  }

  /** The row being revealed shows its colours tile by tile; keyboard colours wait for the reveal to finish. */
  private tileLook(row: number, col: number): { letter: string; mark: Mark | null; flip: number } {
    const s = this.state;
    const word = s.guesses[row];
    if (!word)
      return {
        letter: row === s.guesses.length ? (s.current[col] ?? '') : '',
        mark: null,
        flip: 0,
      };
    const mark = evaluate(word, s.answer)[col] ?? null;
    const revealing = this.revealMs >= 0 && row === s.guesses.length - 1;
    const flip = revealing
      ? Math.min(1, Math.max(0, (this.revealMs - col * STAGGER_MS) / CONFIG.revealTileMs))
      : 1;
    return { letter: word[col] as string, mark, flip: flip === 1 ? 1 : flip };
  }

  protected draw(g: CanvasRenderingContext2D, view: View): void {
    this.layout = computeLayout(view);
    g.fillStyle = CONFIG.colors.bg;
    g.fillRect(0, 0, view.width, view.height);
    drawHeader(g, view, this.state);
    const typing = this.state.guesses.length;
    const shake = this.shakeMs > 0 ? Math.sin(this.shakeMs / 25) * 6 : 0;
    this.layout.tiles.forEach((row, r) =>
      row.forEach((rect, c) =>
        drawTile(g, rect, { ...this.tileLook(r, c), shake: r === typing ? shake : 0 }),
      ),
    );
    const shownGuesses = this.revealMs >= 0 ? this.state.guesses.slice(0, -1) : this.state.guesses;
    drawKeys(g, this.layout.keys, keyMarks({ ...this.state, guesses: shownGuesses }));
    if (this.messageMs > 0) drawMessage(g, view, this.message);
  }

  protected save(): unknown {
    return this.state && this.state.status === 'playing' ? serializeRun(this.state) : null;
  }

  protected load(saved: unknown): { mode: string; seed: string } | null {
    const run = restoreRun(saved as SavedRun);
    if (!run) return null;
    this.state = run;
    return { mode: run.mode, seed: run.seed };
  }
}
