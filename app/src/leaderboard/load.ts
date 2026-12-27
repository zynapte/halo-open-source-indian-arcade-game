import type { AppServices, CentralRow, ScoreDirection, TopRow } from '@halo/game-sdk';
import { appCloud } from '../cloud/cloud.svelte';

export interface BoardQuery {
  /** null = the central board across all games. */
  gameId: string | null;
  mode: string;
  direction: ScoreDirection;
  limit: number;
  /** Ask the online account's boards instead of this device's players. */
  online: boolean;
}

export interface BoardRows {
  top: TopRow[];
  central: CentralRow[];
}

/** Fetch the rows for one view of the leaderboard, from this device or from Firebase. */
export async function loadBoard(services: AppServices, q: BoardQuery): Promise<BoardRows> {
  const { leaderboardService: local } = services;
  if (q.gameId === null) {
    const rows = q.online
      ? (await appCloud.central(q.limit)).map((r) => ({ ...r, profileId: r.uid }))
      : await local.central(q.limit);
    return { top: [], central: rows };
  }
  const rows = q.online
    ? (await appCloud.top(q.gameId, q.mode, q.direction, q.limit)).map((r) => ({
        profileId: r.uid,
        score: r.score,
        nickname: r.nickname,
        avatar: r.avatar,
        createdAt: 0,
      }))
    : await local.top(q.gameId, q.mode, q.direction, q.limit);
  return { top: rows, central: [] };
}
