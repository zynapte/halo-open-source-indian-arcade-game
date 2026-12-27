import type { AudioService, HapticsService } from '@halo/game-sdk';

const WORD_BASE_HZ = 440;
const WORD_STEP = 1.12;
const COMBO_HZ = [523.25, 659.25, 783.99, 1046.5];
const OVER_HZ = [349.23, 293.66, 220];
const NOTE_GAP_MS = 90;

/** Sound and haptics through the host services, so volume and haptic settings are respected. */
export class SoundEffects {
  private readonly timers: number[] = [];

  constructor(
    private readonly audio: AudioService,
    private readonly haptics: HapticsService,
  ) {}

  move(): void {
    this.audio.playTone(280, 25, { type: 'sine', volume: 0.1 });
    this.haptics.play('selection');
  }

  hold(): void {
    this.audio.playTone(340, 45, { type: 'sine', volume: 0.18 });
    this.haptics.play('tap');
  }

  drop(): void {
    this.audio.playTone(180, 50, { type: 'square', volume: 0.2 });
    this.haptics.play('tap');
  }

  /** Longer words ring higher and buzz harder. */
  wordClear(length: number): void {
    const hz = WORD_BASE_HZ * Math.pow(WORD_STEP, Math.min(length, 8));
    this.audio.playTone(hz, 140, { type: 'triangle', volume: 0.3 });
    this.haptics.play(length >= 5 ? 'heavy' : 'success');
  }

  combo(count: number): void {
    COMBO_HZ.slice(0, Math.min(COMBO_HZ.length, count)).forEach((hz, i) =>
      this.later(i, hz, 'sine'),
    );
    this.haptics.play('success');
  }

  gameOver(): void {
    OVER_HZ.forEach((hz, i) => this.later(i, hz, 'sawtooth'));
    this.haptics.play('error');
  }

  dispose(): void {
    this.timers.forEach((id) => window.clearTimeout(id));
    this.timers.length = 0;
  }

  private later(index: number, hz: number, type: OscillatorType): void {
    this.timers.push(
      window.setTimeout(
        () => this.audio.playTone(hz, 140, { type, volume: 0.25 }),
        index * NOTE_GAP_MS,
      ),
    );
  }
}
