import { invoke } from '@tauri-apps/api/core';

export class AppError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AppError';
  }
}

export async function call<T>(command: string, args?: Record<string, unknown>): Promise<T> {
  try {
    return await invoke<T>(command, args);
  } catch (e) {
    throw new AppError(typeof e === 'string' ? e : 'Unknown IPC error');
  }
}
