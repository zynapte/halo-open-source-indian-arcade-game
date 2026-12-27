export interface Profile {
  id: string;
  nickname: string;
  avatar: string;
  remoteId?: string | null;
  createdAt: number;
}

export interface ScoreRow {
  id: number;
  mode: string;
  score: number;
  seed: string;
  durationMs: number;
  createdAt: number;
  metaJson: string | null;
}

export interface CentralRow {
  profileId: string;
  nickname: string;
  avatar: string;
  xp: number;
  runs: number;
}

export interface TopRow {
  profileId: string;
  score: number;
  nickname: string;
  avatar: string;
  createdAt: number;
}

export interface SavedState {
  mode: string;
  seed: string;
  stateJson: string;
  updatedAt: number;
}

export interface ScoreSubmitResult {
  id: number;
  isPersonalBest: boolean;
  previousBest: number | null;
}
