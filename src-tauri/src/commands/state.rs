use crate::error::AppResult;
use crate::models::{SavedState, StateSaveInput};
use crate::util::now_ms;
use crate::AppState;
use rusqlite::{params, Connection, OptionalExtension};
use tauri::State;

pub fn save_state(conn: &Connection, input: &StateSaveInput) -> AppResult<()> {
    conn.execute(
        "INSERT INTO game_state (profile_id, game_id, mode, seed, state_json, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6)
         ON CONFLICT(profile_id, game_id) DO UPDATE SET
           mode = ?3, seed = ?4, state_json = ?5, updated_at = ?6",
        params![
            input.profile_id,
            input.game_id,
            input.mode,
            input.seed,
            input.state_json,
            now_ms()
        ],
    )?;
    Ok(())
}

pub fn load_state(
    conn: &Connection,
    profile_id: &str,
    game_id: &str,
) -> AppResult<Option<SavedState>> {
    Ok(conn
        .query_row(
            "SELECT mode, seed, state_json, updated_at FROM game_state WHERE profile_id = ?1 AND game_id = ?2",
            params![profile_id, game_id],
            |r| {
                Ok(SavedState {
                    mode: r.get(0)?,
                    seed: r.get(1)?,
                    state_json: r.get(2)?,
                    updated_at: r.get(3)?,
                })
            },
        )
        .optional()?)
}

pub fn clear_state(conn: &Connection, profile_id: &str, game_id: &str) -> AppResult<()> {
    conn.execute(
        "DELETE FROM game_state WHERE profile_id = ?1 AND game_id = ?2",
        params![profile_id, game_id],
    )?;
    Ok(())
}

#[tauri::command]
pub fn state_save(input: StateSaveInput, state: State<'_, AppState>) -> AppResult<()> {
    state.with_conn(|conn| save_state(conn, &input))
}

#[tauri::command]
pub fn state_load(
    profile_id: String,
    game_id: String,
    state: State<'_, AppState>,
) -> AppResult<Option<SavedState>> {
    state.with_conn(|conn| load_state(conn, &profile_id, &game_id))
}

#[tauri::command]
pub fn state_clear(
    profile_id: String,
    game_id: String,
    state: State<'_, AppState>,
) -> AppResult<()> {
    state.with_conn(|conn| clear_state(conn, &profile_id, &game_id))
}
