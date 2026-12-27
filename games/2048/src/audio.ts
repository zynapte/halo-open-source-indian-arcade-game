import type { AudioService, HapticsService } from '@halo/game-sdk';

const MERGE_NOTES: Record<number, number> = {
  4: 440,
  8: 494,
  16: 554,
  32: 622,
  64: 698,
  128: 784,
  256: 880,
  512: 988,
  1024: 1108,
  2048: 1318,
};
const DEFAULT_NOTE_HZ = 1568;
const WIN_CHORD_HZ = [523.25, 659.25, 783.99, 1046.5];
const OVER_CHORD_HZ = [392, 329.63, 261.63];
const NOTE_GAP_MS = 100;

/** Stronger merges feel stronger: light, then a click, then a confirmation, then a thump. */
function mergeHaptic(value: number): 'selection' | 'success' | 'heavy' {
  if (value >= 512) return 'heavy';
  return value >= 64 ? 'success' : 'selection';
}

/** Sound and haptic cues for 2048. All calls are best-effort and never throw. */
export class SoundEffects {
  private readonly timers: number[] = [];

  constructor(
    private readonly audio: AudioService,
    private readonly haptics: HapticsService,
  ) {}

  slide(): void {
    this.audio.playTone(260, 35, { type: 'sine', volume: 0.15 });
    this.haptics.play('tap');
  }

  /** A swipe that moves nothing: short warning buzz so the player feels it was rejected. */
  blocked(): void {
    this.haptics.play('warning');
  }

  /** A bigger tile than ever before this run. */
  newRecord(): void {
    this.haptics.play('success');
  }

  merge(value: number): void {
    this.audio.playTone(MERGE_NOTES[value] ?? DEFAULT_NOTE_HZ, 70, {
      type: 'triangle',
      volume: 0.25,
    });
    this.haptics.play(mergeHaptic(value));
  }

  /** Slide tick, or the note of the biggest tile merged this move. */
  move(mergedValues: readonly number[]): void {
    if (mergedValues.length === 0) this.slide();
    else this.merge(Math.max(...mergedValues));
  }

  win(): void {
    this.arpeggio(WIN_CHORD_HZ, 'sine', 0.3);
    this.haptics.play('heavy');
  }

  gameOver(): void {
    this.arpeggio(OVER_CHORD_HZ, 'sawtooth', 0.2);
    this.haptics.play('error');
  }

  undo(): void {
    this.audio.playTone(220, 60, { type: 'sine', volume: 0.2 });
    this.haptics.play('tap');
  }

  dispose(): void {
    this.timers.forEach((id) => window.clearTimeout(id));
    this.timers.length = 0;
  }

  private arpeggio(notes: readonly number[], type: OscillatorType, volume: number): void {
    notes.forEach((hz, index) => {
      this.timers.push(
        window.setTimeout(
          () => this.audio.playTone(hz, 140, { type, volume }),
          index * NOTE_GAP_MS,
        ),
      );
    });
  }
}
