import { describe, it, expect } from 'vitest';
import { isWord, getDictionarySize } from '../src/logic/dictionary';

describe('Word Drop - Dictionary', () => {
  it('loads dictionary with valid words', () => {
    expect(getDictionarySize()).toBeGreaterThan(50000);
  });

  it('validates common English words', () => {
    expect(isWord('CAT')).toBe(true);
    expect(isWord('cat')).toBe(true);
    expect(isWord('DROP')).toBe(true);
    expect(isWord('WORDS')).toBe(true);
    expect(isWord('ARCADE')).toBe(true);
  });

  it('validates added Indian cuisine, gaming and tech words', () => {
    expect(isWord('SAMOSA')).toBe(true);
    expect(isWord('IDLI')).toBe(true);
    expect(isWord('PANEER')).toBe(true);
    expect(isWord('KABADDI')).toBe(true);
    expect(isWord('GLITCH')).toBe(true);
    expect(isWord('PIXEL')).toBe(true);
  });

  it('rejects invalid or too short words', () => {
    expect(isWord('XY')).toBe(false);
    expect(isWord('ZZZZZ')).toBe(false);
    expect(isWord('')).toBe(false);
  });
});
