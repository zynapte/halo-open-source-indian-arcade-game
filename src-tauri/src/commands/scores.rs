use crate::error::AppResult;
use crate::models::{CentralRow, ScoreRow, ScoreSubmitInput, ScoreSubmitResult, TopRow};
use crate::util::now_ms;
use crate::AppState;
use rusqlite::{params, Connection};
use tauri::State;

const HISTORY_LIMIT_MAX: i64 = 100;
const TOP_LIMIT_MAX: i64 = 50;
/// Stats namespace that holds each player's totals across all games.
pub const CENTRAL_GAME_ID: &str = "__halo__";

fn is_better(direction: &str, candidate: i64, best: i64) -> bool {
    if direction == "lower" {
        candidate < best
    } else {
        candidate > best
    }
}

pub fn best_score(
    conn: &Connection,
    profile_id: &str,
    game_id: &str,
    mode: &str,
    direction: &str,
) -> AppResult<Option<i64>> {
    let aggregate = if direction == "lower" { "MIN" } else { "MAX" };
    let sql = format!(
        "SELECT {aggregate}(score) FROM scores WHERE profile_id = ?1 AND game_id = ?2 AND mode = ?3"
    );
    Ok(conn.query_row(&sql, params![profile_id, game_id, mode], |r| r.get(0))?)
}

pub fn submit_score(conn: &Connection, input: &ScoreSubmitInput) -> AppResult<ScoreSubmitResult> {
    let previous_best = best_score(
        conn,
        &input.profile_id,
        &input.game_id,
        &input.mode,
        &input.direction,
    )?;
    let is_personal_best =
        previous_best.is_none_or(|best| is_better(&input.direction, input.score, best));
    conn.execute(
        "INSERT INTO scores (profile_id, game_id, mode, score, seed, duration_ms, meta_json, created_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)",
        params![
            input.profile_id,
            input.game_id,
            input.mode,
            input.score,
            input.seed,
            input.duration_ms,
            input.meta_json,
            now_ms()
        ],
    )?;
    Ok(ScoreSubmitResult {
        id: conn.last_insert_rowid(),
        is_personal_best,
        previous_best,
    })
}

pub fn score_history_rows(
    conn: &Connection,
    profile_id: &str,
    game_id: &str,
    mode: &str,
    limit: i64,
) -> AppResult<Vec<ScoreRow>> {
    let mut stmt = conn.prepare(
        "SELECT id, mode, score, seed, duration_ms, created_at, meta_json
         FROM scores
         WHERE profile_id = ?1 AND game_id = ?2 AND mode = ?3
         ORDER BY created_at DESC, id DESC
         LIMIT ?4",
    )?;
    let rows = stmt.query_map(
        params![profile_id, game_id, mode, limit.clamp(1, HISTORY_LIMIT_MAX)],
        |r| {
            Ok(ScoreRow {
                id: r.get(0)?,
                mode: r.get(1)?,
                score: r.get(2)?,
                seed: r.get(3)?,
                duration_ms: r.get(4)?,
                created_at: r.get(5)?,
                meta_json: r.get(6)?,
            })
        },
    )?;
    Ok(rows.collect::<Result<Vec<_>, _>>()?)
}

/// Each player's best run for a game and mode, best first (one row per player, not one per run).
pub fn top_scores(
    conn: &Connection,
    game_id: &str,
    mode: &str,
    direction: &str,
    limit: i64,
) -> AppResult<Vec<TopRow>> {
    let order = if direction == "lower" { "ASC" } else { "DESC" };
    let sql = format!(
        "SELECT profile_id, score, nickname, avatar, created_at FROM (
           SELECT s.profile_id AS profile_id, s.score AS score, p.nickname AS nickname,
                  p.avatar AS avatar, s.created_at AS created_at, s.id AS id,
                  ROW_NUMBER() OVER (
                    PARTITION BY s.profile_id ORDER BY s.score {order}, s.created_at ASC, s.id ASC
                  ) AS rn
           FROM scores s JOIN profiles p ON s.profile_id = p.id
           WHERE s.game_id = ?1 AND s.mode = ?2
         ) WHERE rn = 1
         ORDER BY score {order}, created_at ASC, id ASC
         LIMIT ?3"
    );
    let mut stmt = conn.prepare(&sql)?;
    let rows = stmt.query_map(params![game_id, mode, limit.clamp(1, TOP_LIMIT_MAX)], |r| {
        Ok(TopRow {
            profile_id: r.get(0)?,
            score: r.get(1)?,
            nickname: r.get(2)?,
            avatar: r.get(3)?,
            created_at: r.get(4)?,
        })
    })?;
    Ok(rows.collect::<Result<Vec<_>, _>>()?)
}

/// The central leaderboard: every player ranked by total XP across all games (kept in the `__halo__` stats).
pub fn central_top(conn: &Connection, limit: i64) -> AppResult<Vec<CentralRow>> {
    let mut stmt = conn.prepare(
        "SELECT p.id, p.nickname, p.avatar,
                COALESCE(x.value, 0) AS xp, COALESCE(r.value, 0) AS runs
         FROM profiles p
         LEFT JOIN stats x ON x.profile_id = p.id AND x.game_id = ?1 AND x.key = 'xp'
         LEFT JOIN stats r ON r.profile_id = p.id AND r.game_id = ?1 AND r.key = 'runs'
         WHERE COALESCE(x.value, 0) > 0
         ORDER BY xp DESC, p.created_at ASC, p.id ASC
         LIMIT ?2",
    )?;
    let rows = stmt.query_map(
        params![CENTRAL_GAME_ID, limit.clamp(1, TOP_LIMIT_MAX)],
        |r| {
            Ok(CentralRow {
                profile_id: r.get(0)?,
                nickname: r.get(1)?,
                avatar: r.get(2)?,
                xp: r.get(3)?,
                runs: r.get(4)?,
            })
        },
    )?;
    Ok(rows.collect::<Result<Vec<_>, _>>()?)
}

#[tauri::command]
pub fn score_submit(
    input: ScoreSubmitInput,
    state: State<'_, AppState>,
) -> AppResult<ScoreSubmitResult> {
    state.with_conn(|conn| submit_score(conn, &input))
}

#[tauri::command]
pub fn score_best(
    profile_id: String,
    game_id: String,
    mode: String,
    direction: String,
    state: State<'_, AppState>,
) -> AppResult<Option<i64>> {
    state.with_conn(|conn| best_score(conn, &profile_id, &game_id, &mode, &direction))
}

#[tauri::command]
pub fn score_history(
    profile_id: String,
    game_id: String,
    mode: String,
    limit: i64,
    state: State<'_, AppState>,
) -> AppResult<Vec<ScoreRow>> {
    state.with_conn(|conn| score_history_rows(conn, &profile_id, &game_id, &mode, limit))
}

#[tauri::command]
pub fn score_top(
    game_id: String,
    mode: String,
    direction: String,
    limit: i64,
    state: State<'_, AppState>,
) -> AppResult<Vec<TopRow>> {
    state.with_conn(|conn| top_scores(conn, &game_id, &mode, &direction, limit))
}

#[tauri::command]
pub fn leaderboard_central(limit: i64, state: State<'_, AppState>) -> AppResult<Vec<CentralRow>> {
    state.with_conn(|conn| central_top(conn, limit))
}
