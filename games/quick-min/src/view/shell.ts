import { ICONS } from './icons';
import { QUICK_MIN_CSS } from './styles';

export function buildShell(root: HTMLElement): {
  container: HTMLElement;
  hudContainer: HTMLElement;
  boardContainer: HTMLElement;
  bannerEl: HTMLElement;
} {
  root.innerHTML = '';
  const container = document.createElement('div');
  container.className = 'quick-min-container';

  container.innerHTML = `
    <div class="qm-hud-wrap"></div>
    <div class="qm-prompt-bar">
      <span class="qm-prompt-icon">${ICONS.bolt}</span>
      <span class="qm-prompt-text">Tap the lowest value</span>
    </div>
    <div class="qm-board-wrap"></div>
    <div class="qm-feedback-banner"></div>
  `;

  injectStyles();
  root.appendChild(container);

  return {
    container,
    hudContainer: container.querySelector('.qm-hud-wrap') as HTMLElement,
    boardContainer: container.querySelector('.qm-board-wrap') as HTMLElement,
    bannerEl: container.querySelector('.qm-feedback-banner') as HTMLElement,
  };
}

let stylesInjected = false;
function injectStyles(): void {
  if (stylesInjected) return;
  stylesInjected = true;
  const style = document.createElement('style');
  style.textContent = QUICK_MIN_CSS;
  document.head.appendChild(style);
}
