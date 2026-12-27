import {
  impactFeedback,
  notificationFeedback,
  selectionFeedback,
} from '@tauri-apps/plugin-haptics';
import type { HapticKind, HapticsService } from '@halo/game-sdk';

export function createTauriHaptics(getEnabled: () => boolean): HapticsService {
  return {
    play(kind: HapticKind): void {
      if (!getEnabled()) return;
      try {
        switch (kind) {
          case 'tap':
            void impactFeedback('light').catch(fallbackVibrate);
            break;
          case 'selection':
            void selectionFeedback().catch(fallbackVibrate);
            break;
          case 'success':
            void notificationFeedback('success').catch(fallbackVibrate);
            break;
          case 'warning':
            void notificationFeedback('warning').catch(fallbackVibrate);
            break;
          case 'error':
            void notificationFeedback('error').catch(fallbackVibrate);
            break;
          case 'heavy':
            void impactFeedback('heavy').catch(fallbackVibrate);
            break;
        }
      } catch {
        fallbackVibrate();
      }
    },
  };
}

function fallbackVibrate(): void {
  try {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(10);
    }
  } catch {
    // Ignore fallback errors
  }
}
