import { CONFIG } from './config';
import type { Hint } from './logic/hint';
import type { StepResult } from './logic/state';
import type { SoundEffects } from './audio';
import { FLASH_MS, type Flash } from './view/board-draw';
import type { ParticleSystem } from './view/particles';
import type { GameRenderer } from './view/renderer';

const WORD_COLOR = '#FF4D6D';
const COMBO_COLOR = '#00E5A8';
const TEXT_LIFT = 20;
const FALLBACK_COL = 3;
const FALLBACK_ROW = 5;

/** What the player sees and hears around the board: the hint, cleared-word flashes, sparks and score text. */
export class Effects {
  hint: (Hint & { ttl: number }) | null = null;
  flashes: Flash[] = [];

  constructor(
    private readonly particles: ParticleSystem,
    private readonly renderer: () => GameRenderer,
    private readonly sound: () => SoundEffects,
  ) {}

  reset(): void {
    this.hint = null;
    this.flashes = [];
    this.particles.clear();
  }

  showHint(found: Hint): void {
    this.hint = { ...found, ttl: CONFIG.hintShowMs };
  }

  fade(dtMs: number): void {
    this.flashes = this.flashes.map((f) => ({ ...f, ttl: f.ttl - dtMs })).filter((f) => f.ttl > 0);
    if (this.hint) {
      const ttl = this.hint.ttl - dtMs;
      this.hint = ttl > 0 ? { ...this.hint, ttl } : null;
    }
  }

  word(match: StepResult['wordsCleared'][number]): void {
    const first = match.cells[0];
    const at = this.renderer().cellOrigin(first?.col ?? FALLBACK_COL, first?.row ?? FALLBACK_ROW);
    this.flashes.push({
      cells: match.cells.map((c, i) => ({ col: c.col, row: c.row, letter: match.word[i] ?? '' })),
      ttl: FLASH_MS,
    });
    this.particles.burst(at.x, at.y, WORD_COLOR, 20);
    this.particles.addText(at.x, at.y - TEXT_LIFT, `+${match.score} ${match.word}`);
    this.sound().wordClear(match.word.length);
  }

  combo(count: number): void {
    const { x, y } = this.renderer().boardCenter;
    this.sound().combo(count);
    this.particles.addText(x, y, `COMBO x${count}`, COMBO_COLOR);
  }
}
