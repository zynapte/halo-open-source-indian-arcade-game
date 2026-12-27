import type { AudioService, HapticsService } from '@halo/game-sdk';
import { SoundKit } from '@halo/game-utils';
import { AUDIO_FREQS } from './config';

export class BillyAudio {
  private kit: SoundKit;

  constructor(audio: AudioService, haptics: HapticsService) {
    this.kit = new SoundKit(audio, haptics);
  }

  playStep(): void {
    this.kit.tone({ hz: AUDIO_FREQS.step, ms: AUDIO_FREQS.stepMs, type: 'sine', volume: 0.06 });
    this.kit.haptic('tap');
  }

  playPush(): void {
    this.kit.tone({ hz: AUDIO_FREQS.push, ms: AUDIO_FREQS.pushMs, type: 'triangle', volume: 0.14 });
    this.kit.haptic('selection');
  }

  playThud(): void {
    this.kit.tone({ hz: AUDIO_FREQS.thud, ms: AUDIO_FREQS.thudMs, type: 'sawtooth', volume: 0.1 });
    this.kit.haptic('error');
  }

  playUndo(): void {
    this.kit.tone({ hz: AUDIO_FREQS.undo, ms: AUDIO_FREQS.undoMs, type: 'sine', volume: 0.08 });
    this.kit.haptic('tap');
  }

  playBust(): void {
    this.kit.melody(AUDIO_FREQS.bustChord, AUDIO_FREQS.bustStepMs, { type: 'sine', volume: 0.2 });
    this.kit.haptic('success');
  }

  playWin(): void {
    this.kit.melody(AUDIO_FREQS.winChord, AUDIO_FREQS.winStepMs, { type: 'sine', volume: 0.25 });
    this.kit.haptic('success');
  }

  dispose(): void {
    this.kit.dispose();
  }
}
