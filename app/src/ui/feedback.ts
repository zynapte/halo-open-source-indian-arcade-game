import type { AppServices } from '@halo/game-sdk';

/** Notes for the royal palette (C major, harp and chime). */
const N = { c5: 523.25, e5: 659.25, g5: 783.99, b5: 987.77, c6: 1046.5, e6: 1318.51, g6: 1567.98 };
const SCREEN_ORDER_GAP_MS = 70;

let services: AppServices | null = null;

interface Voice {
  volume: number;
  delay?: number;
  type?: OscillatorType;
}

function note(hz: number, ms: number, voice: Voice): void {
  const { volume, delay = 0, type = 'sine' } = voice;
  const play = (): void => services?.audioService.playTone(hz, ms, { type, volume });
  if (delay <= 0) play();
  else window.setTimeout(play, delay);
}

/** A soft pluck: the note, plus a quiet octave above it for a harp-like shimmer. */
function pluck(hz: number, delay = 0, volume = 0.09): void {
  note(hz, 130, { volume, delay });
  note(hz * 2, 80, { volume: volume * 0.35, delay, type: 'triangle' });
}

const haptic = (kind: Parameters<AppServices['hapticsService']['play']>[0]): void =>
  services?.hapticsService.play(kind);

function playFanfare(): void {
  const steps = [
    { hz: 523.25, ms: 80, delay: 0 },
    { hz: 659.25, ms: 80, delay: 70 },
    { hz: 783.99, ms: 80, delay: 140 },
    { hz: 1046.5, ms: 130, delay: 210 },
    { hz: 1318.51, ms: 140, delay: 310 },
    { hz: 1567.98, ms: 220, delay: 410 },
  ];
  steps.forEach((s) => {
    note(s.hz, s.ms, { volume: 0.16, delay: s.delay, type: 'triangle' });
    note(s.hz * 1.5, s.ms * 0.7, { volume: 0.08, delay: s.delay, type: 'sine' });
  });
}

function playCheerCrowd(): void {
  // Stadium vocal formant frequencies simulating crowd cheers
  const formants = [580, 720, 880, 1100, 1350];
  [0, 60, 130, 200, 280].forEach((delay, idx) => {
    const f1 = formants[idx % formants.length] ?? 720;
    const f2 = formants[(idx + 2) % formants.length] ?? 1100;
    note(f1, 180, { volume: 0.07, delay: 460 + delay, type: 'sine' });
    note(f2, 140, { volume: 0.05, delay: 480 + delay, type: 'triangle' });
  });
}

function playSparkleClimax(): void {
  window.setTimeout(() => {
    note(1046.5, 420, { volume: 0.22, type: 'triangle' });
    note(1318.51, 420, { volume: 0.18, type: 'sine' });
    note(1567.98, 420, { volume: 0.18, type: 'sine' });
    note(2093.0, 360, { volume: 0.14, type: 'sine' });
    note(75, 300, { volume: 0.25, type: 'triangle' }); // sub bass impact
  }, 540);
  [2093, 2349.32, 2637, 3135.96].forEach((hz, i) => {
    note(hz, 120, { volume: 0.09, delay: 620 + i * 55, type: 'sine' });
  });
}

/**
 * Sounds and haptics for the app shell (not for games): every press, screen change, claim and
 * level-up has its own regal cue. Both honour the player's sound and haptics settings because the
 * services they call do.
 */
export const uiFx = {
  init(app: AppServices): void {
    services = app;
  },

  /** Any button, card or toggle press. */
  tap(): void {
    note(N.c6, 28, { volume: 0.05 });
    haptic('tap');
  },

  /** Mechanical peg tick for the reward spinner wheel. */
  wheelTick(speed = 1): void {
    const hz = Math.min(1100, 680 + speed * 260);
    note(hz, 18, { volume: 0.045, type: 'triangle' });
    haptic('tap');
  },

  select(): void {
    note(N.g5, 40, { volume: 0.06 });
    haptic('selection');
  },

  /** Moving between screens. */
  nav(): void {
    pluck(N.e5, 0, 0.07);
    pluck(N.g5, SCREEN_ORDER_GAP_MS, 0.07);
    haptic('selection');
  },

  /** Entering a game: a rising swell. */
  start(): void {
    [N.c5, N.e5, N.g5, N.c6].forEach((hz, i) => pluck(hz, i * 55, 0.09));
    haptic('heavy');
  },

  /** A sheet or dialog opening. */
  open(): void {
    pluck(N.e5, 0, 0.07);
    pluck(N.b5, 60, 0.07);
    haptic('tap');
  },

  /** A reward claimed or an ad bonus won. */
  success(): void {
    [N.e5, N.g5, N.b5, N.e6].forEach((hz, i) => pluck(hz, i * 70, 0.1));
    haptic('success');
  },

  error(): void {
    note(220, 140, { volume: 0.1, type: 'triangle' });
    note(165, 180, { volume: 0.1, delay: 110, type: 'triangle' });
    haptic('error');
  },

  /** Level up: a triumphant fanfare with cheering crowd harmonics and confetti sparkles. */
  levelUp(): void {
    playFanfare();
    playCheerCrowd();
    playSparkleClimax();
    haptic('success');
    window.setTimeout(() => haptic('selection'), 210);
    window.setTimeout(() => haptic('heavy'), 540);
    window.setTimeout(() => haptic('success'), 780);
  },
};

/** Tick on every press of a button-like element, except inside games (they have their own sounds). */
export function installPressFeedback(): void {
  document.addEventListener(
    'pointerdown',
    (event) => {
      const target = event.target as Element | null;
      const hit = target?.closest('button, [role="button"], a, label, summary');
      if (!hit || hit.hasAttribute('disabled') || hit.closest('[data-silent]')) return;
      uiFx.tap();
    },
    { passive: true },
  );
}
