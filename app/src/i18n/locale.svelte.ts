import en from './locales/en.json';
import bn from './locales/bn.json';
import {
  DEFAULT_LOCALE,
  getDirection,
  isRtl,
  resolveLocale,
  translate,
  type Dictionary,
} from './translate';

const english: Dictionary = en;

/**
 * Where on-demand language packs come from. Today they are lazy chunks bundled with the app (so
 * they cost nothing until used); a Play Asset Delivery source can replace `load` later without
 * touching anything else. See docs/guides/languages-and-themes.md.
 */
export interface PackSource {
  has(code: string): boolean;
  load(code: string): Promise<Dictionary>;
}

const localPacks = import.meta.glob<{ default: Dictionary }>([
  './locales/*.json',
  '!./locales/en.json',
  '!./locales/bn.json',
]);

const localSource: PackSource = {
  has: (code) => `./locales/${code}.json` in localPacks,
  async load(code) {
    const loader = localPacks[`./locales/${code}.json`];
    if (!loader) throw new Error(`no language pack for "${code}"`);
    return (await loader()).default;
  },
};

let source: PackSource = localSource;
let dict = $state.raw<Dictionary>(english);
let code = $state(DEFAULT_LOCALE);
let direction = $state<'ltr' | 'rtl'>('ltr');
const cache = new Map<string, Dictionary>([
  ['en', english],
  ['bn', bn],
]);

/** Translate a key in the current language (reactive: templates update when the language changes). */
export function t(key: string, vars?: Record<string, string | number>): string {
  const text = translate(dict, english, key, vars);
  if (import.meta.env.DEV && text === key)
    console.warn(`[i18n] Missing translation for key: "${key}"`);
  return text;
}

export const currentLocale = (): string => code;
export const isRtlLocale = (): boolean => isRtl(code);
export const currentDirection = (): 'ltr' | 'rtl' => direction;

export function setPackSource(next: PackSource): void {
  source = next;
}

/** Switch language. `setting` is a locale code or "system". Falls back to English if a pack cannot load. */
export async function setLocale(setting: string): Promise<string> {
  const target = resolveLocale(
    setting,
    typeof navigator === 'undefined' ? [] : navigator.languages,
  );
  if (target === code) return code;
  let next = cache.get(target);
  if (!next && source.has(target)) {
    try {
      next = await source.load(target);
      cache.set(target, next);
    } catch {
      next = undefined;
    }
  }
  dict = next ?? english;
  code = next ? target : DEFAULT_LOCALE;
  direction = getDirection(code);
  if (typeof document !== 'undefined') {
    document.documentElement.lang = code;
    document.documentElement.dir = direction;
    document.documentElement.setAttribute('data-dir', direction);
  }
  return code;
}
