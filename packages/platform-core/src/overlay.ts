import type { SessionSnapshot } from '@halo/game-host';

/** Game-over and error panel. There is deliberately no quit or mute button: the host platform provides those. */
export function createOverlay(
  root: HTMLElement,
  onPlayAgain: () => void,
): (snapshot: SessionSnapshot) => void {
  const box = document.createElement('div');
  box.style.cssText =
    'position:fixed;inset:0;display:none;flex-direction:column;align-items:center;justify-content:center;' +
    'gap:12px;background:rgba(7,11,24,.88);color:#f8fafc;font:700 22px system-ui,sans-serif;' +
    'text-align:center;padding:24px;white-space:pre-line;z-index:10;';
  const title = document.createElement('div');
  const button = document.createElement('button');
  button.textContent = 'Play again';
  button.style.cssText =
    'margin-top:8px;padding:14px 32px;border:0;border-radius:14px;background:#06b6d4;color:#04121a;' +
    'font:800 18px system-ui,sans-serif;cursor:pointer;';
  button.addEventListener('click', onPlayAgain);
  box.append(title, button);
  root.append(box);

  return (snapshot) => {
    const over = snapshot.state === 'gameover';
    const failed = snapshot.state === 'error';
    box.style.display = over || failed ? 'flex' : 'none';
    button.style.display = over ? 'block' : 'none';
    if (over)
      title.textContent = `Game over\n${snapshot.score}${snapshot.isPersonalBest ? '\nNew best!' : ''}`;
    if (failed) title.textContent = 'Something went wrong';
  };
}
