use crate::error::AppResult;
use crate::AppState;
use rusqlite::{params, Connection};
use std::collections::HashMap;
use tauri::State;

pub fn all_settings(conn: &Connection) -> AppResult<HashMap<String, String>> {
    let mut stmt = conn.prepare("SELECT key, value FROM settings")?;
    let rows = stmt.query_map([], |r| Ok((r.get(0)?, r.get(1)?)))?;
    Ok(rows.collect::<Result<HashMap<_, _>, _>>()?)
}

pub fn set_setting(conn: &Connection, key: &str, value: &str) -> AppResult<()> {
    conn.execute(
        "INSERT INTO settings (key, value) VALUES (?1, ?2) ON CONFLICT(key) DO UPDATE SET value = ?2",
        params![key, value],
    )?;
    Ok(())
}

pub fn wipe_all_data(conn: &Connection) -> AppResult<()> {
    conn.execute_batch(
        "DELETE FROM stats; DELETE FROM game_kv; DELETE FROM game_state;
         DELETE FROM scores; DELETE FROM settings; DELETE FROM profiles;",
    )?;
    Ok(())
}

#[tauri::command]
pub fn settings_get_all(state: State<'_, AppState>) -> AppResult<HashMap<String, String>> {
    state.with_conn(all_settings)
}

#[tauri::command]
pub fn settings_set(key: String, value: String, state: State<'_, AppState>) -> AppResult<()> {
    state.with_conn(|conn| set_setting(conn, &key, &value))
}

#[tauri::command]
pub fn reset_all_data(state: State<'_, AppState>) -> AppResult<()> {
    state.with_conn(wipe_all_data)
}
