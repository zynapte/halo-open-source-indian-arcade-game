import type { AudioService, HapticsService } from '@halo/game-sdk';
import { SoundKit } from '@halo/game-utils';

export class WaterSortAudio {
  private readonly kit: SoundKit;

  constructor(
    private readonly audio: AudioService,
    private readonly haptics: HapticsService,
  ) {
    this.kit = new SoundKit(audio, haptics);
  }

  select(): void {
    this.kit.tone({ hz: 660, ms: 50, type: 'sine', volume: 0.15 });
    this.haptics.play('selection');
  }

  pour(): void {
    // Liquid stream frequency glide
    this.audio.playTone(380, 80);
    setTimeout(() => this.audio.playTone(460, 90), 80);
    setTimeout(() => this.audio.playTone(540, 100), 160);
    this.haptics.play('tap');
  }

  cork(): void {
    // Satisfying bottle cork pop & chime
    this.audio.playTone(880, 120);
    setTimeout(() => this.audio.playTone(1100, 160), 80);
    this.haptics.play('success');
  }

  error(): void {
    this.audio.playTone(180, 120);
    this.haptics.play('warning');
  }

  win(): void {
    this.kit.melody([523, 659, 784, 1046], 120, { type: 'sine', volume: 0.25 });
    this.haptics.play('success');
  }

  dispose(): void {
    this.kit.dispose();
  }
}
