use crate::error::AppResult;
use crate::AppState;
use rusqlite::{params, Connection};
use std::collections::HashMap;
use tauri::State;

pub fn increment_stat(
    conn: &Connection,
    profile_id: &str,
    game_id: &str,
    key: &str,
    by: i64,
) -> AppResult<i64> {
    conn.execute(
        "INSERT INTO stats (profile_id, game_id, key, value)
         VALUES (?1, ?2, ?3, ?4)
         ON CONFLICT(profile_id, game_id, key) DO UPDATE SET value = value + ?4",
        params![profile_id, game_id, key, by],
    )?;
    Ok(conn.query_row(
        "SELECT value FROM stats WHERE profile_id = ?1 AND game_id = ?2 AND key = ?3",
        params![profile_id, game_id, key],
        |r| r.get(0),
    )?)
}

pub fn all_stats(
    conn: &Connection,
    profile_id: &str,
    game_id: &str,
) -> AppResult<HashMap<String, i64>> {
    let mut stmt =
        conn.prepare("SELECT key, value FROM stats WHERE profile_id = ?1 AND game_id = ?2")?;
    let rows = stmt.query_map(params![profile_id, game_id], |r| Ok((r.get(0)?, r.get(1)?)))?;
    Ok(rows.collect::<Result<HashMap<_, _>, _>>()?)
}

#[tauri::command]
pub fn stats_increment(
    profile_id: String,
    game_id: String,
    key: String,
    by: i64,
    state: State<'_, AppState>,
) -> AppResult<i64> {
    state.with_conn(|conn| increment_stat(conn, &profile_id, &game_id, &key, by))
}

#[tauri::command]
pub fn stats_get_all(
    profile_id: String,
    game_id: String,
    state: State<'_, AppState>,
) -> AppResult<HashMap<String, i64>> {
    state.with_conn(|conn| all_stats(conn, &profile_id, &game_id))
}
