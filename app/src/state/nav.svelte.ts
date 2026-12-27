import { isIos, listenForEdgeBack } from './edge-back';

export type Screen =
  | 'launcher'
  | 'game'
  | 'settings'
  | 'profiles'
  | 'about'
  | 'badges'
  | 'nearby'
  | 'shop'
  | 'leaderboard'
  | 'rewards';

interface NavState {
  screen: Screen;
  activeGameId: string | null;
  activeMode: string | null;
  /** Level picked for a level-based game. */
  activeLevel: number | null;
}

interface HistoryEntry extends NavState {
  depth: number;
}

const state = $state<NavState>({
  screen: 'launcher',
  activeGameId: null,
  activeMode: null,
  activeLevel: null,
});
let depth = 0;
let backGuard: (() => boolean) | null = null;
let skipGuardOnce = false;
/** Every screen below the current one, so back still works when the web view never fires `popstate`. */
const trail: NavState[] = [
  { screen: 'launcher', activeGameId: null, activeMode: null, activeLevel: null },
];
let fallback: ReturnType<typeof setTimeout> | null = null;
const FALLBACK_MS = 250;
/** iOS: the app owns the screen stack and never touches web view history. */
const ownStack =
  typeof navigator !== 'undefined' && isIos(navigator.userAgent, navigator.maxTouchPoints);

/** `history.go` normally answers with `popstate`; if it does not (some iOS web views), go there by hand. */
function goBy(steps: number): void {
  if (ownStack) {
    depth = Math.max(0, depth - steps);
    return show(trail[depth] ?? trail[0]!);
  }
  skipGuardOnce = true;
  if (fallback) clearTimeout(fallback);
  fallback = setTimeout(() => {
    fallback = null;
    if (!skipGuardOnce) return;
    skipGuardOnce = false;
    depth = Math.max(0, depth - steps);
    show(trail[depth] ?? trail[0]!);
  }, FALLBACK_MS);
  history.go(-steps);
}

function show(next: NavState): void {
  state.screen = next.screen;
  state.activeGameId = next.activeGameId;
  state.activeMode = next.activeMode;
  state.activeLevel = next.activeLevel;
}

function push(next: NavState): void {
  depth += 1;
  trail.length = depth;
  trail[depth] = { ...next };
  if (!ownStack) history.pushState({ ...next, depth } satisfies HistoryEntry, '');
  show(next);
}

function onPopState(event: PopStateEvent): void {
  const entry = event.state as HistoryEntry | null;
  if (fallback) clearTimeout(fallback);
  fallback = null;
  if (skipGuardOnce) {
    skipGuardOnce = false;
  } else if (state.screen === 'game' && backGuard?.()) {
    history.pushState({ ...state, depth } satisfies HistoryEntry, '');
    return;
  }
  depth = entry?.depth ?? 0;
  show(entry ?? { screen: 'launcher', activeGameId: null, activeMode: null, activeLevel: null });
}

/** Screen state machine over the History API, so the OS back gesture maps onto it (D12/D13). */
export const nav = {
  get screen(): Screen {
    return state.screen;
  },
  get activeGameId(): string | null {
    return state.activeGameId;
  },
  get activeMode(): string | null {
    return state.activeMode;
  },
  get activeLevel(): number | null {
    return state.activeLevel;
  },
  goTo(screen: Screen): void {
    if (screen === 'launcher') return nav.home();
    if (state.screen !== screen)
      push({ screen, activeGameId: null, activeMode: null, activeLevel: null });
  },
  openGame(gameId: string, mode: string | null = null, level: number | null = null): void {
    push({ screen: 'game', activeGameId: gameId, activeMode: mode, activeLevel: level });
  },
  /** The leaderboard: one game's, or the central one when no game is given. */
  openLeaderboard(gameId: string | null = null): void {
    push({ screen: 'leaderboard', activeGameId: gameId, activeMode: null, activeLevel: null });
  },
  /** Return to the launcher and drop every entry above it. */
  home(): void {
    if (depth === 0)
      return show({ screen: 'launcher', activeGameId: null, activeMode: null, activeLevel: null });
    goBy(depth);
  },
  back(): void {
    if (depth === 0) return nav.home();
    goBy(1);
  },
  /** While in a game, back calls the guard first; returning true keeps the player in the game. */
  setBackGuard(guard: (() => boolean) | null): void {
    backGuard = guard;
  },
  initHistory(): void {
    if (ownStack) listenForEdgeBack(() => nav.systemBack());
    else window.addEventListener('popstate', onPopState);
  },
  /** The system back gesture: asks a running game first (it pauses instead of leaving). */
  systemBack(): void {
    if (depth === 0 || (state.screen === 'game' && backGuard?.())) return;
    nav.back();
  },
};
