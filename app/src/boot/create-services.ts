import { createMockServices, createTauriServices, attachGlobalErrorLogging } from '@halo/services';
import type { AppServices } from '@halo/game-sdk';
import { generateNickname, randomAvatarId } from './nickname';

export type { AppServices };

const isTauri = (): boolean => typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;

/** Real services inside Tauri; in-memory mocks in a plain browser so `pnpm dev` still works. */
export async function createServices(): Promise<AppServices> {
  if (!isTauri()) {
    return createMockServices({ nickname: generateNickname(), avatar: randomAvatarId() });
  }
  const services = await createTauriServices({
    newNickname: generateNickname,
    newAvatar: randomAvatarId,
  });
  attachGlobalErrorLogging(services.logger);
  return services;
}
