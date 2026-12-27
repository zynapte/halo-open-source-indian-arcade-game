import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { resolveTheme } from '../src/boot/theme';
import {
  DEFAULT_LOCALE,
  LOCALES,
  getDirection,
  isRtl,
  matchLocale,
  resolveLocale,
  translate,
  type Dictionary,
} from '../src/i18n/translate';

const dir = new URL('../src/i18n/locales/', import.meta.url);
const read = (path: string): Dictionary => JSON.parse(readFileSync(new URL(path, dir), 'utf8'));
const en = read('en.json');
const placeholders = (s: string): string[] => (s.match(/\{\w+\}/g) ?? []).sort();

describe('translate', () => {
  it('fills placeholders, falls back to English then to the key', () => {
    expect(translate({ a: 'x {n} y' }, en, 'a', { n: 3 })).toBe('x 3 y');
    expect(translate({}, { a: 'English' }, 'a')).toBe('English');
    expect(translate({}, {}, 'missing.key')).toBe('missing.key');
    expect(translate({ a: '{n}{n}' }, {}, 'a', { n: 1 })).toBe('11');
  });
});

describe('locale choice', () => {
  it('matches regional tags and rejects unknown languages', () => {
    expect(matchLocale('bn-BD')).toBe('bn');
    expect(matchLocale('hi-IN')).toBe('hi');
    expect(matchLocale('or-IN')).toBe('or');
    expect(matchLocale('od-IN')).toBe('or');
    expect(matchLocale('pa-IN')).toBe('pa');
    expect(matchLocale('fr-FR')).toBeNull();
  });

  it('follows the device list for "system" and ignores bad settings', () => {
    expect(resolveLocale('system', ['fr-FR', 'ta-IN', 'en'])).toBe('ta');
    expect(resolveLocale('system', ['fr-FR'])).toBe(DEFAULT_LOCALE);
    expect(resolveLocale('te', ['bn'])).toBe('te');
    expect(resolveLocale('xx', [])).toBe(DEFAULT_LOCALE);
  });

  it('resolves the theme from the setting and the device', () => {
    expect(resolveTheme('system', true)).toBe('light');
    expect(resolveTheme('system', false)).toBe('dark');
    expect(resolveTheme('dark', true)).toBe('dark');
    expect(resolveTheme('light', false)).toBe('light');
  });

  it('determines RTL direction for Urdu and LTR for other languages', () => {
    expect(isRtl('ur')).toBe(true);
    expect(getDirection('ur')).toBe('rtl');
    expect(isRtl('en')).toBe(false);
    expect(getDirection('en')).toBe('ltr');
    expect(isRtl('hi')).toBe(false);
    expect(getDirection('or')).toBe('ltr');
    expect(LOCALES.find((l) => l.code === 'ur')?.dir).toBe('rtl');
  });
});

describe('translation files', () => {
  const files: [string, Dictionary][] = readdirSync(dir)
    .filter((f) => f.endsWith('.json') && f !== 'en.json')
    .map((f) => [f.replace('.json', ''), read(f)]);

  it('lists exactly the languages that have files', () => {
    const listed = LOCALES.map((l) => l.code).sort();
    expect(listed).toEqual(['en', ...files.map(([c]) => c)].sort());
    expect(LOCALES.filter((l) => l.bundled).map((l) => l.code)).toEqual(['en', 'bn']);
  });

  it.each(files)(
    '%s has every English key with the same placeholders and no blanks',
    (_code, dict) => {
      expect(Object.keys(dict).sort()).toEqual(Object.keys(en).sort());
      for (const [key, value] of Object.entries(dict)) {
        expect(value.trim().length, key).toBeGreaterThan(0);
        expect(placeholders(value), key).toEqual(placeholders(en[key] ?? ''));
      }
    },
  );
});

describe('beta languages', () => {
  it('tags every language except English', async () => {
    const { LOCALES, isBetaLocale } = await import('../src/i18n');
    expect(isBetaLocale('en')).toBe(false);
    expect(LOCALES.filter((l) => l.code !== 'en').every((l) => isBetaLocale(l.code))).toBe(true);
  });
});
