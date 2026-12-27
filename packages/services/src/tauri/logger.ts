import { debug, error, info, warn } from '@tauri-apps/plugin-log';
import type { Logger } from '@halo/game-sdk';

type Sink = (message: string) => Promise<void>;

function format(message: string, data?: unknown): string {
  if (data === undefined) return message;
  const detail = data instanceof Error ? (data.stack ?? data.message) : safeStringify(data);
  return `${message} ${detail}`;
}

function safeStringify(data: unknown): string {
  try {
    return JSON.stringify(data);
  } catch {
    return String(data);
  }
}

function forward(sink: Sink, consoleFallback: (message: string) => void): Logger['info'] {
  return (message, data) => {
    const text = format(message, data);
    sink(text).catch(() => consoleFallback(text));
  };
}

/** Logger that writes to the rotating log file through `tauri-plugin-log`. */
export function createTauriLogger(): Logger {
  return {
    debug: forward(debug, console.debug),
    info: forward(info, console.info),
    warn: forward(warn, console.warn),
    error: forward(error, console.error),
  };
}

/** Forward uncaught errors and rejected promises to the logger. */
export function attachGlobalErrorLogging(logger: Logger): void {
  window.addEventListener('error', (event) =>
    logger.error('window.onerror', event.error ?? event.message),
  );
  window.addEventListener('unhandledrejection', (event) =>
    logger.error('unhandledrejection', event.reason),
  );
}
