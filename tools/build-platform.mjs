import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { checkBundleDir, mb } from './lib/bundle-check.mjs';
import { PLATFORMS } from './lib/platforms.mjs';

const names = Object.keys(PLATFORMS).join('|');
const USAGE = `Usage: pnpm build:platform <${names}> <game-id...> | --all [--mode <mode>] [--out <dir>] [--no-zip]

Builds each game for a hosting platform into <out>/<platform>/<game-id>/ (the bundle) and
<out>/<platform>/<game-id>.zip. Default <out> is release. --mode sets the mode the game launches
(default: the game's first offered mode).
Shortcuts: pnpm build:playable (youtube), pnpm build:telegram, pnpm build:facebook.`;

const args = process.argv.slice(2);
const flag = (name) => {
  const i = args.indexOf(name);
  return i === -1 ? '' : (args[i + 1] ?? '');
};
const FLAGS_WITH_VALUE = new Set(['--mode', '--out']);
const positional = args.filter(
  (a, i) => !a.startsWith('--') && !FLAGS_WITH_VALUE.has(args[i - 1] ?? ''),
);
const [platformName, ...ids] = positional;
const platform = PLATFORMS[platformName];

if (args.includes('--help')) {
  console.log(USAGE);
  process.exit(0);
}
if (!platform || (!args.includes('--all') && ids.length === 0)) {
  console.error(USAGE);
  process.exit(1);
}

const root = process.cwd();
const gamesDir = resolve(root, 'games');
const outDir = resolve(root, flag('--out') || 'release', platformName);
const mode = flag('--mode');
const zip = !args.includes('--no-zip');

const hasGame = (id) => existsSync(resolve(gamesDir, id, 'src/index.ts'));
const allGames = () =>
  readdirSync(gamesDir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && hasGame(d.name))
    .map((d) => d.name)
    .sort();

const targets = args.includes('--all') ? allGames() : ids;
const missing = targets.filter((id) => !hasGame(id));
if (missing.length > 0) {
  console.error(`No such game: ${missing.join(', ')}`);
  process.exit(1);
}
if (zip && spawnSync('zip', ['-v'], { stdio: 'ignore' }).error) {
  console.error('The "zip" command is required (or pass --no-zip).');
  process.exit(1);
}

function build(id) {
  const bundle = resolve(outDir, id);
  rmSync(bundle, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });
  const built = spawnSync('pnpm', ['--filter', platform.filter, 'build'], {
    stdio: ['ignore', 'ignore', 'inherit'],
    env: { ...process.env, GAME_ID: id, GAME_MODE: mode, OUT_DIR: bundle },
  });
  if (built.status !== 0) return { id, error: 'vite build failed' };

  const check = checkBundleDir(bundle, platform.rules);
  if (check.errors.length > 0) return { id, error: check.errors.join('; ') };

  const zipPath = resolve(outDir, `${id}.zip`);
  if (zip) {
    rmSync(zipPath, { force: true });
    // Zip the contents, not the folder, so index.html sits at the archive root.
    const packed = spawnSync('zip', ['-r', '-X', '-q', zipPath, '.'], { cwd: bundle });
    if (packed.status !== 0) return { id, error: 'zip failed' };
  }
  return { id, check, zipPath: zip ? zipPath : null };
}

const results = targets.map((id) => {
  console.log(`\n==> ${id} (${platform.label})`);
  const result = build(id);
  if (result.error) console.error(`    FAILED: ${result.error}`);
  else {
    console.log(`    ${result.check.files.length} files, ${mb(result.check.totalBytes)} MiB`);
    for (const w of result.check.warnings) console.warn(`    warning: ${w}`);
    if (result.zipPath) console.log(`    ${result.zipPath}`);
  }
  return result;
});

const failed = results.filter((r) => r.error);
console.log(
  `\n${results.length - failed.length}/${results.length} ${platform.label}s built into ${outDir}`,
);
if (failed.length > 0) {
  console.error(`Failed: ${failed.map((r) => r.id).join(', ')}`);
  process.exit(1);
}
console.log(`Next: ${platform.next}`);
