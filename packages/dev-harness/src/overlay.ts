import type { SessionSnapshot } from '@halo/game-host';

/** Minimal in-frame overlay for pause / game over / error, so the harness shows real session states. */
export function createOverlay(frame: HTMLElement): (snapshot: SessionSnapshot) => void {
  const box = document.createElement('div');
  box.style.cssText =
    'position:absolute;inset:0;display:none;align-items:center;justify-content:center;' +
    'background:rgba(11,11,18,.85);color:#f5f5fa;font:600 20px system-ui;text-align:center;padding:24px;';
  frame.appendChild(box);

  const text: Partial<Record<SessionSnapshot['state'], (s: SessionSnapshot) => string>> = {
    paused: () => 'Paused',
    gameover: (s) => `Game over\n${s.score}${s.isPersonalBest ? '\nNew best' : ''}`,
    error: (s) => `That game hit a problem\n${s.errorMessage ?? ''}`,
  };

  return (snapshot) => {
    const describe = text[snapshot.state];
    box.style.display = describe ? 'flex' : 'none';
    box.style.whiteSpace = 'pre-line';
    box.textContent = describe ? describe(snapshot) : '';
  };
}
