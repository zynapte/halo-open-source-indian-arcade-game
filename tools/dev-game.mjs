import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { spawn } from 'node:child_process';

const USAGE = 'Usage: pnpm dev:game <game-id> [--mode <mode>] [--seed <seed>]';

function readFlag(args, name) {
  const index = args.indexOf(name);
  return index === -1 ? '' : (args[index + 1] ?? '');
}

const args = process.argv.slice(2);
const gameId = args[0];
if (!gameId || gameId.startsWith('--')) {
  console.error(USAGE);
  process.exit(1);
}

const gamePath = resolve(process.cwd(), 'games', gameId);
if (!existsSync(gamePath)) {
  console.error(`Error: no game folder at ${gamePath}`);
  process.exit(1);
}

console.log(`Starting dev harness for "${gameId}" at http://localhost:3000 ...`);

const harness = spawn('pnpm', ['--filter', '@halo/dev-harness', 'dev'], {
  stdio: 'inherit',
  env: {
    ...process.env,
    GAME_ID: gameId,
    GAME_MODE: readFlag(args, '--mode'),
    GAME_SEED: readFlag(args, '--seed'),
  },
});

harness.on('exit', (code) => process.exit(code ?? 0));
