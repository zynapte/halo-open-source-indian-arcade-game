import type { RegistryEntry } from '../registry';

const isSoon = (item: RegistryEntry): boolean => item.manifest.status === 'coming-soon';

/**
 * The games people tend to like most, best first. This is what a new player sees on top; it is an editorial list
 * (no server tracks popularity), so edit it as you learn which games are played most (Analytics `game_start`).
 */
export const POPULAR: readonly string[] = [
  'carrom',
  'tetris',
  '2048',
  'letter-lock',
  'snake',
  'sweet-swap',
  'memory',
  'snake-ladder',
  'brick-breaker',
  'book-cricket',
  'word-drop',
  'prime-pop',
  'color-switch-dash',
  'sumfit',
  'crossmath',
  'opsmith',
  'stack-rhythm',
  'hangman',
  'bounce',
  'math-tetris',
  'kabaddi',
  'gilli-danda',
  'kancha',
  'chain-reaction',
  'chain-battle',
  'prime-ninja',
  'quick-min',
];

export interface OrderInput {
  /** Game ids from the remote list (Remote Config), best first, or null when it is off. */
  remote: string[] | null;
  /** How many runs the player has played of each game. */
  plays: (id: string) => number;
}

/**
 * Home screen order, most popular first. Games that are not out yet always go last. Then: the remote list (when on),
 * the games this player plays most, and finally the built-in popular list (so a new player sees the popular games
 * first and everything else follows in a steady order).
 */
export function orderGames(games: RegistryEntry[], input: OrderInput): RegistryEntry[] {
  const place = new Map((input.remote ?? []).map((id, index) => [id, index]));
  const slot = (item: RegistryEntry): number => place.get(item.manifest.id) ?? place.size;
  const fame = (item: RegistryEntry): number => {
    const at = POPULAR.indexOf(item.manifest.id);
    return at < 0 ? POPULAR.length : at;
  };
  return [...games].sort(
    (a, b) =>
      Number(isSoon(a)) - Number(isSoon(b)) ||
      slot(a) - slot(b) ||
      input.plays(b.manifest.id) - input.plays(a.manifest.id) ||
      fame(a) - fame(b),
  );
}

/** Games with a Daily mode that are not offered as the home screen's daily challenge. */
export const NOT_FEATURED_DAILY: readonly string[] = [
  'brick-breaker',
  'carrom',
  'chain-battle',
  'tic-tac-toe',
];

/** How many games the "Popular" tab shows. */
export const POPULAR_COUNT = 6;
