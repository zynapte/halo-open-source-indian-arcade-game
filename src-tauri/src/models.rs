use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Profile {
    pub id: String,
    pub nickname: String,
    pub avatar: String,
    pub remote_id: Option<String>,
    pub created_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ScoreRow {
    pub id: i64,
    pub mode: String,
    pub score: i64,
    pub seed: String,
    pub duration_ms: i64,
    pub created_at: i64,
    pub meta_json: Option<String>,
}

/// One player's line on the central leaderboard: total XP across every game.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CentralRow {
    pub profile_id: String,
    pub nickname: String,
    pub avatar: String,
    pub xp: i64,
    pub runs: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TopRow {
    pub profile_id: String,
    pub score: i64,
    pub nickname: String,
    pub avatar: String,
    pub created_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SavedState {
    pub mode: String,
    pub seed: String,
    pub state_json: String,
    pub updated_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ScoreSubmitResult {
    pub id: i64,
    pub is_personal_best: bool,
    pub previous_best: Option<i64>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ScoreSubmitInput {
    pub profile_id: String,
    pub game_id: String,
    pub mode: String,
    pub score: i64,
    pub seed: String,
    pub duration_ms: i64,
    pub direction: String,
    pub meta_json: Option<String>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct StateSaveInput {
    pub profile_id: String,
    pub game_id: String,
    pub mode: String,
    pub seed: String,
    pub state_json: String,
}
