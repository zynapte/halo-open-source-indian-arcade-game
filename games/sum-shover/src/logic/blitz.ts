import { GAME_TIMINGS, SCORING } from '../config';

export interface BlitzState {
  timeLeft: number;
  score: number;
  roomsCleared: number;
  seed: string;
}

export const newBlitz = (seed: string): BlitzState => ({
  timeLeft: GAME_TIMINGS.blitzDurationSec,
  score: 0,
  roomsCleared: 0,
  seed,
});

/** Score and clock changes for finishing a Blitz room in `moves` moves. */
export function clearBlitzRoom(blitz: BlitzState, moves: number): void {
  blitz.roomsCleared += 1;
  blitz.score +=
    SCORING.blitzRoomBonus + Math.max(0, SCORING.blitzMovePar - moves) * SCORING.blitzTimeBonus;
  blitz.timeLeft = Math.min(GAME_TIMINGS.blitzDurationSec, blitz.timeLeft + SCORING.blitzTimeBonus);
}

export const campaignRoomScore = (moves: number): number =>
  Math.max(SCORING.roomMinScore, SCORING.roomWinBase - moves * SCORING.roomWinParMult);
