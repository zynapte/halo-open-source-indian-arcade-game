import type { AudioService, HapticsService } from '@halo/game-sdk';
import { SoundKit, type Tone } from '@halo/game-utils';

/** C major pentatonic over three octaves: every note sounds good next to every other. */
const SCALE = [
  261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51,
  1567.98, 1760,
] as const;
const BASE = 5;
const MAX_STEP = 8;

const note = (i: number): number => SCALE[Math.max(0, Math.min(SCALE.length - 1, i))] ?? 440;

/**
 * All sound and haptics for Sweet Swap. Matches climb the scale with every cascade step, chords
 * stack up on long chains, and each special sweet has its own voice, so a good combo plays a tune.
 */
export class Sfx {
  private readonly kit: SoundKit;

  constructor(audio: AudioService, haptics: HapticsService) {
    this.kit = new SoundKit(audio, haptics);
  }

  /** A bell-like note: the pitch, a soft octave above and a tiny sparkle on top. */
  private bell(hz: number, delay = 0, volume = 0.22): void {
    const sine: Tone = { hz, ms: 140, type: 'sine', volume };
    this.kit.tone(sine, delay);
    this.kit.tone({ hz: hz * 2, ms: 90, type: 'triangle', volume: volume * 0.35 }, delay);
    this.kit.tone({ hz: hz * 4, ms: 50, type: 'sine', volume: volume * 0.12 }, delay);
  }

  select(): void {
    this.kit.tone({
      hz: note(BASE + 2 + Math.floor(Math.random() * 3)),
      ms: 45,
      type: 'sine',
      volume: 0.16,
    });
    this.kit.haptic('selection');
  }

  swap(): void {
    this.kit.tone({ hz: 300, ms: 50, type: 'triangle', volume: 0.16 });
    this.kit.tone({ hz: 420, ms: 50, type: 'triangle', volume: 0.14 }, 45);
  }

  invalid(): void {
    this.kit.tone({ hz: 210, ms: 90, type: 'sawtooth', volume: 0.16 });
    this.kit.tone({ hz: 150, ms: 130, type: 'sawtooth', volume: 0.16 }, 80);
    this.kit.haptic('warning');
  }

  /** The core "pop": climbs one scale step per cascade, thickens with big clears and long chains. */
  match(cascade: number, size: number): void {
    const root = note(BASE + Math.min(MAX_STEP, (cascade - 1) * 2 - (cascade > 4 ? 1 : 0)));
    this.bell(root);
    if (size >= 4) this.bell(root * 1.25, 35, 0.16);
    if (cascade >= 3) {
      this.bell(root * 1.5, 25, 0.14);
      this.bell(root * 2, 55, 0.12);
    }
    this.kit.haptic(size >= 5 || cascade >= 4 ? 'heavy' : 'selection');
  }

  /** A new special sweet appears: a quick rising run. */
  created(): void {
    [0, 2, 4, 5, 7].forEach((step, i) => this.bell(note(BASE + 2 + step), i * 45, 0.15));
    this.kit.haptic('success');
  }

  /** Striped and wrapped sweets and the colour bomb each have their own sound. */
  fire(special: 'h' | 'v' | 'wrap' | 'bomb'): void {
    if (special === 'wrap') return this.boom(1);
    if (special === 'bomb') return this.zap();
    const up = special === 'h';
    for (let i = 0; i < 9; i += 1) {
      const hz = up ? 500 + i * 190 : 1900 - i * 190;
      this.kit.tone({ hz, ms: 38, type: 'triangle', volume: 0.12 }, i * 22);
    }
    this.kit.haptic('heavy');
  }

  private boom(power: number): void {
    this.kit.tone({ hz: 95, ms: 220, type: 'sine', volume: 0.34 * power });
    this.kit.tone({ hz: 60, ms: 320, type: 'sine', volume: 0.3 * power }, 20);
    for (let i = 0; i < 5; i += 1)
      this.kit.tone({ hz: 300 + i * 90, ms: 40, type: 'sawtooth', volume: 0.07 }, i * 25);
    this.kit.haptic('heavy');
  }

  private zap(): void {
    for (let i = 0; i < 14; i += 1) {
      this.kit.tone({ hz: 1900 - i * 110, ms: 34, type: 'square', volume: 0.08 }, i * 24);
    }
    this.boom(0.8);
  }

  /** Reward fanfare for long chains. */
  praise(cascade: number): void {
    if (cascade < 3) return;
    const run = [0, 2, 4, 7, 9, 11].slice(0, Math.min(6, cascade + 1));
    run.forEach((step, i) => this.bell(note(BASE + 3 + step), 120 + i * 70, 0.15));
  }

  /** A goal just got ticked off. */
  goal(): void {
    this.bell(1318.51, 0, 0.18);
    this.bell(1760, 90, 0.18);
    this.kit.haptic('success');
  }

  levelComplete(): void {
    [0, 2, 4, 7, 4, 7, 9, 12].forEach((step, i) => this.bell(note(BASE + step), i * 95, 0.22));
    [580, 720, 880, 1100, 1320].forEach((hz, i) => {
      this.kit.tone({ hz, ms: 140, type: 'sine', volume: 0.12 }, 400 + i * 60);
    });
    this.kit.haptic('success');
    window.setTimeout(() => this.kit.haptic('heavy'), 500);
  }

  levelFailed(): void {
    [4, 3, 2, 0].forEach((step, i) =>
      this.kit.tone({ hz: note(BASE + step), ms: 180, type: 'triangle', volume: 0.2 }, i * 140),
    );
    this.kit.haptic('error');
  }

  /** Each spare move ticks off while converting into bonus points. */
  bonusTick(i: number): void {
    this.kit.tone({ hz: note(BASE + 4 + (i % 6)), ms: 60, type: 'sine', volume: 0.16 });
  }

  lowMoves(): void {
    this.kit.tone({ hz: 880, ms: 40, type: 'square', volume: 0.1 });
    this.kit.haptic('warning');
  }

  shuffle(): void {
    for (let i = 0; i < 10; i += 1)
      this.kit.tone({ hz: 400 + i * 90, ms: 40, type: 'triangle', volume: 0.1 }, i * 28);
  }

  dispose(): void {
    this.kit.dispose();
  }
}
