import type { AudioService, HapticsService } from '@halo/game-sdk';

const OVER_HZ = [320, 270, 210, 160];

export class QuickMinAudio {
  private readonly timers: number[] = [];

  constructor(
    private readonly audio: AudioService,
    private readonly haptics: HapticsService,
  ) {}

  correct(streak: number): void {
    const base = 440 + Math.min(streak, 10) * 45;
    this.schedule(0, base, 70, { type: 'triangle', volume: 0.4 });
    this.schedule(45, base * 1.25, 90, { type: 'triangle', volume: 0.45 });
    this.haptics.play(streak >= 3 ? 'success' : 'selection');
  }

  streakUp(multiplier: number): void {
    const root = 523.25; // C5
    this.schedule(0, root, 80, { type: 'sine', volume: 0.4 });
    this.schedule(50, root * 1.25, 80, { type: 'sine', volume: 0.45 }); // E5
    this.schedule(100, root * 1.5, 120, { type: 'sine', volume: 0.5 }); // G5
    if (multiplier >= 4) {
      this.schedule(150, root * 2, 160, { type: 'sine', volume: 0.55 }); // C6
    }
    this.haptics.play('heavy');
  }

  wrong(): void {
    this.schedule(0, 220, 110, { type: 'sawtooth', volume: 0.35 });
    this.schedule(60, 165, 140, { type: 'sawtooth', volume: 0.4 });
    this.haptics.play('error');
  }

  tick(urgent = false): void {
    const hz = urgent ? 880 : 540;
    this.audio.playTone(hz, 35, { type: 'sine', volume: urgent ? 0.35 : 0.15 });
    if (urgent) this.haptics.play('tap');
  }

  gameOver(): void {
    OVER_HZ.forEach((hz, i) => this.schedule(i * 90, hz, 140, { type: 'sawtooth', volume: 0.38 }));
    this.haptics.play('warning');
  }

  dispose(): void {
    this.timers.forEach((t) => window.clearTimeout(t));
    this.timers.length = 0;
  }

  private schedule(
    delayMs: number,
    hz: number,
    durationMs: number,
    opts: { type: OscillatorType; volume: number },
  ): void {
    this.timers.push(window.setTimeout(() => this.audio.playTone(hz, durationMs, opts), delayMs));
  }
}
