import { ICONS } from './icons';

export interface HudHandlers {
  onUndo: () => void;
  onRestart: () => void;
  onContinue: () => void;
  onFinish: () => void;
}

export interface HudModel {
  score: number;
  best: number;
  /** Remaining undo charges, or null when the mode has no undo. */
  undosLeft: number | null;
  canUndo: boolean;
  timeLeftMs: number | null;
  won: boolean;
}

const el = <K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className = '',
  html = '',
): HTMLElementTagNameMap[K] =>
  Object.assign(document.createElement(tag), { className, innerHTML: html });

const stat = (label: string): [HTMLElement, HTMLElement] => {
  const box = el('div', 'g48-stat', `<div class="g48-stat-label">${label}</div>`);
  const value = el('div', 'g48-stat-value', '0');
  box.append(value);
  return [box, value];
};

export function formatClock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

/** Header (title, score, best), control bar (undo, timer, restart) and the win overlay. */
export class Hud {
  readonly header = el('div', 'g48-head');
  readonly timerBar = el('div', 'g48-timer-bar');
  readonly bar = el('div', 'g48-bar');
  readonly overlay = el('div', 'g48-overlay');
  private readonly score: HTMLElement;
  private readonly best: HTMLElement;
  private readonly undo = el('button', 'g48-chip', `${ICONS.undo}<span></span>`);
  private readonly timer = el('div', 'g48-chip timer', `${ICONS.timer}<span></span>`);
  private readonly mode = el('div', 'g48-mode');

  constructor(modeName: string, handlers: HudHandlers) {
    const [scoreBox, score] = stat('Score');
    const [bestBox, best] = stat('Best');
    [this.score, this.best] = [score, best];
    this.mode.textContent = modeName;
    const title = el('div', 'g48-title');
    title.append(el('div', 'g48-name', '2048'), this.mode);
    this.header.append(title, scoreBox, bestBox);
    this.timerBar.append(this.timer);
    this.undo.setAttribute('aria-label', 'Undo last move');
    this.undo.onclick = handlers.onUndo;
    const restart = el('button', 'g48-chip', ICONS.restart);
    restart.setAttribute('aria-label', 'Restart');
    restart.onclick = handlers.onRestart;
    this.bar.append(this.undo, el('div', 'g48-spacer'), restart);
    this.buildOverlay(handlers);
  }

  private buildOverlay(handlers: HudHandlers): void {
    const keep = el('button', 'g48-chip primary', 'Keep going');
    const finish = el('button', 'g48-chip', 'Finish run');
    keep.onclick = handlers.onContinue;
    finish.onclick = handlers.onFinish;
    const row = el('div', 'row');
    row.append(keep, finish);
    this.overlay.append(
      el('div', '', ICONS.trophy),
      el('h2', '', 'You made 2048'),
      el('p', '', 'Keep merging for a higher score, or bank this run now.'),
      row,
    );
    this.overlay.setAttribute('role', 'dialog');
  }

  render(model: HudModel): void {
    this.score.textContent = model.score.toLocaleString();
    this.best.textContent = Math.max(model.best, model.score).toLocaleString();
    this.undo.toggleAttribute('disabled', !model.canUndo);
    (this.undo.lastElementChild as HTMLElement).textContent = String(model.undosLeft ?? '');
    this.undo.style.display = model.undosLeft === null ? 'none' : '';
    this.timerBar.style.display = model.timeLeftMs === null ? 'none' : '';
    if (model.timeLeftMs !== null) {
      (this.timer.lastElementChild as HTMLElement).textContent = formatClock(model.timeLeftMs);
    }
    this.overlay.classList.toggle('show', model.won);
  }

  setMode(name: string): void {
    this.mode.textContent = name;
  }

  setLowTime(low: boolean): void {
    this.timer.classList.toggle('low', low);
  }
}
