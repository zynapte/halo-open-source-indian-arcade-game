CREATE TABLE profiles (
  id          TEXT PRIMARY KEY,
  nickname    TEXT NOT NULL CHECK (length(nickname) BETWEEN 1 AND 20),
  avatar      TEXT NOT NULL,
  remote_id   TEXT,
  created_at  INTEGER NOT NULL
);

CREATE TABLE settings (
  key    TEXT PRIMARY KEY,
  value  TEXT NOT NULL
);

CREATE TABLE scores (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_id   TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  game_id      TEXT NOT NULL,
  mode         TEXT NOT NULL,
  score        INTEGER NOT NULL,
  seed         TEXT NOT NULL,
  duration_ms  INTEGER NOT NULL,
  meta_json    TEXT,
  created_at   INTEGER NOT NULL
);
CREATE INDEX idx_scores_best   ON scores (profile_id, game_id, mode, score);
CREATE INDEX idx_scores_recent ON scores (profile_id, game_id, created_at DESC);
CREATE INDEX idx_scores_top    ON scores (game_id, mode, score);

CREATE TABLE game_state (
  profile_id  TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  game_id     TEXT NOT NULL,
  mode        TEXT NOT NULL,
  seed        TEXT NOT NULL,
  state_json  TEXT NOT NULL,
  updated_at  INTEGER NOT NULL,
  PRIMARY KEY (profile_id, game_id)
);

CREATE TABLE game_kv (
  profile_id  TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  game_id     TEXT NOT NULL,
  key         TEXT NOT NULL,
  value_json  TEXT NOT NULL,
  PRIMARY KEY (profile_id, game_id, key)
);

CREATE TABLE stats (
  profile_id  TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  game_id     TEXT NOT NULL,
  key         TEXT NOT NULL,
  value       INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (profile_id, game_id, key)
);
