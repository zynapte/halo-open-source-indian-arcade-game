const svg = (body: string, size = 16): string =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

/** Inline icons (Lucide-style outlines). No emoji, so they render the same on every device. */
export const ICONS = {
  bolt: svg('<path d="M13 2 4 14h6l-1 8 9-12h-6z"/>'),
  flame: svg('<path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z"/>'),
  clock: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  shield: svg('<path d="M12 3 5 6v5c0 5 3 8 7 10 4-2 7-5 7-10V6z"/>', 18),
  check: svg('<path d="m5 12 5 5 9-10"/>', 20),
  target: svg('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/>'),
} as const;
