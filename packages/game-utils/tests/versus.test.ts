import { describe, expect, it } from 'vitest';
import { aiWinBonus, isSharedDeviceMode } from '../src/versus';

describe('versus rules', () => {
  it('treats pass and party modes as shared device', () => {
    expect(['pass2', 'pass4', 'party3'].every(isSharedDeviceMode)).toBe(true);
    expect(['ai-hard', 'daily', 'classic', 'streak'].some(isSharedDeviceMode)).toBe(false);
  });

  it('pays more for beating a stronger computer, with medium unchanged', () => {
    expect([aiWinBonus(100, 'easy'), aiWinBonus(100, 'medium'), aiWinBonus(100, 'hard')]).toEqual([
      50, 100, 200,
    ]);
  });
});
