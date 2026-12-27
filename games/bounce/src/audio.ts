import type { AudioService, HapticsService } from '@halo/game-sdk';
import { SoundKit } from '@halo/game-utils';

const BASE_HZ = 300;
const MAX_LIFT_HZ = 300;

/** All sound and haptics for Bounce. */
export class Sfx {
  private readonly kit: SoundKit;

  constructor(audio: AudioService, haptics: HapticsService) {
    this.kit = new SoundKit(audio, haptics);
  }

  /** Higher platforms ring a little higher. */
  bounce(height: number): void {
    this.kit.tone({
      hz: BASE_HZ + Math.min(MAX_LIFT_HZ, height * 0.4),
      ms: 90,
      type: 'sine',
      volume: 0.22,
    });
    this.kit.haptic('tap');
  }

  spring(): void {
    this.kit.melody([320, 480, 720], 55, { type: 'triangle', volume: 0.25 });
    this.kit.haptic('heavy');
  }

  coin(): void {
    this.kit.melody([988, 1319], 60, { type: 'sine', volume: 0.2 });
    this.kit.haptic('selection');
  }

  crack(): void {
    this.kit.tone({ hz: 140, ms: 120, type: 'sawtooth', volume: 0.2 });
  }

  die(): void {
    this.kit.melody([392, 330, 262, 196], 110, { type: 'triangle', volume: 0.25 });
    this.kit.haptic('error');
  }

  dispose(): void {
    this.kit.dispose();
  }
}
