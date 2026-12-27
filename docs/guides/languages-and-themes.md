# Languages and themes

## Theme

`settings.theme` is `system` (default), `dark` or `light`. `app/src/boot/apply-settings.ts` writes
`data-theme` on `<html>`; `system` follows `prefers-color-scheme`. Colours come from tokens in
`packages/ui/src/tokens.css` (`:root, [data-theme='dark']` and `[data-theme='light']`). Use
`var(--fill-1..3)` for translucent surfaces instead of `rgba(255,255,255,...)`.

Games always stay dark: `GameScreen` sets `data-theme="dark"` on its root so the game and its
pause / game-over overlays keep the dark look in light mode.

## Languages

| Code | Language | Delivery |
| --- | --- | --- |
| en | English | bundled (source of truth: `app/src/i18n/locales/en.json`) |
| bn | Bengali | bundled (`app/src/i18n/locales/bn.json`) |
| hi, ta, te, kn, ml, mr, gu, or, pa, as, ur | Hindi, Tamil, Telugu, Kannada, Malayalam, Marathi, Gujarati, Odia, Punjabi, Assamese, Urdu (right to left) | on-demand pack (`app/src/i18n/locales/<code>.json`) |

`settings.language` is a locale code or `system` (follow the device language list, fall back to
English). `t(key, vars)` is reactive; a missing key falls back to English, then to the key.

### On-demand packs and Play delivery

`app/src/i18n/locale.svelte.ts` loads packs through a `PackSource` (`has(code)`, `load(code)`).
Today the source is a local lazy import, so packs are separate JS chunks that cost nothing until
the player picks that language. To have Google Play deliver packs instead:

1. Move `locales/*.json` (or non-bundled packs) into a Play Asset Delivery on-demand asset pack (one pack per language, or
   one `languages` pack).
2. Implement a `PackSource` that asks Play to fetch the pack, then reads the JSON, and register it
   with `setPackSource(...)` at boot.
3. Keep `LOCALES` in `translate.ts` in sync; `has()` should report packs that are available.

### Adding a language

1. Copy `locales/en.json` to `locales/<code>.json` and translate the values. Keep `{placeholders}` exactly.
2. Add the language to `LOCALES` in `translate.ts` (`bundled: false`).
3. `pnpm --filter app test` checks that every file has all keys and matching placeholders.

Machine-quality first pass: the Bengali, Hindi, Tamil, Telugu, Kannada, Malayalam, Marathi and
Gujarati, Odia, Punjabi, Assamese and Urdu files should get a native-speaker review before release. Fonts: Fredoka (titles) has no
Indic glyphs, so Indic titles fall back to the system font.
