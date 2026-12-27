import {
  BONUS_LIVES_PER_GAME,
  BONUS_XP,
  allComplete,
  dayKey,
  generateBoard,
  isComplete,
  type ChallengeBoard,
} from '@halo/game-utils';
import { registry } from '../registry';
import { appGamification } from './gamification.svelte';

function liveGameIds(): string[] {
  return registry
    .filter((e) => e.manifest.status === 'live' && !e.manifest.debugOnly)
    .map((e) => e.manifest.id);
}

/** Today's challenge board: the saved one if it is still today's, otherwise a fresh one. */
export function boardFor(saved: ChallengeBoard | null, at: number): ChallengeBoard {
  if (saved && saved.dayKey === dayKey(at)) return saved;
  const ids = liveGameIds();
  return generateBoard(
    ids,
    at,
    Object.fromEntries(ids.map((id) => [id, appGamification.playsOf(id)])),
  );
}

/** The board with one challenge marked as claimed. */
export function markClaimed(board: ChallengeBoard, challengeId: string): ChallengeBoard {
  const challenges = board.challenges.map((c) =>
    c.id === challengeId ? { ...c, claimed: true } : c,
  );
  return { ...board, challenges };
}

/** Claim one finished challenge: the new board, and what it pays (XP, and lives for the game's `lives` count). */
export function claimChallenge(
  board: ChallengeBoard | null,
  challengeId: string,
): { board: ChallengeBoard; xp: number; gameId: string; lives: number } | null {
  const c = board?.challenges.find((item) => item.id === challengeId);
  if (!board || !c || c.claimed || !isComplete(c)) return null;
  return {
    board: markClaimed(board, challengeId),
    xp: c.rewardXp,
    gameId: c.gameId,
    lives: c.rewardLives,
  };
}

/** The all-done bonus: allowed once every challenge is complete and claimed. */
export function canClaimBonus(board: ChallengeBoard | null): board is ChallengeBoard {
  return (
    !!board && allComplete(board) && !board.bonusClaimed && board.challenges.every((c) => c.claimed)
  );
}

/** Lives the all-done bonus pays, per game on the board (they all go to the shared pool). */
export const bonusLives = (board: ChallengeBoard): number =>
  board.challenges.length * BONUS_LIVES_PER_GAME;
export const BONUS = { xp: BONUS_XP };
