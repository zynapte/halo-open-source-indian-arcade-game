import type { AudioService, HapticsService } from '@halo/game-sdk';

const SCALE_HZ = [261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25];
const COMBO_STEP = 1.05;
const MAX_COMBO_STEPS = 12;
const OVER_HZ = [330, 293, 220];

/** Sound and haptic cues for Prime Pop; timers are tracked so destroy() leaves nothing running. */
export class SoundEffects {
  private readonly timers: number[] = [];

  constructor(
    private readonly audio: AudioService,
    private readonly haptics: HapticsService,
  ) {}

  /** Selecting more tiles climbs the scale. */
  select(count: number): void {
    const hz = SCALE_HZ[Math.min(Math.max(count, 1), SCALE_HZ.length) - 1] ?? SCALE_HZ[0] ?? 261;
    this.audio.playTone(hz, 60, { type: 'sine', volume: 0.4 });
    this.haptics.play('selection');
  }

  deselect(): void {
    this.audio.playTone(220, 40, { type: 'sine', volume: 0.25 });
    this.haptics.play('tap');
  }

  prime(combo: number): void {
    const base = 440 * Math.pow(COMBO_STEP, Math.min(combo, MAX_COMBO_STEPS));
    this.later(0, { hz: base, durationMs: 80, volume: 0.55 });
    this.later(40, { hz: base * 1.25, durationMs: 100, volume: 0.45 });
    this.later(80, { hz: base * 1.5, durationMs: 140, volume: 0.5 });
    this.haptics.play(combo > 2 ? 'heavy' : 'success');
  }

  /** Level up: a rising run of notes. */
  levelUp(): void {
    [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((hz, i) =>
      this.later(i * 80, { hz, durationMs: 160, volume: 0.5, type: 'sine' }),
    );
    this.haptics.play('success');
  }

  /** A prime popped for the first time this run. */
  discover(): void {
    this.later(0, { hz: 880, durationMs: 90, volume: 0.4, type: 'sine' });
    this.later(90, { hz: 1318.51, durationMs: 160, volume: 0.4, type: 'sine' });
  }

  /** A combo milestone or a cleared board. */
  cheer(): void {
    [659.25, 783.99, 987.77].forEach((hz, i) =>
      this.later(i * 60, { hz, durationMs: 120, volume: 0.45, type: 'triangle' }),
    );
    this.haptics.play('heavy');
  }

  invalid(): void {
    this.audio.playTone(180, 100, { type: 'sawtooth', volume: 0.3 });
    this.haptics.play('warning');
  }

  hint(): void {
    this.audio.playTone(660, 90, { type: 'triangle', volume: 0.3 });
    this.haptics.play('tap');
  }

  rowUp(danger: boolean): void {
    this.audio.playTone(danger ? 480 : 330, 40, { type: 'square', volume: danger ? 0.22 : 0.12 });
    if (danger) this.haptics.play('warning');
  }

  gameOver(): void {
    OVER_HZ.forEach((hz, i) =>
      this.later(i * 110, { hz, durationMs: 160, volume: 0.4, type: 'sawtooth' }),
    );
    this.haptics.play('error');
  }

  dispose(): void {
    this.timers.forEach((id) => window.clearTimeout(id));
    this.timers.length = 0;
  }

  private later(
    delayMs: number,
    tone: { hz: number; durationMs: number; volume: number; type?: OscillatorType },
  ): void {
    const { hz, durationMs, volume, type = 'triangle' } = tone;
    this.timers.push(
      window.setTimeout(() => this.audio.playTone(hz, durationMs, { type, volume }), delayMs),
    );
  }
}
