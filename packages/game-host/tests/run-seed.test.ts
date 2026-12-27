import { describe, expect, it } from 'vitest';
import { packSavedMode, unpackSavedMode } from '../src';

describe('saved mode packing', () => {
  it('keeps Standard plain and tags the other lives modes', () => {
    expect(packSavedMode('levels', 'standard')).toBe('levels');
    expect(packSavedMode('levels', 'hardcore')).toBe('levels~hardcore');
    expect(packSavedMode('levels', 'relaxed')).toBe('levels~relaxed');
  });
  it('round-trips and reads old saves as Standard', () => {
    expect(unpackSavedMode('levels~hardcore')).toEqual({
      mode: 'levels',
      livesMode: 'hardcore',
      revives: 0,
    });
    expect(unpackSavedMode('levels')).toEqual({
      mode: 'levels',
      livesMode: 'standard',
      revives: 0,
    });
    expect(unpackSavedMode('odd~thing')).toEqual({
      mode: 'odd~thing',
      livesMode: 'standard',
      revives: 0,
    });
  });
});

describe('saved revives', () => {
  it('keeps the count with the run and reads older saves as none', () => {
    expect(unpackSavedMode(packSavedMode('classic', 'hardcore', 1))).toEqual({
      mode: 'classic',
      livesMode: 'hardcore',
      revives: 1,
    });
    expect(unpackSavedMode('daily').revives).toBe(0);
  });
});
