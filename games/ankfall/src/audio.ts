import type { AudioService, HapticsService } from '@halo/game-sdk';

const BASE_HZ = 330;
const SEMITONES = 12;
const PENTATONIC = [0, 2, 4, 7, 9];
const CASH_HZ = [523.25, 659.25, 783.99, 1046.5];
const OVER_HZ = [349.23, 293.66, 220];
const NOTE_GAP_MS = 90;

/** Each chain step plays the next note of a rising pentatonic run. */
export function chainFrequency(chain: number): number {
  const index = Math.max(0, chain - 1);
  const octave = Math.floor(index / PENTATONIC.length);
  const semitones = (PENTATONIC[index % PENTATONIC.length] ?? 0) + octave * SEMITONES;
  return BASE_HZ * Math.pow(2, semitones / SEMITONES);
}

/** Sound and haptics through the host services. Timers are tracked so destroy() leaves nothing running. */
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

  rotate(): void {
    this.audio.playTone(420, 35, { type: 'triangle', volume: 0.18 });
    this.haptics.play('selection');
  }

  lock(): void {
    this.audio.playTone(170, 45, { type: 'square', volume: 0.15 });
    this.haptics.play('tap');
  }

  operator(): void {
    this.audio.playTone(620, 90, { type: 'triangle', volume: 0.25 });
    this.haptics.play('tap');
  }

  merge(chain: number): void {
    this.audio.playTone(chainFrequency(chain), 130, { type: 'triangle', volume: 0.28 });
    this.haptics.play(chain >= 3 ? 'heavy' : 'success');
  }

  cash(): void {
    this.sequence(CASH_HZ, 'sine');
    this.haptics.play('success');
  }

  levelUp(): void {
    this.sequence([523.25, 659.25, 783.99, 1046.5, 1318.51], 'triangle');
    [580, 720, 880, 1100].forEach((hz, i) => {
      this.timers.push(
        window.setTimeout(
          () => this.audio.playTone(hz, 160, { type: 'sine', volume: 0.14 }),
          280 + i * 50,
        ),
      );
    });
    this.haptics.play('success');
    this.timers.push(window.setTimeout(() => this.haptics.play('heavy'), 400));
  }

  gameOver(): void {
    this.sequence(OVER_HZ, 'sawtooth');
    this.haptics.play('error');
  }

  dispose(): void {
    this.timers.forEach((id) => window.clearTimeout(id));
    this.timers.length = 0;
  }

  private sequence(notes: readonly number[], type: OscillatorType): void {
    notes.forEach((hz, i) => {
      this.timers.push(
        window.setTimeout(
          () => this.audio.playTone(hz, 150, { type, volume: 0.25 }),
          i * NOTE_GAP_MS,
        ),
      );
    });
  }
}
