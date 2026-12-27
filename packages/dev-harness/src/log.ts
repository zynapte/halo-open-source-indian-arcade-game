import type { Logger } from '@halo/game-sdk';

/** Logger that appends to the harness side panel. */
export function createPanelLogger(target: HTMLElement): Logger & { line(text: string): void } {
  const line = (text: string): void => {
    const row = document.createElement('div');
    row.textContent = `[${new Date().toLocaleTimeString()}] ${text}`;
    target.appendChild(row);
    target.scrollTop = target.scrollHeight;
  };
  const at = (level: string) => (message: string, data?: unknown) =>
    line(`${level}: ${message}${data === undefined ? '' : ` ${String(data)}`}`);
  return { debug: at('debug'), info: at('info'), warn: at('warn'), error: at('error'), line };
}
