import type { QuickMinState } from '../logic/game-state';
import { ICONS } from './icons';

export class QuickMinHud {
  readonly element: HTMLElement;
  private scoreEl!: HTMLElement;
  private streakEl!: HTMLElement;
  private statusEl!: HTMLElement;
  private progressBarEl!: HTMLElement;
  private lastScore = 0;

  constructor() {
    this.element = document.createElement('div');
    this.element.className = 'qm-hud';
    this.element.innerHTML = `
      <div class="qm-hud-top">
        <div class="qm-score-box">
          <span class="qm-label">SCORE</span>
          <span class="qm-score-val">0</span>
        </div>
        <div class="qm-streak-box">
          <span class="qm-streak-pill">1×</span>
        </div>
        <div class="qm-status-box"></div>
      </div>
      <div class="qm-progress-track">
        <div class="qm-progress-fill"></div>
      </div>
    `;

    this.scoreEl = this.element.querySelector('.qm-score-val') as HTMLElement;
    this.streakEl = this.element.querySelector('.qm-streak-pill') as HTMLElement;
    this.statusEl = this.element.querySelector('.qm-status-box') as HTMLElement;
    this.progressBarEl = this.element.querySelector('.qm-progress-fill') as HTMLElement;
  }

  update(state: QuickMinState): void {
    this.scoreEl.textContent = state.score.toLocaleString();
    if (state.score !== this.lastScore) this.popScore();
    this.lastScore = state.score;

    if (state.streak >= 2) {
      this.streakEl.innerHTML = `${ICONS.flame}<span>${state.multiplier}× · ${state.streak}</span>`;
      this.streakEl.className = 'qm-streak-pill active';
    } else {
      this.streakEl.textContent = '1×';
      this.streakEl.className = 'qm-streak-pill';
    }

    if (state.mode === 'rush') {
      const sec = (Math.max(0, state.timeLeftMs) / 1000).toFixed(1);
      const urgent = state.timeLeftMs < 10000 ? ' urgent' : '';
      this.statusEl.innerHTML = `<span class="qm-chip${urgent}">${ICONS.clock}${sec}s</span>`;
      const pct = Math.min(100, (state.timeLeftMs / 60000) * 100);
      this.progressBarEl.style.width = `${pct}%`;
      this.setBar(state.timeLeftMs < 10000 ? '#EF4444' : '#10B981');
    } else if (state.mode === 'survival') {
      const lives = Array.from({ length: state.maxLives }, (_, i) => i)
        .map(
          (i) =>
            `<span class="qm-life ${i < state.lives ? 'alive' : 'dead'}">${ICONS.shield}</span>`,
        )
        .join('');
      this.statusEl.innerHTML = `<span class="qm-lives">${lives}</span>`;
      const roundDur = state.roundDurationForCurrentLevel;
      const pct = Math.max(0, Math.min(100, (state.roundTimeLeftMs / roundDur) * 100));
      this.progressBarEl.style.width = `${pct}%`;
      this.setBar(pct < 30 ? '#EF4444' : '#FFC857');
    } else if (state.mode === 'daily') {
      this.statusEl.innerHTML = `<span class="qm-chip">${ICONS.target}${state.round}/20</span>`;
      const pct = (state.round / 20) * 100;
      this.progressBarEl.style.width = `${pct}%`;
      this.setBar('#10B981');
    }
  }

  /** The bar colour doubles as the glow colour (it uses currentColor). */
  private setBar(color: string): void {
    this.progressBarEl.style.backgroundColor = color;
    this.progressBarEl.style.color = color;
  }

  private popScore(): void {
    this.scoreEl.classList.remove('pop');
    void this.scoreEl.offsetWidth;
    this.scoreEl.classList.add('pop');
  }
}
