import { describe, expect, it } from 'vitest';
import { SNOOZE_MS, shouldPrompt } from '../src/cloud/prompt';

const base = {
  signedIn: false,
  authReady: true,
  providers: 1,
  snoozedUntil: 0,
  now: 1_000_000,
  shownThisSession: false,
};

describe('shouldPrompt', () => {
  it('asks a guest when sign-in is available', () => {
    expect(shouldPrompt(base)).toBe(true);
  });

  it('never asks a signed-in player, or before auth has answered', () => {
    expect(shouldPrompt({ ...base, signedIn: true })).toBe(false);
    expect(shouldPrompt({ ...base, authReady: false })).toBe(false);
  });

  it('stays quiet when sign-in is not available here, was shown already, or is snoozed', () => {
    expect(shouldPrompt({ ...base, providers: 0 })).toBe(false);
    expect(shouldPrompt({ ...base, shownThisSession: true })).toBe(false);
    expect(shouldPrompt({ ...base, snoozedUntil: base.now + SNOOZE_MS })).toBe(false);
    expect(shouldPrompt({ ...base, snoozedUntil: base.now })).toBe(true);
  });
});
