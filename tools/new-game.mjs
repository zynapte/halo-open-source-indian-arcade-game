import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const gameId = process.argv[2];
if (!gameId || !/^[a-z0-9-]{3,32}$/.test(gameId)) {
  console.error('Usage: pnpm new:game <kebab-case-game-id>');
  process.exit(1);
}

const targetDir = resolve(process.cwd(), 'games', gameId);
if (existsSync(targetDir)) {
  console.error(`Error: Game directory already exists: ${targetDir}`);
  process.exit(1);
}

console.log(`Scaffolding new game: ${gameId}...`);
mkdirSync(resolve(targetDir, 'src/logic'), { recursive: true });
mkdirSync(resolve(targetDir, 'src/view'), { recursive: true });
mkdirSync(resolve(targetDir, 'assets'), { recursive: true });
mkdirSync(resolve(targetDir, 'tests'), { recursive: true });

// package.json
writeFileSync(
  resolve(targetDir, 'package.json'),
  JSON.stringify(
    {
      name: `@games/${gameId}`,
      version: '0.1.0',
      private: true,
      type: 'module',
      exports: {
        '.': './src/index.ts',
        './manifest': './src/manifest.ts',
      },
      scripts: {
        typecheck: 'tsc --noEmit',
        test: 'vitest run',
      },
      dependencies: {
        '@halo/game-sdk': 'workspace:*',
        '@halo/game-utils': 'workspace:*',
      },
    },
    null,
    2,
  ) + '\n',
);

// tsconfig.json
writeFileSync(
  resolve(targetDir, 'tsconfig.json'),
  JSON.stringify(
    {
      extends: '../../tsconfig.base.json',
      include: ['src/**/*', 'tests/**/*'],
    },
    null,
    2,
  ).replace(/\[\s+("src\/\*\*\/\*"),\s+("tests\/\*\*\/\*")\s+\]/, '[$1, $2]') + '\n',
);

// README.md
writeFileSync(
  resolve(targetDir, 'README.md'),
  `# @games/${gameId}\n\nGame module for Nukkad Arcade.\n\n## Scripts\n- \`pnpm typecheck\`: Run TypeScript type checking\n- \`pnpm test\`: Run unit tests\n`,
);

// manifest.ts
writeFileSync(
  resolve(targetDir, 'src/manifest.ts'),
  `import type { GameManifest } from '@halo/game-sdk';

export const manifest: GameManifest = {
  id: '${gameId}',
  name: '${gameId
    .split('-')
    .map((s) => s[0].toUpperCase() + s.slice(1))
    .join(' ')}',
  category: 'arcade',
  tagline: 'Exciting mini arcade game',
  version: '0.1.0',
  sdkVersion: '^0.1.0',
  icon: 'game',
  accent: '#7C5CFF',
  scoring: { direction: 'higher', unit: 'pts', format: 'int' },
  modes: [{ id: 'normal', name: 'Normal' }],
  tier: 'free',
  status: 'live',
};
`,
);

// config.ts
writeFileSync(
  resolve(targetDir, 'src/config.ts'),
  `export const CONFIG = {
  speed: 100,
};
`,
);

// index.ts
writeFileSync(
  resolve(targetDir, 'src/index.ts'),
  `import type { Game, GameContext, StartOptions } from '@halo/game-sdk';
import { manifest } from './manifest';

export { manifest };

export function createGame(): Game {
  let root: HTMLElement | undefined;

  return {
    async mount(context: GameContext): Promise<void> {
      root = context.root;
    },
    start(_opts: StartOptions): void {
      if (root) root.textContent = manifest.name;
    },
    pause(): void {},
    resume(): void {},
    restart(_opts: { seed: string }): void {},
    destroy(): void {
      root?.replaceChildren();
    },
  };
}
`,
);

// tests stub
writeFileSync(
  resolve(targetDir, 'tests/game.test.ts'),
  `import { describe, it, expect } from 'vitest';
import { manifest } from '../src/manifest';

describe('${gameId}', () => {
  it('has valid manifest', () => {
    expect(manifest.id).toBe('${gameId}');
  });
});
`,
);

console.log(`Successfully scaffolded games/${gameId}!`);
console.log(`\nNext steps (see docs/guides/adding-a-game.md):`);
console.log(`1. Add dependency to app/package.json: "@games/${gameId}": "workspace:*"`);
console.log(`2. Run pnpm install`);
console.log(`3. Register in app/src/registry.ts:`);
console.log(
  `   import { manifest as ${gameId.replace(/-/g, '_')} } from '@games/${gameId}/manifest';`,
);
console.log(
  `   { manifest: ${gameId.replace(/-/g, '_')}, load: () => import('@games/${gameId}') }`,
);
