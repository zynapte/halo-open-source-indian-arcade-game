import type { ScoreDirection } from './shell';

export interface TopRow {
  /** Which player this is, so the screen can highlight the viewer. */
  profileId: string;
  score: number;
  nickname: string;
  avatar: string;
  createdAt: number;
}

/** One player's line on the central leaderboard: total XP earned across every game. */
export interface CentralRow {
  profileId: string;
  nickname: string;
  avatar: string;
  xp: number;
  runs: number;
}

export interface LeaderboardService {
  /** The central leaderboard: every player on this device ranked by total XP across all games. */
  central(limit: number): Promise<CentralRow[]>;
  /** One game's leaderboard: each player's best run in a mode, best first. */
  top(gameId: string, mode: string, direction: ScoreDirection, limit: number): Promise<TopRow[]>;
}
