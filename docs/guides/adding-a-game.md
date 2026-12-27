# Adding a game

## 1. Scaffold
```bash
pnpm new:game my-game     # kebab-case, 3 to 32 characters, never changes later
pnpm install
```

This creates `games/my-game/` with a manifest, a stub `createGame()` and a test.

## 2. Register
Add the dependency to `app/package.json`:

```json
"@games/my-game": "workspace:*"
```

Add it to `app/src/registry.ts`:

```ts
import { manifest as myGame } from '@games/my-game/manifest';
// inside the registry array
{ manifest: myGame, load: () => import('@games/my-game') },
```

Run `pnpm install` again.

## 3. Build it
```bash
pnpm dev:game my-game
```

- Keep rules in `src/logic/` (no DOM, unit tested) and drawing in `src/view/`. `games/snake` is a good example.
- Implement the `Game` interface in `packages/game-sdk/src/game.ts`. `pause`, `resume` and `destroy` must be safe
  to call twice; `destroy` removes every listener, timer and element.
- Use `ctx.rng(seed)` for randomness so daily boards are the same for everyone.
- Use `ctx.input`, `ctx.audio`, `ctx.haptics` and `ctx.storage` instead of browser APIs.
- Keep content inside `ctx.safeArea()`. Games are always dark.
- Set `category` (`street`, `puzzle`, `maths`, `word`, `arcade` or `versus`): the home screen shelf.
- Set `tagline` (40 characters or fewer), `accent` and `icon` (a name from `packages/ui/src/icons.ts`).
  No emoji in the UI.
- Code limits (ESLint): 200 lines per file, 40 per function, complexity 10, 4 parameters.

## 4. Optional extras
- Cover art: `app/public/banners/<id>.svg` (and `banners/light/`), set as `coverImage`.
- Home screen order: `app/src/launcher/order.ts`.

## 5. Originality
Games must be your own work, with their own name, art, levels, audio and code. Do not copy another product's name or
assets. Record every bundled asset in the [asset register](assets.md), and credit the inspiration in the manifest
`credits` field.

## 6. Check
```bash
pnpm lint && pnpm typecheck && pnpm test && pnpm check:boundaries
```
