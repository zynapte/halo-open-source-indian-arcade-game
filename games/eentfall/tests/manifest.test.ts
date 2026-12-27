import { describe, expect, it } from 'vitest';
import { manifest } from '../src/manifest';

describe('Eentfall manifest', () => {
  it('declares the three modes and higher-is-better scoring', () => {
    expect(manifest.id).toBe('tetris');
    expect(manifest.modes.map((m) => m.id)).toEqual(['marathon', 'sprint', 'daily']);
    expect(manifest.scoring.direction).toBe('higher');
  });
});
