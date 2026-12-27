import type { AudioService, HapticKind, HapticsService } from '@halo/game-sdk';

export interface Tone {
  hz: number;
  ms?: number;
  type?: OscillatorType;
  volume?: number;
}

const DEFAULT_MS = 120;
const DEFAULT_VOLUME = 0.25;

/** Tiny helper over the host audio and haptics: single tones, melodies, and cleanup of pending notes. */
export class SoundKit {
  private readonly timers: number[] = [];

  constructor(
    private readonly audio: AudioService,
    private readonly haptics: HapticsService,
  ) {}

  tone(tone: Tone, delayMs = 0): void {
    const play = (): void =>
      this.audio.playTone(tone.hz, tone.ms ?? DEFAULT_MS, {
        type: tone.type ?? 'triangle',
        volume: tone.volume ?? DEFAULT_VOLUME,
      });
    if (delayMs <= 0) play();
    else this.timers.push(window.setTimeout(play, delayMs));
  }

  /** Play `notes` one after another, `gapMs` apart. */
  melody(notes: readonly number[], gapMs: number, style: Omit<Tone, 'hz'> = {}): void {
    notes.forEach((hz, index) => this.tone({ ...style, hz }, index * gapMs));
  }

  haptic(kind: HapticKind): void {
    this.haptics.play(kind);
  }

  dispose(): void {
    this.timers.forEach((id) => window.clearTimeout(id));
    this.timers.length = 0;
  }
}
