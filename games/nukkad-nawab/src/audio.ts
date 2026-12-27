import type { AudioService, HapticsService } from '@halo/game-sdk';
import { SoundKit } from '@halo/game-utils';

/** All sound and haptics for Nukkad Nawab. */
export class Sfx {
  private readonly kit: SoundKit;

  constructor(audio: AudioService, haptics: HapticsService) {
    this.kit = new SoundKit(audio, haptics);
  }

  tap(): void {
    this.kit.tone({ hz: 520, ms: 50, type: 'sine', volume: 0.16 });
    this.kit.haptic('selection');
  }

  wrong(): void {
    this.kit.tone({ hz: 160, ms: 140, type: 'sawtooth', volume: 0.2 });
    this.kit.haptic('error');
  }

  cash(): void {
    this.kit.melody([988, 1319, 1760], 60, { type: 'sine', volume: 0.22 });
    this.kit.haptic('success');
  }

  leave(): void {
    this.kit.melody([300, 240], 110, { type: 'triangle', volume: 0.2 });
    this.kit.haptic('warning');
  }

  levelUp(): void {
    this.kit.melody([523, 659, 784, 1047], 80, { type: 'triangle', volume: 0.24 });
  }

  over(): void {
    this.kit.melody([392, 330, 262, 196], 110, { type: 'triangle', volume: 0.25 });
  }

  dispose(): void {
    this.kit.dispose();
  }
}
