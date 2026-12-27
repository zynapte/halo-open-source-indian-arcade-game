import { describe, expect, it } from 'vitest';
import {
  EMPTY_PROGRESS,
  decide,
  hasProgress,
  needsChoice,
  type Progress,
} from '../src/cloud/merge';

const some = (over: Partial<Progress> = {}): Progress => ({
  xp: 400,
  runs: 5,
  coins: 120,
  earned: 300,
  ...over,
});

describe('needsChoice', () => {
  it('asks when both sides have different progress', () => {
    expect(needsChoice({ device: some(), account: some({ xp: 900 }), alreadyLinked: false })).toBe(
      true,
    );
    expect(needsChoice({ device: some(), account: some({ coins: 5 }), alreadyLinked: false })).toBe(
      true,
    );
  });

  it('does not ask for a new account, a new device, or identical progress', () => {
    expect(needsChoice({ device: some(), account: EMPTY_PROGRESS, alreadyLinked: false })).toBe(
      false,
    );
    expect(needsChoice({ device: EMPTY_PROGRESS, account: some(), alreadyLinked: false })).toBe(
      false,
    );
    expect(needsChoice({ device: some(), account: some(), alreadyLinked: false })).toBe(false);
  });

  it('never asks again once this device is linked to the account', () => {
    expect(needsChoice({ device: some(), account: some({ xp: 9 }), alreadyLinked: true })).toBe(
      false,
    );
  });

  it('counts XP, runs or coins ever earned as progress', () => {
    expect(hasProgress(EMPTY_PROGRESS)).toBe(false);
    expect(hasProgress({ ...EMPTY_PROGRESS, earned: 1 })).toBe(true);
    expect(hasProgress({ ...EMPTY_PROGRESS, runs: 1 })).toBe(true);
  });
});

describe('decide', () => {
  it('asks, takes the account, or just syncs', () => {
    expect(decide({ device: some(), account: some({ xp: 1 }), alreadyLinked: false })).toBe('ask');
    expect(decide({ device: EMPTY_PROGRESS, account: some(), alreadyLinked: false })).toBe(
      'account',
    );
    expect(decide({ device: some(), account: null, alreadyLinked: false })).toBe('sync');
    expect(decide({ device: some(), account: some({ xp: 1 }), alreadyLinked: true })).toBe('sync');
  });
});
