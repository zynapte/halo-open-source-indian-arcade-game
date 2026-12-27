import type { AudioService, HapticsService } from '@halo/game-sdk';
import type { Spin } from './logic/spin';

const CLEAR_CHORD_HZ = [523.25, 659.25, 783.99, 1046.5];
const LEVEL_UP_HZ = [440, 554, 659, 880];
const OVER_HZ = [349.23, 293.66, 220];

/** Sound and haptic cues for Eentfall. Timers are tracked so destroy() leaves nothing running. */
export class SoundEffects {
  private readonly timers: number[] = [];

  constructor(
    private readonly audio: AudioService,
    private readonly haptics: HapticsService,
  ) {}

  move(): void {
    this.audio.playTone(280, 25, { type: 'sine', volume: 0.1 });
  }

  rotate(): void {
    this.audio.playTone(420, 35, { type: 'triangle', volume: 0.18 });
    this.haptics.play('selection');
  }

  hold(): void {
    this.audio.playTone(340, 45, { type: 'sine', volume: 0.18 });
    this.haptics.play('tap');
  }

  lock(): void {
    this.audio.playTone(160, 40, { type: 'square', volume: 0.12 });
    this.haptics.play('tap');
  }

  drop(): void {
    this.audio.playTone(180, 50, { type: 'square', volume: 0.22 });
    this.haptics.play('heavy');
  }

  lineClear(lines: number, spin: Spin): void {
    if (lines === 4 || spin !== 'none') this.sequence(CLEAR_CHORD_HZ, 70, 'triangle', 0.28);
    else this.audio.playTone(440 + lines * 80, 80, { type: 'sine', volume: 0.25 });
    this.haptics.play('success');
  }

  levelUp(): void {
    const fanfare = [...LEVEL_UP_HZ, 1046.5, 1318.51];
    this.sequence(fanfare, 65, 'triangle', 0.32);
    [580, 720, 880, 1100].forEach((hz, i) => {
      this.timers.push(
        window.setTimeout(
          () => this.audio.playTone(hz, 160, { type: 'sine', volume: 0.14 }),
          300 + i * 50,
        ),
      );
    });
    this.timers.push(
      window.setTimeout(() => {
        this.audio.playTone(1046.5, 300, { type: 'triangle', volume: 0.28 });
        this.audio.playTone(1567.98, 300, { type: 'sine', volume: 0.22 });
      }, 400),
    );
    this.haptics.play('success');
    this.timers.push(window.setTimeout(() => this.haptics.play('heavy'), 400));
  }

  gameOver(won: boolean): void {
    if (won) this.sequence(CLEAR_CHORD_HZ, 110, 'sine', 0.3);
    else this.sequence(OVER_HZ, 110, 'sawtooth', 0.2);
    this.haptics.play(won ? 'success' : 'error');
  }

  dispose(): void {
    this.timers.forEach((id) => window.clearTimeout(id));
    this.timers.length = 0;
  }

  private sequence(
    notes: readonly number[],
    gapMs: number,
    type: OscillatorType,
    volume: number,
  ): void {
    notes.forEach((hz, index) => {
      this.timers.push(
        window.setTimeout(
          () => this.audio.playTone(hz, gapMs + 30, { type, volume }),
          index * gapMs,
        ),
      );
    });
  }
}
