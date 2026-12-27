const startsWithAny = (specifier, prefixes) => prefixes.some((p) => specifier.startsWith(p));

const isRelative = (specifier) => specifier.startsWith('.');

/** Name of the third-party package a bare specifier belongs to (`@a/b/c` -> `@a/b`, `x/y` -> `x`). */
export function packageName(specifier) {
  const parts = specifier.split('/');
  return specifier.startsWith('@') ? parts.slice(0, 2).join('/') : parts[0];
}

const GAME_BLOCKED = ['@halo/ui', '@halo/services', '@halo/game-host'];
const GAME_ALLOWED_HALO = ['@halo/game-sdk', '@halo/game-utils', 'vitest'];

function gameRule({ relPath, specifier, gameDeps }) {
  const gameId = relPath.split('/')[1];
  if (specifier.startsWith('@games/') && specifier !== `@games/${gameId}`) {
    return `Game '${gameId}' cannot import another game: '${specifier}'`;
  }
  if (startsWithAny(specifier, GAME_BLOCKED)) {
    return `Game '${gameId}' may only use '@halo/game-sdk' and '@halo/game-utils', not '${specifier}'`;
  }
  if (isRelative(specifier) || specifier.startsWith('@tauri-apps/')) return null;
  const name = packageName(specifier);
  const ok = GAME_ALLOWED_HALO.includes(name) || name === `@games/${gameId}` || gameDeps.has(name);
  return ok ? null : `Game '${gameId}' imports '${name}' which is not in its own package.json`;
}

const NO_RUNTIME_DEPS = ({ specifier, typeOnly }) =>
  isRelative(specifier) || typeOnly
    ? null
    : `Game SDK has no runtime imports, found '${specifier}'`;

const forbid =
  (label, prefixes) =>
  ({ specifier }) =>
    startsWithAny(specifier, prefixes) ? `Forbidden import in ${label}: '${specifier}'` : null;

/** Import rules: [applies-to predicate, checker returning a message or null]. */
export const RULES = [
  [(p) => p.startsWith('games/'), gameRule],
  [(p) => p.startsWith('packages/game-sdk/'), NO_RUNTIME_DEPS],
  [
    (p) => p.startsWith('packages/game-utils/'),
    forbid('game-utils', [
      '@tauri-apps/',
      'svelte',
      '@halo/ui',
      '@halo/services',
      '@halo/game-host',
      '@games/',
    ]),
  ],
  [
    (p) => p.startsWith('packages/game-host/'),
    forbid('game-host', ['@tauri-apps/', 'svelte', '@halo/ui', '@games/']),
  ],
  [(p) => p.startsWith('packages/ui/'), forbid('ui', ['@games/', '@halo/game-host'])],
  [
    (p) => !p.startsWith('packages/services/') && !p.startsWith('app/'),
    ({ specifier }) =>
      specifier.startsWith('@tauri-apps/')
        ? `@tauri-apps/* is only allowed in packages/services and app: '${specifier}'`
        : null,
  ],
];

/** Does an import escape the folder it lives in a game? (`../` that leaves games/<id>/). */
export function escapesGame(relPath, specifier, posix) {
  if (!isRelative(specifier)) return false;
  const gameRoot = relPath.split('/').slice(0, 2).join('/');
  const resolved = posix.normalize(posix.join(posix.dirname(relPath), specifier));
  return !(resolved === gameRoot || resolved.startsWith(`${gameRoot}/`));
}
