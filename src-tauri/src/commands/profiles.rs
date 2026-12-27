use crate::error::{AppError, AppResult};
use crate::models::Profile;
use crate::util::now_ms;
use crate::AppState;
use rusqlite::{params, Connection, Row};
use tauri::State;
use uuid::Uuid;

const MAX_NICKNAME_CHARS: usize = 20;

fn profile_from_row(row: &Row<'_>) -> rusqlite::Result<Profile> {
    Ok(Profile {
        id: row.get(0)?,
        nickname: row.get(1)?,
        avatar: row.get(2)?,
        remote_id: row.get(3)?,
        created_at: row.get(4)?,
    })
}

fn clean_nickname(nickname: &str) -> AppResult<String> {
    let trimmed = nickname.trim();
    let length = trimmed.chars().count();
    if length == 0 || length > MAX_NICKNAME_CHARS {
        return Err(AppError::Invalid(
            "Nickname must be between 1 and 20 characters".into(),
        ));
    }
    Ok(trimmed.to_string())
}

pub fn list_profiles(conn: &Connection) -> AppResult<Vec<Profile>> {
    let mut stmt = conn.prepare(
        "SELECT id, nickname, avatar, remote_id, created_at FROM profiles ORDER BY created_at ASC, rowid ASC",
    )?;
    let rows = stmt.query_map([], profile_from_row)?;
    Ok(rows.collect::<Result<Vec<_>, _>>()?)
}

pub fn create_profile(conn: &Connection, nickname: &str, avatar: &str) -> AppResult<Profile> {
    let profile = Profile {
        id: Uuid::new_v4().to_string(),
        nickname: clean_nickname(nickname)?,
        avatar: avatar.to_string(),
        remote_id: None,
        created_at: now_ms(),
    };
    conn.execute(
        "INSERT INTO profiles (id, nickname, avatar, remote_id, created_at) VALUES (?1, ?2, ?3, ?4, ?5)",
        params![profile.id, profile.nickname, profile.avatar, profile.remote_id, profile.created_at],
    )?;
    Ok(profile)
}

pub fn update_profile(
    conn: &Connection,
    id: &str,
    nickname: &str,
    avatar: &str,
) -> AppResult<Profile> {
    let clean = clean_nickname(nickname)?;
    let affected = conn.execute(
        "UPDATE profiles SET nickname = ?1, avatar = ?2 WHERE id = ?3",
        params![clean, avatar, id],
    )?;
    if affected == 0 {
        return Err(AppError::NotFound(format!("Profile {id} not found")));
    }
    Ok(conn.query_row(
        "SELECT id, nickname, avatar, remote_id, created_at FROM profiles WHERE id = ?1",
        params![id],
        profile_from_row,
    )?)
}

pub fn delete_profile(conn: &Connection, id: &str) -> AppResult<()> {
    let count: i64 = conn.query_row("SELECT count(*) FROM profiles", [], |r| r.get(0))?;
    if count <= 1 {
        return Err(AppError::Invalid(
            "Cannot delete the last remaining profile".into(),
        ));
    }
    let affected = conn.execute("DELETE FROM profiles WHERE id = ?1", params![id])?;
    if affected == 0 {
        return Err(AppError::NotFound(format!("Profile {id} not found")));
    }
    Ok(())
}

#[tauri::command]
pub fn profile_list(state: State<'_, AppState>) -> AppResult<Vec<Profile>> {
    state.with_conn(list_profiles)
}

#[tauri::command]
pub fn profile_create(
    nickname: String,
    avatar: String,
    state: State<'_, AppState>,
) -> AppResult<Profile> {
    state.with_conn(|conn| create_profile(conn, &nickname, &avatar))
}

#[tauri::command]
pub fn profile_update(
    id: String,
    nickname: String,
    avatar: String,
    state: State<'_, AppState>,
) -> AppResult<Profile> {
    state.with_conn(|conn| update_profile(conn, &id, &nickname, &avatar))
}

#[tauri::command]
pub fn profile_delete(id: String, state: State<'_, AppState>) -> AppResult<()> {
    state.with_conn(|conn| delete_profile(conn, &id))
}
