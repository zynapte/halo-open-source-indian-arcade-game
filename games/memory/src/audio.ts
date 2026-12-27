import type { AudioService, HapticsService } from '@halo/game-sdk';
import { SoundKit } from '@halo/game-utils';

/** C major pentatonic: each match in a combo climbs the scale. */
const SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98] as const;

export class Sfx {
  private readonly kit: SoundKit;

  constructor(audio: AudioService, haptics: HapticsService) {
    this.kit = new SoundKit(audio, haptics);
  }

  flip(): void {
    this.kit.tone({ hz: 640, ms: 40, type: 'triangle', volume: 0.12 });
    this.kit.haptic('tap');
  }

  match(streak: number): void {
    const hz = SCALE[Math.min(SCALE.length - 1, Math.max(0, streak - 1))] ?? 784;
    this.kit.tone({ hz, ms: 130, type: 'sine', volume: 0.22 });
    this.kit.tone({ hz: hz * 1.5, ms: 110, type: 'sine', volume: 0.12 }, 50);
    this.kit.tone({ hz: hz * 2, ms: 90, type: 'triangle', volume: 0.07 }, 90);
    this.kit.haptic('success');
  }

  mismatch(): void {
    this.kit.tone({ hz: 230, ms: 120, type: 'triangle', volume: 0.16 });
    this.kit.tone({ hz: 175, ms: 150, type: 'triangle', volume: 0.14 }, 90);
    this.kit.haptic('warning');
  }

  cleared(): void {
    [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((hz, i) =>
      this.kit.tone({ hz, ms: 150, type: 'sine', volume: 0.2 }, i * 90),
    );
    this.kit.haptic('success');
  }

  preview(): void {
    this.kit.tone({ hz: 440, ms: 60, type: 'sine', volume: 0.1 });
    this.kit.tone({ hz: 660, ms: 80, type: 'sine', volume: 0.1 }, 70);
  }

  over(): void {
    [392, 330, 262, 196].forEach((hz, i) =>
      this.kit.tone({ hz, ms: 170, type: 'triangle', volume: 0.18 }, i * 130),
    );
    this.kit.haptic('error');
  }

  lowTime(): void {
    this.kit.tone({ hz: 880, ms: 40, type: 'square', volume: 0.08 });
  }

  dispose(): void {
    this.kit.dispose();
  }
}
