import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { posix, relative, resolve } from 'node:path';
import { extractImports } from './imports.mjs';
import { RULES, escapesGame } from './rules.mjs';

const SKIP_DIRS = new Set([
  'node_modules',
  'dist',
  'target',
  '.git',
  '.pnpm-store',
  'gen',
  'fixtures',
]);
const SOURCE = /\.(ts|js|mjs|svelte)$/;

function walk(dir, files = []) {
  for (const name of readdirSync(dir)) {
    if (SKIP_DIRS.has(name)) continue;
    const full = resolve(dir, name);
    if (statSync(full).isDirectory()) walk(full, files);
    else if (SOURCE.test(name)) files.push(full);
  }
  return files;
}

function readJson(path) {
  return existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : null;
}

function gameDependencies(rootDir, relPath) {
  const pkg = readJson(resolve(rootDir, ...relPath.split('/').slice(0, 2), 'package.json'));
  return new Set(Object.keys({ ...pkg?.dependencies, ...pkg?.devDependencies }));
}

function checkImport(rootDir, relPath, imported, gameDeps) {
  const context = { relPath, ...imported, gameDeps };
  const messages = RULES.filter(([applies]) => applies(relPath))
    .map(([, check]) => check(context))
    .filter(Boolean);
  if (relPath.startsWith('games/') && escapesGame(relPath, imported.specifier, posix)) {
    messages.push(`Relative import escapes the game folder: '${imported.specifier}'`);
  }
  return messages.map((message) => `${relPath}:${imported.line}: ${message}`);
}

function checkGameManifests(rootDir) {
  const gamesDir = resolve(rootDir, 'games');
  if (!existsSync(gamesDir)) return [];
  return readdirSync(gamesDir)
    .filter((id) => existsSync(resolve(gamesDir, id, 'package.json')))
    .flatMap((id) => {
      const exportsMap = readJson(resolve(gamesDir, id, 'package.json'))?.exports ?? {};
      return ['.', './manifest']
        .filter((key) => !exportsMap[key])
        .map((key) => `games/${id}/package.json: missing exports["${key}"]`);
    });
}

/** Scan a repo tree and return every boundary violation as `file:line: message`. */
export function checkTree(rootDir) {
  const files = walk(rootDir);
  const violations = checkGameManifests(rootDir);
  const depsCache = new Map();
  for (const file of files) {
    const relPath = relative(rootDir, file).split('\\').join('/');
    const isGame = relPath.startsWith('games/');
    const gameKey = isGame ? relPath.split('/')[1] : '';
    if (isGame && !depsCache.has(gameKey))
      depsCache.set(gameKey, gameDependencies(rootDir, relPath));
    const gameDeps = depsCache.get(gameKey) ?? new Set();
    for (const imported of extractImports(readFileSync(file, 'utf8'))) {
      violations.push(...checkImport(rootDir, relPath, imported, gameDeps));
    }
  }
  return { violations, scanned: files.length };
}
