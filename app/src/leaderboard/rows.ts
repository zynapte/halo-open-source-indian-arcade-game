import type { CentralRow, TopRow } from '@halo/game-sdk';

/** One line of a leaderboard, whatever board it came from. */
export interface BoardLine {
  id: string;
  avatar: string;
  nickname: string;
  /** The number used to size the bar (score, or total XP). */
  raw: number;
  detail: string;
}

export const fromCentral = (rows: CentralRow[], runs: (n: number) => string): BoardLine[] =>
  rows.map((r) => ({
    id: r.profileId,
    avatar: r.avatar,
    nickname: r.nickname,
    raw: r.xp,
    detail: runs(r.runs),
  }));

export const fromTop = (rows: TopRow[]): BoardLine[] =>
  rows.map((r) => ({
    id: r.profileId,
    avatar: r.avatar,
    nickname: r.nickname,
    raw: r.score,
    detail: '',
  }));

/** How long a row's bar is next to the leader's, from 0 to 1 (a full bar for lower-is-better boards is meaningless). */
export function share(raw: number, leader: number, higherIsBetter: boolean): number {
  if (!higherIsBetter || leader <= 0) return 0;
  return Math.max(0.04, Math.min(1, raw / leader));
}

/** The viewer's place in a list (1-based), or 0 when they are not on it. */
export const rankOf = (lines: BoardLine[], id: string): number => {
  const index = lines.findIndex((l) => l.id === id);
  return index < 0 ? 0 : index + 1;
};
