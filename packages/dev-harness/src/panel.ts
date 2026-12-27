import type { GameSession } from '@halo/game-host';
import type { GameManifest } from '@halo/game-sdk';
import type { createPanelLogger } from './log';

const FPS_WINDOW_MS = 1000;

interface PanelDeps {
  session: GameSession;
  manifest: GameManifest;
  mode: string;
  seed: string | undefined;
  logger: ReturnType<typeof createPanelLogger>;
}

const element = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
const onClick = (id: string, handler: () => void): void =>
  element(id).addEventListener('click', handler);

function showFps(): void {
  const label = element('fps');
  let frames = 0;
  let windowStart = performance.now();
  const tick = (now: number): void => {
    frames += 1;
    if (now - windowStart >= FPS_WINDOW_MS) {
      label.textContent = String(Math.round((frames * FPS_WINDOW_MS) / (now - windowStart)));
      frames = 0;
      windowStart = now;
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/** Wire the side panel: session controls, readouts, mode/seed display, crash + background simulation. */
export function bindPanel({ session, manifest, mode, seed, logger }: PanelDeps): void {
  element('game-name').textContent = manifest.name;
  element<HTMLSelectElement>('mode-select').append(
    ...manifest.modes.map((item) => new Option(item.name, item.id, false, item.id === mode)),
  );
  session.subscribe((snapshot) => {
    element('session-status').textContent = snapshot.state;
    element('session-score').textContent = String(snapshot.score);
  });
  onClick('btn-start', () => session.start({ resume: false }));
  onClick('btn-pause', () => session.pause());
  onClick('btn-resume', () => session.resume());
  onClick('btn-restart', () => session.restart());
  onClick('btn-sim-bg', () => {
    logger.line('Simulating background: session.pause()');
    session.pause();
  });
  onClick('btn-crash', () => {
    logger.line('Forcing a crash inside the next frame');
    requestAnimationFrame(() => {
      throw new Error('Forced crash from the dev harness');
    });
  });
  element<HTMLInputElement>('seed-input').value = seed ?? '';
  onClick('btn-apply', () => {
    const params = new URLSearchParams({ mode: element<HTMLSelectElement>('mode-select').value });
    const seedValue = element<HTMLInputElement>('seed-input').value.trim();
    if (seedValue) params.set('seed', seedValue);
    window.location.search = params.toString();
  });
  showFps();
}
