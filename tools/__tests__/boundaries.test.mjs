import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { extractImports } from '../lib/imports.mjs';
import { checkTree } from '../lib/scan.mjs';

const roots = [];
afterEach(() => roots.splice(0).forEach((dir) => rmSync(dir, { recursive: true, force: true })));

/** Build a throw-away repo tree from `{ 'relative/path': 'file contents' }`. */
function tree(files) {
  const root = mkdtempSync(join(tmpdir(), 'halo-boundaries-'));
  roots.push(root);
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), content);
  }
  return root;
}

const gamePackage = (id, extra = {}) =>
  JSON.stringify({
    name: `@games/${id}`,
    exports: { '.': './src/index.ts', './manifest': './src/manifest.ts' },
    ...extra,
  });

const goodGame = (id) => ({
  [`games/${id}/package.json`]: gamePackage(id),
  [`games/${id}/src/index.ts`]:
    "import type { Game } from '@halo/game-sdk';\nimport { x } from './x';\n",
});

const violationsFor = (files) => checkTree(tree(files)).violations;

describe('extractImports', () => {
  it('finds static, dynamic, re-export and require specifiers with line numbers', () => {
    const found = extractImports(
      "import a from 'a';\nexport * from 'b';\nconst c = await import('c');\nconst d = require('d');\nimport type { T } from 't';",
    );
    expect(found.map((f) => f.specifier)).toEqual(['a', 'b', 'c', 'd', 't']);
    expect(found.map((f) => f.line)).toEqual([1, 2, 3, 4, 5]);
    expect(found[4].typeOnly).toBe(true);
  });
});

describe('check-boundaries', () => {
  it('passes a clean tree', () => {
    expect(violationsFor({ ...goodGame('alpha'), ...goodGame('beta') })).toEqual([]);
  });

  it('fails when a game imports another game', () => {
    const files = {
      ...goodGame('alpha'),
      'games/alpha/src/bad.ts': "import { x } from '@games/beta';",
    };
    expect(violationsFor(files)[0]).toMatch(/games\/alpha\/src\/bad\.ts:1: .*another game/);
  });

  it('fails when a game imports the shell, Tauri or UI packages', () => {
    const files = {
      ...goodGame('alpha'),
      'games/alpha/src/a.ts': "import '@tauri-apps/api/core';",
      'games/alpha/src/b.ts': "import { Button } from '@halo/ui';",
      'games/alpha/src/c.ts': "import { s } from '@halo/services';",
    };
    expect(violationsFor(files)).toHaveLength(3);
  });

  it('fails when a relative import escapes the game folder', () => {
    const files = {
      ...goodGame('alpha'),
      'games/alpha/src/bad.ts': "import x from '../../beta/src/x';",
    };
    expect(violationsFor(files).join('\n')).toMatch(/escapes the game folder/);
  });

  it('fails on a third-party import missing from the game’s package.json', () => {
    const files = {
      ...goodGame('alpha'),
      'games/alpha/src/bad.ts': "import { Application } from 'pixi.js';",
    };
    expect(violationsFor(files).join('\n')).toMatch(/not in its own package\.json/);
  });

  it('allows a third-party import the game declares', () => {
    const files = {
      'games/alpha/package.json': gamePackage('alpha', { dependencies: { 'pixi.js': '^8' } }),
      'games/alpha/src/index.ts': "import { Application } from 'pixi.js';",
    };
    expect(violationsFor(files)).toEqual([]);
  });

  it('fails when a game package.json lacks the required exports', () => {
    const files = {
      'games/alpha/package.json': JSON.stringify({
        name: '@games/alpha',
        exports: { '.': './x.ts' },
      }),
    };
    expect(violationsFor(files)[0]).toMatch(/missing exports\["\.\/manifest"\]/);
  });

  it('fails when game-sdk has a runtime import but allows type-only ones', () => {
    const files = {
      'packages/game-sdk/src/a.ts': "import { v4 } from 'uuid';",
      'packages/game-sdk/src/b.ts': "import type { T } from 'uuid';",
      'packages/game-sdk/src/c.ts': "export * from './a';",
    };
    const found = violationsFor(files);
    expect(found).toHaveLength(1);
    expect(found[0]).toMatch(/game-sdk\/src\/a\.ts/);
  });

  it.each([
    ['packages/game-utils/src/a.ts', "import 'svelte';"],
    ['packages/game-utils/src/a.ts', "import '@halo/services';"],
    ['packages/game-host/src/a.ts', "import '@halo/ui';"],
    ['packages/game-host/src/a.ts', "import '@tauri-apps/api/core';"],
    ['packages/ui/src/a.ts', "import '@games/alpha';"],
    ['packages/ui/src/a.ts', "import '@halo/game-host';"],
    ['tools/a.ts', "import '@tauri-apps/api/core';"],
  ])('fails %s importing: %s', (path, source) => {
    expect(violationsFor({ [path]: source }).length).toBeGreaterThan(0);
  });

  it('allows Tauri APIs only in packages/services and app', () => {
    const files = {
      'packages/services/src/a.ts': "import '@tauri-apps/api/core';",
      'app/src/a.ts': "import '@tauri-apps/api/core';",
    };
    expect(violationsFor(files)).toEqual([]);
  });
});
