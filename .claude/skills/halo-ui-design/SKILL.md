---
name: halo-ui-design
description: Nukkad Arcade visual design rules. Use when building or restyling launcher screens, shared components, game overlays or game art.
---

# Nukkad Arcade UI and design

## Read first
- `packages/ui/src/tokens.css` and `global.css`: colours, spacing, radius, type, motion (source of truth)
- `packages/ui/src/components/`: reuse before writing a new component
- `docs/guides/languages-and-themes.md`: light and dark, translations
- `docs/guides/assets.md`: every asset needs a source and licence

## Style
- Premium flat: solid surfaces, no borders, no heavy shadows.
- Colour meaning: green = go or on, gold = coins and rewards, blue = neutral, red = destructive.
- Use tokens (`var(--color-*)`, `var(--space-*)`, `var(--radius-*)`, `var(--fill-1..3)`), not raw values.
- Fonts: `var(--font-display)` for titles, `var(--font-ui)` for text. Fonts are bundled; load nothing from a CDN.
- Screens work in light and dark. Games and their overlays stay dark.
- Icons: Lucide or `packages/ui/src/icons.ts`. No emoji. No heart, leaf or sparkle icons.
- Design for phones first: safe areas, thumb-sized targets, text that survives longer translations.

## Verify
Run `pnpm dev`, check a narrow phone width in both themes and in one non-English language.

## Reuse first
- Always use reusable components: `@halo/ui` (`Button`, `Modal`, `Sheet`, `OverlayCard`, `ChipRow`) before writing markup.
  When two screens need the same thing, move it to `packages/ui`.
