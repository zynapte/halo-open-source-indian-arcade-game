import type { AudioService, HapticKind, HapticsService } from '@halo/game-sdk';
import { SoundKit } from '@halo/game-utils';

export class Sfx {
  private kit: SoundKit;

  constructor(audio: AudioService, haptics: HapticsService) {
    this.kit = new SoundKit(audio, haptics);
  }

  haptic(kind: HapticKind): void {
    this.kit.haptic(kind);
  }

  swish(): void {
    this.kit.tone({ hz: 280, ms: 60, type: 'sine', volume: 0.12 });
    this.kit.haptic('tap');
  }

  slicePrime(combo: number): void {
    const baseHz = 520 + Math.min(combo - 1, 5) * 90;
    this.kit.tone({ hz: baseHz, ms: 80, type: 'triangle', volume: 0.28 });
    this.kit.tone({ hz: baseHz * 1.5, ms: 70, type: 'sine', volume: 0.18 }, 25);
    if (combo >= 3) {
      this.kit.haptic('success');
    } else {
      this.kit.haptic('selection');
    }
  }

  sliceGolden(): void {
    this.kit.melody([659, 830, 987, 1318], 45, { type: 'sine', volume: 0.3 });
    this.kit.haptic('success');
    window.setTimeout(() => this.kit.haptic('selection'), 60);
  }

  wrongComposite(absorbed = false): void {
    if (absorbed) {
      this.kit.tone({ hz: 320, ms: 140, type: 'triangle', volume: 0.25 });
      this.kit.haptic('warning');
    } else {
      this.kit.tone({ hz: 160, ms: 220, type: 'sawtooth', volume: 0.32 });
      this.kit.tone({ hz: 152, ms: 220, type: 'square', volume: 0.25 }, 10);
      this.kit.haptic('error');
    }
  }

  bombExplode(): void {
    this.kit.tone({ hz: 90, ms: 350, type: 'sawtooth', volume: 0.45 });
    this.kit.haptic('heavy');
    window.setTimeout(() => this.kit.haptic('heavy'), 80);
  }

  freezeTime(): void {
    this.kit.melody([880, 1174, 1567, 1760], 35, { type: 'sine', volume: 0.28 });
    this.kit.haptic('selection');
  }

  frenzyStart(): void {
    this.kit.melody([440, 554, 659, 880], 40, { type: 'triangle', volume: 0.35 });
    this.kit.haptic('success');
  }

  shieldUp(): void {
    this.kit.melody([523, 659, 783], 50, { type: 'sine', volume: 0.3 });
    this.kit.haptic('success');
  }

  miss(absorbed = false): void {
    if (absorbed) {
      this.kit.tone({ hz: 340, ms: 100, type: 'sine', volume: 0.2 });
      this.kit.haptic('selection');
    } else {
      this.kit.tone({ hz: 210, ms: 140, type: 'sawtooth', volume: 0.22 });
      this.kit.haptic('warning');
    }
  }

  levelUp(level: number): void {
    // Triumphant ascending ninja fanfare
    this.kit.melody([440, 554, 659, 880, 1108], 55, { type: 'triangle', volume: 0.35 });
    // Crowd cheer swell simulation
    [0, 60, 120, 190, 260].forEach((delay, i) => {
      const cheerFreq = 580 + (i % 3) * 140;
      this.kit.tone({ hz: cheerFreq, ms: 130, type: 'sine', volume: 0.12 }, 270 + delay);
    });
    // Climax chord + high celebratory chimes
    window.setTimeout(() => {
      this.kit.tone({ hz: 880, ms: 280, type: 'triangle', volume: 0.32 });
      this.kit.tone({ hz: 1318, ms: 280, type: 'sine', volume: 0.28 });
      this.kit.tone({ hz: 1760, ms: 250, type: 'sine', volume: 0.22 });
      if (level % 10 === 0 || level === 100) {
        this.kit.tone({ hz: 2093, ms: 350, type: 'sine', volume: 0.28 }, 50);
        this.kit.tone({ hz: 65, ms: 300, type: 'triangle', volume: 0.4 }, 30);
      }
    }, 280);
    this.kit.haptic('success');
    window.setTimeout(() => this.kit.haptic('heavy'), 300);
  }

  gameOver(): void {
    this.kit.melody([330, 293, 246, 196], 85, { type: 'sawtooth', volume: 0.25 });
    this.kit.haptic('heavy');
  }

  dispose(): void {
    this.kit.dispose();
  }
}
