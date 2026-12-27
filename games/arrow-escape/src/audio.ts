import type { AudioService, HapticsService } from '@halo/game-sdk';
import { SoundKit } from '@halo/game-utils';
import { SFX } from './config';

/** C major pentatonic over two octaves: any run of escapes sounds musical. */
const SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98] as const;
const COMBO_WINDOW_MS = 1800;

export class GameAudio {
  private readonly kit: SoundKit;
  private combo = 0;
  private lastEscapeAt = 0;

  constructor(audio: AudioService, haptics: HapticsService) {
    this.kit = new SoundKit(audio, haptics);
  }

  playTap(): void {
    this.kit.tone({ hz: 880, ms: 28, type: 'sine', volume: 0.07 });
    this.kit.tone({ hz: 1320, ms: 18, type: 'triangle', volume: 0.04 });
    this.kit.haptic('tap');
  }

  /** A rising whoosh, then a pentatonic note that climbs with each quick escape in a row. */
  playEscape(rayLength: number): void {
    const now = performance.now();
    this.combo = now - this.lastEscapeAt < COMBO_WINDOW_MS ? this.combo + 1 : 0;
    this.lastEscapeAt = now;
    const note = SCALE[Math.min(this.combo, SCALE.length - 1)] ?? SFX.escapeBaseFreq;
    const sweep = 7 + Math.min(5, rayLength);
    for (let i = 0; i < sweep; i += 1) {
      const hz = 260 + i * 90 + this.combo * 12;
      this.kit.tone({ hz, ms: 22, type: 'sine', volume: 0.035 }, i * 15);
    }
    const at = sweep * 15;
    this.kit.tone({ hz: note, ms: 150, type: 'triangle', volume: 0.14 }, at);
    this.kit.tone({ hz: note * 2, ms: 120, type: 'sine', volume: 0.055 }, at + 12);
    this.kit.tone({ hz: note * 1.5, ms: 200, type: 'sine', volume: 0.04 }, at + 55);
    this.kit.haptic(this.combo >= 3 ? 'success' : 'tap');
  }

  /** A dull thunk with a dissonant buzz. */
  playBlocked(): void {
    this.combo = 0;
    this.kit.tone({ hz: 98, ms: 110, type: 'square', volume: 0.13 });
    this.kit.tone({ hz: 66, ms: 190, type: 'sawtooth', volume: 0.12 }, 25);
    this.kit.tone({ hz: 185, ms: 90, type: 'triangle', volume: 0.06 }, 10);
    this.kit.haptic('error');
  }

  playUndo(): void {
    this.kit.tone({ hz: 620, ms: 55, type: 'sine', volume: 0.09 });
    this.kit.tone({ hz: 440, ms: 80, type: 'sine', volume: 0.09 }, 55);
    this.kit.haptic('tap');
  }

  playHint(): void {
    [784, 988, 1175, 1568].forEach((hz, i) => {
      this.kit.tone({ hz, ms: 90, type: 'triangle', volume: 0.07 }, i * 55);
      this.kit.tone({ hz: hz * 2, ms: 60, type: 'sine', volume: 0.025 }, i * 55 + 20);
    });
    this.kit.haptic('tap');
  }

  playGuideToggle(on = true): void {
    const [a, b] = on ? [560, 840] : [840, 560];
    this.kit.tone({ hz: a, ms: 45, type: 'triangle', volume: 0.08 });
    this.kit.tone({ hz: b, ms: 70, type: 'triangle', volume: 0.08 }, 45);
    this.kit.haptic('tap');
  }

  /** Rising arpeggio in thirds, ending on a held, shimmering chord. */
  playRoomWin(): void {
    SFX.winNotes.forEach((hz, idx) => {
      this.kit.tone({ hz, ms: 150, type: 'triangle', volume: 0.12 }, idx * 70);
      this.kit.tone({ hz: hz * 1.25, ms: 150, type: 'sine', volume: 0.05 }, idx * 70);
    });
    const end = SFX.winNotes.length * 70;
    [1046.5, 1318.51, 1567.98].forEach((hz) =>
      this.kit.tone({ hz, ms: 480, type: 'triangle', volume: 0.07 }, end),
    );
    [2093, 2637, 3136].forEach((hz, i) =>
      this.kit.tone({ hz, ms: 90, type: 'sine', volume: 0.03 }, end + 60 + i * 55),
    );
    this.kit.haptic('success');
  }

  playGameOver(): void {
    SFX.gameOverNotes.forEach((hz, idx) => {
      this.kit.tone({ hz, ms: 260, type: 'sawtooth', volume: 0.09 }, idx * 140);
      this.kit.tone({ hz: hz / 2, ms: 300, type: 'sine', volume: 0.08 }, idx * 140);
    });
    this.kit.tone({ hz: 55, ms: 400, type: 'sine', volume: 0.12 }, SFX.gameOverNotes.length * 140);
    this.kit.haptic('error');
  }

  dispose(): void {
    this.kit.dispose();
  }
}
