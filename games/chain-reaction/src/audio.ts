import type { AudioService, HapticsService } from '@halo/game-sdk';

const PENTATONIC = [0, 2, 4, 7, 9];
const BASE_HZ = 330;
const SEMITONES_PER_OCTAVE = 12;
const CLEAR_HZ = [523.25, 659.25, 783.99, 1046.5];
const OVER_HZ = [329.63, 261.63, 196];
const NOTE_GAP_MS = 90;

/** Each wave plays the next note of a rising pentatonic run, so long chains sound like a melody. */
export function waveFrequency(index: number): number {
  const octave = Math.floor(index / PENTATONIC.length);
  const semitones = (PENTATONIC[index % PENTATONIC.length] ?? 0) + octave * SEMITONES_PER_OCTAVE;
  return BASE_HZ * Math.pow(2, semitones / SEMITONES_PER_OCTAVE);
}

export class SoundEffects {
  private readonly timers: number[] = [];

  constructor(
    private readonly audio: AudioService,
    private readonly haptics: HapticsService,
  ) {}

  spark(): void {
    this.audio.playTone(220, 40, { type: 'square', volume: 0.12 });
    this.haptics.play('tap');
  }

  wave(index: number): void {
    this.audio.playTone(waveFrequency(index), 120, { type: 'triangle', volume: 0.22 });
    this.haptics.play(index >= 2 ? 'success' : 'selection');
  }

  levelClear(): void {
    this.arpeggio([...CLEAR_HZ, 1318.51], 'triangle', 0.3);
    [580, 720, 880, 1100].forEach((hz, i) => {
      this.timers.push(
        window.setTimeout(
          () => this.audio.playTone(hz, 150, { type: 'sine', volume: 0.12 }),
          260 + i * 50,
        ),
      );
    });
    this.haptics.play('success');
    this.timers.push(window.setTimeout(() => this.haptics.play('heavy'), 360));
  }

  gameOver(): void {
    this.arpeggio(OVER_HZ, 'sawtooth', 0.18);
    this.haptics.play('error');
  }

  dispose(): void {
    this.timers.forEach((id) => window.clearTimeout(id));
    this.timers.length = 0;
  }

  private arpeggio(notes: readonly number[], type: OscillatorType, volume: number): void {
    notes.forEach((hz, i) => {
      this.timers.push(
        window.setTimeout(() => this.audio.playTone(hz, 150, { type, volume }), i * NOTE_GAP_MS),
      );
    });
  }
}
