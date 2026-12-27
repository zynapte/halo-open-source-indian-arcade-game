import { createRng } from './seeded-rng';
import { GAME_THRESHOLDS, DEFAULT_THRESHOLDS } from './gamification-data';
import { dayKey } from './lives';

export type ChallengeKind = 'score' | 'runs' | 'playtime';

export interface Challenge {
  id: string;
  gameId: string;
  kind: ChallengeKind;
  /** Score to reach in one run, runs to play, or minutes to play. */
  target: number;
  progress: number;
  rewardXp: number;
  rewardLives: number;
  claimed: boolean;
}

export interface ChallengeBoard {
  dayKey: string;
  challenges: Challenge[];
  bonusClaimed: boolean;
}

export const BONUS_XP = 150;
export const BONUS_LIVES_PER_GAME = 1;
export const CHALLENGE_COUNT = 3;

export interface ChallengeRun {
  gameId: string;
  score: number;
  durationMs: number;
}

/** How many times the player has played each game (missing = never). */
export type PlayCounts = Readonly<Record<string, number>>;

/** A game the player has never opened gets a gentle "try it" challenge. */
const TRY_RUNS = 2;
const TRY_LIVES = 3;

/** Target and reward for one challenge: a short "try it" for a game never played, otherwise by kind. */
function shape(
  kind: ChallengeKind,
  gameId: string,
  rng: ReturnType<typeof createRng>,
  never: boolean,
): { target: number; rewardLives: number } {
  const t = GAME_THRESHOLDS[gameId] ?? DEFAULT_THRESHOLDS;
  if (never) return { target: TRY_RUNS, rewardLives: TRY_LIVES };
  if (kind === 'score') return { target: Math.max(1, t[rng.int(1, 2)] ?? 10), rewardLives: 3 };
  if (kind === 'runs') return { target: rng.int(3, 5), rewardLives: 2 };
  return { target: rng.int(3, 6), rewardLives: 2 };
}

/**
 * Same board for the same day and game list: no reroll by reopening the app. The three games are the ones played
 * the least (never-played first), so the board nudges players toward games they have not tried; ties are random.
 */
export function generateBoard(
  gameIds: readonly string[],
  now: number,
  plays: PlayCounts = {},
): ChallengeBoard {
  const key = dayKey(now);
  const rng = createRng(`challenges:${key}`);
  const playsOf = (id: string): number => plays[id] ?? 0;
  const picked = rng
    .shuffle([...gameIds])
    .sort((a, b) => playsOf(a) - playsOf(b))
    .slice(0, CHALLENGE_COUNT);
  const kinds: ChallengeKind[] = rng.shuffle(['score', 'runs', 'playtime']);
  const challenges = picked.map((gameId, i): Challenge => {
    const never = playsOf(gameId) === 0;
    const kind = never ? 'runs' : (kinds[i % kinds.length] as ChallengeKind);
    const { target, rewardLives } = shape(kind, gameId, rng, never);
    return {
      id: `${key}:${gameId}:${kind}`,
      gameId,
      kind,
      target,
      progress: 0,
      rewardXp: kind === 'score' ? 120 : 80,
      rewardLives,
      claimed: false,
    };
  });
  return { dayKey: key, challenges, bonusClaimed: false };
}

export function isComplete(c: Challenge): boolean {
  return c.progress >= c.target;
}

export function allComplete(board: ChallengeBoard): boolean {
  return board.challenges.length > 0 && board.challenges.every(isComplete);
}

/** Apply one finished run. Returns the new board and the ids that just completed. */
export function applyRun(
  board: ChallengeBoard,
  run: ChallengeRun,
): { board: ChallengeBoard; completed: string[] } {
  const completed: string[] = [];
  const challenges = board.challenges.map((c) => {
    if (c.gameId !== run.gameId || isComplete(c)) return c;
    let progress = c.progress;
    if (c.kind === 'score') progress = Math.max(progress, run.score);
    else if (c.kind === 'runs') progress += 1;
    else progress += run.durationMs / 60_000;
    const next = { ...c, progress: Math.min(c.target, progress) };
    if (isComplete(next)) completed.push(c.id);
    return next;
  });
  return { board: { ...board, challenges }, completed };
}

export function describeChallenge(c: Challenge): string {
  if (c.kind === 'score') return `Score ${c.target.toLocaleString()} in one run`;
  if (c.kind === 'runs') return `Play ${c.target} runs`;
  return `Play for ${c.target} minutes`;
}
