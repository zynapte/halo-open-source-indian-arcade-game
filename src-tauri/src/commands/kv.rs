use crate::error::{AppError, AppResult};
use crate::AppState;
use rusqlite::{params, Connection, OptionalExtension};
use tauri::State;

const MAX_KEY_CHARS: usize = 64;
const MAX_VALUE_BYTES: usize = 64 * 1024;

pub fn get_value(
    conn: &Connection,
    profile_id: &str,
    game_id: &str,
    key: &str,
) -> AppResult<Option<String>> {
    Ok(conn
        .query_row(
            "SELECT value_json FROM game_kv WHERE profile_id = ?1 AND game_id = ?2 AND key = ?3",
            params![profile_id, game_id, key],
            |r| r.get(0),
        )
        .optional()?)
}

pub fn set_value(
    conn: &Connection,
    profile_id: &str,
    game_id: &str,
    key: &str,
    value_json: &str,
) -> AppResult<()> {
    if key.chars().count() > MAX_KEY_CHARS {
        return Err(AppError::Invalid(format!(
            "Key length exceeds limit of {MAX_KEY_CHARS} characters"
        )));
    }
    if value_json.len() > MAX_VALUE_BYTES {
        return Err(AppError::Invalid(format!(
            "Value size exceeds limit of {MAX_VALUE_BYTES} bytes"
        )));
    }
    conn.execute(
        "INSERT INTO game_kv (profile_id, game_id, key, value_json)
         VALUES (?1, ?2, ?3, ?4)
         ON CONFLICT(profile_id, game_id, key) DO UPDATE SET value_json = ?4",
        params![profile_id, game_id, key, value_json],
    )?;
    Ok(())
}

pub fn remove_value(
    conn: &Connection,
    profile_id: &str,
    game_id: &str,
    key: &str,
) -> AppResult<()> {
    conn.execute(
        "DELETE FROM game_kv WHERE profile_id = ?1 AND game_id = ?2 AND key = ?3",
        params![profile_id, game_id, key],
    )?;
    Ok(())
}

#[tauri::command]
pub fn kv_get(
    profile_id: String,
    game_id: String,
    key: String,
    state: State<'_, AppState>,
) -> AppResult<Option<String>> {
    state.with_conn(|conn| get_value(conn, &profile_id, &game_id, &key))
}

#[tauri::command]
pub fn kv_set(
    profile_id: String,
    game_id: String,
    key: String,
    value_json: String,
    state: State<'_, AppState>,
) -> AppResult<()> {
    state.with_conn(|conn| set_value(conn, &profile_id, &game_id, &key, &value_json))
}

#[tauri::command]
pub fn kv_remove(
    profile_id: String,
    game_id: String,
    key: String,
    state: State<'_, AppState>,
) -> AppResult<()> {
    state.with_conn(|conn| remove_value(conn, &profile_id, &game_id, &key))
}
