import type { QuickMinState } from '../logic/game-state';
import { ICONS } from './icons';

export interface BoardViewListener {
  onPick: (cardId: string) => void;
}

export class QuickMinBoardView {
  readonly element: HTMLElement;
  private currentRound = -1;
  private cardButtons = new Map<string, HTMLButtonElement>();

  constructor(private readonly listener: BoardViewListener) {
    this.element = document.createElement('div');
    this.element.className = 'qm-board';
  }

  render(state: QuickMinState): void {
    if (this.currentRound !== state.round || this.cardButtons.size === 0) {
      this.currentRound = state.round;
      this.rebuildCards(state);
    }

    if (state.status === 'revealing') {
      this.applyReveal(state);
    }
  }

  private rebuildCards(state: QuickMinState): void {
    this.element.innerHTML = '';
    this.cardButtons.clear();

    const count = state.cards.length;
    this.element.className = `qm-board count-${count}`;

    state.cards.forEach((card, index) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'qm-card';
      btn.dataset.id = card.id;
      btn.style.setProperty('--i', String(index));

      btn.innerHTML = `
        <span class="qm-card-expr">${this.formatExpression(card.expression)}</span>
        <span class="qm-card-val" style="display: none;">= ${card.value}</span>
        <span class="qm-badge">${ICONS.check}</span>
      `;

      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.listener.onPick(card.id);
      });

      this.element.appendChild(btn);
      this.cardButtons.set(card.id, btn);
    });
  }

  private applyReveal(state: QuickMinState): void {
    state.cards.forEach((card) => {
      const btn = this.cardButtons.get(card.id);
      if (!btn) return;

      const valEl = btn.querySelector('.qm-card-val') as HTMLElement;
      if (valEl) valEl.style.display = 'block';

      if (card.isLowest) {
        btn.classList.add('lowest');
        if (state.selectedCardId === card.id) {
          btn.classList.add('correct');
        }
      } else if (state.selectedCardId === card.id) {
        btn.classList.add('wrong');
      } else {
        btn.classList.add('dimmed');
      }
    });
  }

  private formatExpression(expr: string): string {
    return expr.replace(/×/g, '×').replace(/÷/g, '÷').replace(/\+/g, '+').replace(/-/g, '−');
  }

  destroy(): void {
    this.cardButtons.clear();
    this.element.innerHTML = '';
  }
}
