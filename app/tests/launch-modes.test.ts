import { offeredModes, type GameManifest } from '@halo/game-sdk';
import { describe, expect, it } from 'vitest';
import { registry } from '../src/registry';

const base = {
  id: 'x',
  name: 'X',
  tagline: '',
  version: '1',
  sdkVersion: '1',
  icon: 'a',
  accent: '#fff',
  scoring: { direction: 'higher', unit: 'pts', format: 'int' },
  tier: 'free',
  status: 'live',
  modes: [
    { id: 'a', name: 'A' },
    { id: 'b', name: 'B' },
    { id: 'c', name: 'C' },
  ],
} as GameManifest;

describe('offeredModes', () => {
  it('shows every mode unless the game sets a launch list, keeping the manifest order', () => {
    expect(offeredModes(base).map((m) => m.id)).toEqual(['a', 'b', 'c']);
    expect(offeredModes({ ...base, launchModes: ['c', 'a'] }).map((m) => m.id)).toEqual(['a', 'c']);
  });

  it('falls back to all modes for an empty or unknown list', () => {
    expect(offeredModes({ ...base, launchModes: [] })).toHaveLength(3);
    expect(offeredModes({ ...base, launchModes: ['zzz'] })).toHaveLength(3);
  });
});

describe('launch simplification', () => {
  it('no live game offers more than three modes, and every launch mode exists', () => {
    for (const { manifest } of registry) {
      const ids = manifest.modes.map((m) => m.id);
      for (const id of manifest.launchModes ?? []) expect(ids).toContain(id);
      if (manifest.status === 'live') expect(offeredModes(manifest).length).toBeLessThanOrEqual(3);
    }
  });
});
