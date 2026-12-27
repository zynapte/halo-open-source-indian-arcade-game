#!/usr/bin/env node
/**
 * Renders every logo/icon asset from the one committed source, `app-icon.svg`.
 *
 *   pnpm icons            # regenerate everything
 *
 * Outputs (all git-ignored):
 *   src-tauri/icons/**                      desktop, iOS and Android launcher icons (via `tauri icon`)
 *   src-tauri/gen/android/.../res/mipmap-*  Android launcher icons
 *   app/public/halo-logo.svg, favicon.ico   in-app logo and browser favicon
 *   docs/store/**\/icon-*                    Play Store / App Store icons
 *
 * Needs Chrome or Chromium (set CHROME_PATH to override) for rasterising, and `pnpm install` for the tauri CLI.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE = join(ROOT, 'app-icon.svg');
// The artwork is wrapped in a squircle-clipped group. Its backdrop is everything from the start of that group up to
// the last full-canvas <rect> (gradient washes and glows); the faint edge outline, if any, is dropped from every variant.
const CLIP_GROUP = /<g clip-path="url\(#squircleClip\)">/;
const FULL_RECT = /<rect width="(\d+)" height="\1"[^>]*\/>/g;
const EDGE_OUTLINE = /<path d="M 142 0 H 370[^>]*fill="none"[^>]*\/>/;

/** Split the SVG into its backdrop and artwork. */
function splitLayers(svg) {
  const open = CLIP_GROUP.exec(svg);
  if (!open)
    throw new Error('app-icon.svg must wrap its artwork in <g clip-path="url(#squircleClip)">');
  const start = open.index + open[0].length;
  const rects = [...svg.matchAll(FULL_RECT)].filter((m) => m.index >= start);
  if (rects.length === 0)
    throw new Error('app-icon.svg needs a full-canvas <rect> backdrop inside the clipped group');
  const last = rects[rects.length - 1];
  const end = last.index + last[0].length;
  return { head: svg.slice(0, start), backdrop: svg.slice(start, end), art: svg.slice(end) };
}

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    'google-chrome',
    'google-chrome-stable',
    'chromium',
    'chromium-browser',
    'chrome',
  ].filter(Boolean);
  for (const c of candidates) {
    if (c.includes('/') ? existsSync(c) : spawnSync(c, ['--version']).status === 0) return c;
  }
  throw new Error('Chrome/Chromium not found. Install it or set CHROME_PATH.');
}

const chrome = findChrome();
const work = mkdtempSync(join(tmpdir(), 'halo-icons-'));
const source = readFileSync(SOURCE, 'utf8');
splitLayers(source);

/** Rasterise an SVG string to a square PNG, optionally with a transparent background. */
function render(svg, size, outFile, transparent) {
  const svgFile = join(work, `${Math.random().toString(36).slice(2)}.svg`);
  const html = svgFile.replace(/\.svg$/, '.html');
  writeFileSync(svgFile, svg);
  writeFileSync(
    html,
    `<body style="margin:0;background:transparent"><img src="file://${svgFile}" width="${size}" height="${size}" style="display:block"></body>`,
  );
  const args = [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--force-device-scale-factor=1',
    '--hide-scrollbars',
    `--window-size=${size},${size}`,
    `--screenshot=${outFile}`,
  ];
  if (transparent) args.push('--default-background-color=00000000');
  const r = spawnSync(chrome, [...args, `file://${html}`], { stdio: 'ignore' });
  if (r.status !== 0 || !existsSync(outFile)) throw new Error(`Chrome failed to render ${outFile}`);
}

function write(file, data) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, data);
  console.log('  ' + file.replace(ROOT + '/', ''));
}

/** ICO container holding PNG frames (what browsers and Windows both accept). */
function ico(frames) {
  const head = Buffer.alloc(6 + frames.length * 16);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(frames.length, 4);
  let offset = head.length;
  frames.forEach(({ size, png }, i) => {
    const e = 6 + i * 16;
    head[e] = size >= 256 ? 0 : size;
    head[e + 1] = size >= 256 ? 0 : size;
    head.writeUInt16LE(1, e + 4);
    head.writeUInt16LE(32, e + 6);
    head.writeUInt32LE(png.length, e + 8);
    head.writeUInt32LE(offset, e + 12);
    offset += png.length;
  });
  return Buffer.concat([head, ...frames.map((f) => f.png)]);
}

try {
  const { head, backdrop, art: artBody } = splitLayers(source);
  const bgColor = source.match(/stop-color="(#[0-9A-Fa-f]{3,8})"/)?.[1] ?? '#000000';
  const unclip = (svg) => svg.replace(CLIP_GROUP, '<g>').replace(EDGE_OUTLINE, '');
  // Full-bleed square (platforms apply their own mask), the artwork alone, and the backdrop alone.
  const full = unclip(source);
  const art = unclip(head + artBody);
  const bgOnly = unclip(head + backdrop + '</g></svg>');
  // The artwork's own rounded-corner version, for in-app use and the favicon.
  const rounded = source;

  console.log('Rendering from app-icon.svg');
  const main = join(work, 'app-icon.png');
  const fg = join(work, 'app-icon-fg.png');
  const bg = join(work, 'app-icon-bg.png');
  render(full, 1024, main, false);
  render(art, 1024, fg, true);
  render(bgOnly, 1024, bg, false);

  writeFileSync(
    join(work, 'app-icon.json'),
    JSON.stringify({
      default: 'app-icon.png',
      bg_color: bgColor,
      android_bg: 'app-icon-bg.png',
      android_fg: 'app-icon-fg.png',
      android_fg_scale: 52,
    }),
  );
  const tauri = spawnSync(
    'pnpm',
    [
      'exec',
      'tauri',
      'icon',
      join(work, 'app-icon.json'),
      '--output',
      join(ROOT, 'src-tauri/icons'),
    ],
    { cwd: ROOT, stdio: 'inherit' },
  );
  if (tauri.status !== 0) throw new Error('tauri icon failed');

  // Web: in-app logo (rounded) and favicon.
  write(join(ROOT, 'app/public/halo-logo.svg'), rounded);
  const frames = [16, 32, 48].map((size) => {
    const f = join(work, `fav-${size}.png`);
    render(rounded, size, f, true);
    return { size, png: readFileSync(f) };
  });
  write(join(ROOT, 'app/public/favicon.ico'), ico(frames));

  // Store listings.
  write(join(ROOT, 'docs/store/app-store/icon-1024.svg'), full);
  write(join(ROOT, 'docs/store/app-store/icon-1024.png'), readFileSync(main));
  const p512 = join(work, 'icon-512.png');
  render(full, 512, p512, false);
  for (const dir of ['docs/store/play', 'docs/store/listing']) {
    write(join(ROOT, dir, 'icon-512.svg'), full);
    write(join(ROOT, dir, 'icon-512.png'), readFileSync(p512));
  }
  console.log('Done.');
} finally {
  rmSync(work, { recursive: true, force: true });
}
