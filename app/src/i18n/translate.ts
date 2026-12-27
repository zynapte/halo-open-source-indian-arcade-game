/** Pure translation helpers: no Svelte, no I/O, so they are easy to test. */

export type Dictionary = Record<string, string>;

export interface LocaleInfo {
  code: string;
  /** English name, for logs and docs. */
  name: string;
  /** Name in its own script, shown in the language picker. */
  native: string;
  /** True when the strings ship inside the app; false when delivered as an on-demand pack. */
  bundled: boolean;
  /** Writing direction ('ltr' or 'rtl'). Defaults to 'ltr'. */
  dir?: 'ltr' | 'rtl';
}

/** Every language Nukkad Arcade knows about. English and Bengali ship in the app; the rest are on-demand packs. */
export const LOCALES: readonly LocaleInfo[] = [
  { code: 'en', name: 'English', native: 'English', bundled: true, dir: 'ltr' },
  { code: 'bn', name: 'Bengali', native: 'বাংলা', bundled: true, dir: 'ltr' },
  { code: 'hi', name: 'Hindi', native: 'हिन्दी', bundled: false, dir: 'ltr' },
  { code: 'or', name: 'Odia', native: 'ଓଡ଼ିଆ', bundled: false, dir: 'ltr' },
  { code: 'pa', name: 'Punjabi', native: 'ਪੰਜਾਬੀ', bundled: false, dir: 'ltr' },
  { code: 'as', name: 'Assamese', native: 'অসমীয়া', bundled: false, dir: 'ltr' },
  { code: 'ta', name: 'Tamil', native: 'தமிழ்', bundled: false, dir: 'ltr' },
  { code: 'te', name: 'Telugu', native: 'తెలుగు', bundled: false, dir: 'ltr' },
  { code: 'kn', name: 'Kannada', native: 'ಕನ್ನಡ', bundled: false, dir: 'ltr' },
  { code: 'ml', name: 'Malayalam', native: 'മലയാളം', bundled: false, dir: 'ltr' },
  { code: 'mr', name: 'Marathi', native: 'मराठी', bundled: false, dir: 'ltr' },
  { code: 'gu', name: 'Gujarati', native: 'ગુજરાતી', bundled: false, dir: 'ltr' },
  { code: 'ur', name: 'Urdu', native: 'اردو', bundled: false, dir: 'rtl' },
];

export const DEFAULT_LOCALE = 'en';

/** Every language except English is a beta translation: the picker tags it so players know it may have rough spots. */
export const isBetaLocale = (code: string): boolean => code !== DEFAULT_LOCALE;
export const SYSTEM_LOCALE = 'system';

export const RTL_LOCALES = new Set(['ur']);

/** Returns true if the language is written Right-to-Left (e.g. Urdu). */
export function isRtl(code: string): boolean {
  return RTL_LOCALES.has(code);
}

/** Get the writing direction ('ltr' | 'rtl') for a language code. */
export function getDirection(code: string): 'ltr' | 'rtl' {
  return isRtl(code) ? 'rtl' : 'ltr';
}

const ALIASES: Record<string, string> = {
  od: 'or',
};

const known = (code: string): boolean => LOCALES.some((l) => l.code === code);

/** Map a BCP-47 tag such as "bn-BD" or "or-IN" to one of our locales, or null. */
export function matchLocale(tag: string): string | null {
  const base = tag.toLowerCase().split('-')[0] ?? '';
  const resolved = ALIASES[base] ?? base;
  return known(resolved) ? resolved : null;
}

/** The locale to use for a setting value: a code, or "system" to follow the device's language list. */
export function resolveLocale(setting: string, deviceLanguages: readonly string[]): string {
  if (setting !== SYSTEM_LOCALE) return known(setting) ? setting : DEFAULT_LOCALE;
  for (const tag of deviceLanguages) {
    const match = matchLocale(tag);
    if (match) return match;
  }
  return DEFAULT_LOCALE;
}

/** Look up `key`, falling back to English and then to the key itself; fill in `{name}` placeholders. */
export function translate(
  dict: Dictionary,
  fallback: Dictionary,
  key: string,
  vars?: Record<string, string | number>,
): string {
  let value = dict[key] ?? fallback[key] ?? key;
  if (vars) {
    for (const [name, replacement] of Object.entries(vars)) {
      value = value.split(`{${name}}`).join(String(replacement));
    }
  }
  return value;
}
