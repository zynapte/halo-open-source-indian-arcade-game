import type { AudioService, HapticsService } from '@halo/game-sdk';
import { SoundKit } from '@halo/game-utils';

/** All sound and haptics for Tijori Tycoon. */
export class Sfx {
  private readonly kit: SoundKit;

  constructor(audio: AudioService, haptics: HapticsService) {
    this.kit = new SoundKit(audio, haptics);
  }

  stamp(): void {
    this.kit.tone({ hz: 220, ms: 80, type: 'square', volume: 0.18 });
    this.kit.haptic('heavy');
  }

  repaid(): void {
    this.kit.melody([988, 1319, 1760], 60, { type: 'sine', volume: 0.22 });
    this.kit.haptic('success');
  }

  defaulted(): void {
    this.kit.melody([330, 247, 196], 110, { type: 'triangle', volume: 0.24 });
    this.kit.haptic('error');
  }

  good(): void {
    this.kit.tone({ hz: 880, ms: 70, type: 'sine', volume: 0.16 });
  }

  over(): void {
    this.kit.melody([392, 523, 659, 784], 100, { type: 'triangle', volume: 0.25 });
  }

  dispose(): void {
    this.kit.dispose();
  }
}
