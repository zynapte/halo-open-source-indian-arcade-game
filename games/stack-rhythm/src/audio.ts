import type { AudioService, HapticsService } from '@halo/game-sdk';

const SCALE_HZ = [261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25, 783.99, 880, 1046.5];
const MISS_HZ = [220, 196, 164.81];
const MISS_GAP_MS = 90;

/** Sound and haptics through the host services, so volume and haptic settings are respected. */
export class SoundEffects {
  private readonly timers: number[] = [];

  constructor(
    private readonly audio: AudioService,
    private readonly haptics: HapticsService,
  ) {}

  /** Soft metronome tick as the block passes the centre, so the tempo can be felt. */
  beat(): void {
    this.audio.playTone(90, 40, { type: 'sine', volume: 0.1 });
  }

  /** Each perfect in a row climbs the scale. */
  perfect(combo: number): void {
    const index = Math.min(SCALE_HZ.length - 1, Math.max(0, combo - 1));
    this.audio.playTone(SCALE_HZ[index] ?? 440, 220, { type: 'triangle', volume: 0.3 });
    this.haptics.play(combo > 2 ? 'heavy' : 'success');
  }

  slice(): void {
    this.audio.playTone(200, 80, { type: 'sine', volume: 0.2 });
    this.haptics.play('tap');
  }

  miss(): void {
    MISS_HZ.forEach((hz, i) => {
      this.timers.push(
        window.setTimeout(
          () => this.audio.playTone(hz, 240, { type: 'sawtooth', volume: 0.2 }),
          i * MISS_GAP_MS,
        ),
      );
    });
    this.haptics.play('error');
  }

  dispose(): void {
    this.timers.forEach((id) => window.clearTimeout(id));
    this.timers.length = 0;
  }
}
