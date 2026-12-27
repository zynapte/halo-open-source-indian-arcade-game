const SNOOZE_KEY = 'halo.signInPromptUntil';
/** After "Not now" the prompt stays away for three days. */
export const SNOOZE_MS = 3 * 24 * 60 * 60 * 1000;

/** Ask a guest to sign in: only when sign-in works here, auth has finished loading, and it was not snoozed. */
export function shouldPrompt(input: {
  signedIn: boolean;
  authReady: boolean;
  providers: number;
  snoozedUntil: number;
  now: number;
  shownThisSession: boolean;
}): boolean {
  const { signedIn, authReady, providers, snoozedUntil, now, shownThisSession } = input;
  return !signedIn && authReady && providers > 0 && !shownThisSession && now >= snoozedUntil;
}

export function readSnooze(): number {
  try {
    return Number(localStorage.getItem(SNOOZE_KEY)) || 0;
  } catch {
    return 0;
  }
}

export function snooze(now: number): void {
  try {
    localStorage.setItem(SNOOZE_KEY, String(now + SNOOZE_MS));
  } catch {
    // storage unavailable: the prompt just shows once per launch
  }
}
