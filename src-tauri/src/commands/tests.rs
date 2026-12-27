#![allow(clippy::unwrap_used, clippy::expect_used)]

use super::{kv, profiles, scores, settings, state, stats};
use crate::db::open_in_memory;
use crate::error::AppError;
use crate::models::{ScoreSubmitInput, StateSaveInput};
use rusqlite::Connection;

fn db() -> Connection {
    open_in_memory().expect("in-memory db")
}

fn make_profile(conn: &Connection, name: &str) -> String {
    profiles::create_profile(conn, name, "🦊")
        .expect("create profile")
        .id
}

fn submit(
    conn: &Connection,
    profile: &str,
    score: i64,
    direction: &str,
) -> crate::models::ScoreSubmitResult {
    let input = ScoreSubmitInput {
        profile_id: profile.into(),
        game_id: "sandbox".into(),
        mode: "normal".into(),
        score,
        seed: "s".into(),
        duration_ms: 1000,
        direction: direction.into(),
        meta_json: None,
    };
    scores::submit_score(conn, &input).expect("submit")
}

#[test]
fn profile_create_trims_and_validates() {
    let conn = db();
    let p = profiles::create_profile(&conn, "  Neo  ", "🐼").unwrap();
    assert_eq!(p.nickname, "Neo");
    assert!(matches!(
        profiles::create_profile(&conn, "   ", "x"),
        Err(AppError::Invalid(_))
    ));
    let too_long = "a".repeat(21);
    assert!(matches!(
        profiles::create_profile(&conn, &too_long, "x"),
        Err(AppError::Invalid(_))
    ));
}

#[test]
fn profile_update_and_missing() {
    let conn = db();
    let id = make_profile(&conn, "One");
    let updated = profiles::update_profile(&conn, &id, "Two", "🐙").unwrap();
    assert_eq!(
        (updated.nickname.as_str(), updated.avatar.as_str()),
        ("Two", "🐙")
    );
    assert!(matches!(
        profiles::update_profile(&conn, "nope", "X", "y"),
        Err(AppError::NotFound(_))
    ));
}

#[test]
fn profile_list_is_ordered_by_creation() {
    let conn = db();
    make_profile(&conn, "First");
    make_profile(&conn, "Second");
    let names: Vec<_> = profiles::list_profiles(&conn)
        .unwrap()
        .into_iter()
        .map(|p| p.nickname)
        .collect();
    assert_eq!(names, vec!["First", "Second"]);
}

#[test]
fn last_profile_cannot_be_deleted() {
    let conn = db();
    let only = make_profile(&conn, "Solo");
    assert!(matches!(
        profiles::delete_profile(&conn, &only),
        Err(AppError::Invalid(_))
    ));
    let other = make_profile(&conn, "Duo");
    profiles::delete_profile(&conn, &other).unwrap();
    assert_eq!(profiles::list_profiles(&conn).unwrap().len(), 1);
}

#[test]
fn delete_profile_cascades_all_owned_rows() {
    let conn = db();
    let keep = make_profile(&conn, "Keep");
    let gone = make_profile(&conn, "Gone");
    submit(&conn, &gone, 5, "higher");
    state::save_state(
        &conn,
        &StateSaveInput {
            profile_id: gone.clone(),
            game_id: "sandbox".into(),
            mode: "normal".into(),
            seed: "s".into(),
            state_json: "{}".into(),
        },
    )
    .unwrap();
    kv::set_value(&conn, &gone, "sandbox", "k", "1").unwrap();
    stats::increment_stat(&conn, &gone, "sandbox", "plays", 1).unwrap();
    profiles::delete_profile(&conn, &gone).unwrap();
    for table in ["scores", "game_state", "game_kv", "stats"] {
        let n: i64 = conn
            .query_row(
                &format!("SELECT count(*) FROM {table} WHERE profile_id = ?1"),
                [&gone],
                |r| r.get(0),
            )
            .unwrap();
        assert_eq!(n, 0, "{table} not cascaded");
    }
    assert_eq!(profiles::list_profiles(&conn).unwrap()[0].id, keep);
}

#[test]
fn personal_best_higher_is_better() {
    let conn = db();
    let p = make_profile(&conn, "P");
    let first = submit(&conn, &p, 10, "higher");
    assert!(first.is_personal_best && first.previous_best.is_none());
    let worse = submit(&conn, &p, 5, "higher");
    assert!(!worse.is_personal_best);
    assert_eq!(worse.previous_best, Some(10));
    let better = submit(&conn, &p, 20, "higher");
    assert!(better.is_personal_best && better.previous_best == Some(10));
    assert_eq!(
        scores::best_score(&conn, &p, "sandbox", "normal", "higher").unwrap(),
        Some(20)
    );
}

#[test]
fn personal_best_lower_is_better() {
    let conn = db();
    let p = make_profile(&conn, "P");
    assert!(submit(&conn, &p, 500, "lower").is_personal_best);
    assert!(submit(&conn, &p, 300, "lower").is_personal_best);
    assert!(!submit(&conn, &p, 400, "lower").is_personal_best);
    assert_eq!(
        scores::best_score(&conn, &p, "sandbox", "normal", "lower").unwrap(),
        Some(300)
    );
}

#[test]
fn best_score_is_none_without_runs() {
    let conn = db();
    let p = make_profile(&conn, "P");
    assert_eq!(
        scores::best_score(&conn, &p, "sandbox", "normal", "higher").unwrap(),
        None
    );
}

#[test]
fn history_is_newest_first_and_limit_clamped() {
    let conn = db();
    let p = make_profile(&conn, "P");
    for s in 1..=3 {
        submit(&conn, &p, s, "higher");
    }
    let rows = scores::score_history_rows(&conn, &p, "sandbox", "normal", 2).unwrap();
    assert_eq!(rows.iter().map(|r| r.score).collect::<Vec<_>>(), vec![3, 2]);
    assert_eq!(
        scores::score_history_rows(&conn, &p, "sandbox", "normal", 0)
            .unwrap()
            .len(),
        1
    );
    assert_eq!(
        scores::score_history_rows(&conn, &p, "sandbox", "normal", 9999)
            .unwrap()
            .len(),
        3
    );
}

#[test]
fn top_keeps_each_players_best_and_clamps() {
    let conn = db();
    let a = make_profile(&conn, "Ann");
    let b = make_profile(&conn, "Bob");
    submit(&conn, &a, 10, "higher");
    submit(&conn, &b, 30, "higher");
    submit(&conn, &a, 20, "higher");
    let top = scores::top_scores(&conn, "sandbox", "normal", "higher", 10).unwrap();
    assert_eq!(
        top.iter().map(|r| r.score).collect::<Vec<_>>(),
        vec![30, 20]
    );
    assert_eq!(top[0].nickname, "Bob");
    assert_eq!(top[0].profile_id, b);
    let asc = scores::top_scores(&conn, "sandbox", "normal", "lower", 10).unwrap();
    assert_eq!(
        asc.iter().map(|r| r.score).collect::<Vec<_>>(),
        vec![10, 30]
    );
    assert_eq!(
        scores::top_scores(&conn, "sandbox", "normal", "higher", 0)
            .unwrap()
            .len(),
        1
    );
    for n in 0..60 {
        let p = make_profile(&conn, &format!("P{n}"));
        submit(&conn, &p, 1, "higher");
    }
    assert_eq!(
        scores::top_scores(&conn, "sandbox", "normal", "higher", 500)
            .unwrap()
            .len(),
        50
    );
}

#[test]
fn central_board_ranks_players_by_total_xp() {
    let conn = db();
    let a = make_profile(&conn, "Ann");
    let b = make_profile(&conn, "Bob");
    let c = make_profile(&conn, "Cy");
    stats::increment_stat(&conn, &a, scores::CENTRAL_GAME_ID, "xp", 500).unwrap();
    stats::increment_stat(&conn, &a, scores::CENTRAL_GAME_ID, "runs", 4).unwrap();
    stats::increment_stat(&conn, &b, scores::CENTRAL_GAME_ID, "xp", 900).unwrap();
    stats::increment_stat(&conn, &a, scores::CENTRAL_GAME_ID, "xp", 600).unwrap();
    let board = scores::central_top(&conn, 10).unwrap();
    assert_eq!(
        board
            .iter()
            .map(|r| (r.nickname.as_str(), r.xp))
            .collect::<Vec<_>>(),
        vec![("Ann", 1100), ("Bob", 900)]
    );
    assert_eq!(board[0].runs, 4);
    assert!(board.iter().all(|r| r.profile_id != c));
}

#[test]
fn state_save_load_clear_roundtrip() {
    let conn = db();
    let p = make_profile(&conn, "P");
    assert!(state::load_state(&conn, &p, "sandbox").unwrap().is_none());
    let save = |json: &str| StateSaveInput {
        profile_id: p.clone(),
        game_id: "sandbox".into(),
        mode: "normal".into(),
        seed: "abc".into(),
        state_json: json.into(),
    };
    state::save_state(&conn, &save("{\"a\":1}")).unwrap();
    state::save_state(&conn, &save("{\"a\":2}")).unwrap();
    let loaded = state::load_state(&conn, &p, "sandbox").unwrap().unwrap();
    assert_eq!(
        (loaded.seed.as_str(), loaded.state_json.as_str()),
        ("abc", "{\"a\":2}")
    );
    state::clear_state(&conn, &p, "sandbox").unwrap();
    assert!(state::load_state(&conn, &p, "sandbox").unwrap().is_none());
}

#[test]
fn kv_roundtrip_namespacing_and_limits() {
    let conn = db();
    let p = make_profile(&conn, "P");
    assert_eq!(kv::get_value(&conn, &p, "g1", "k").unwrap(), None);
    kv::set_value(&conn, &p, "g1", "k", "1").unwrap();
    kv::set_value(&conn, &p, "g1", "k", "2").unwrap();
    assert_eq!(
        kv::get_value(&conn, &p, "g1", "k").unwrap().as_deref(),
        Some("2")
    );
    assert_eq!(kv::get_value(&conn, &p, "g2", "k").unwrap(), None);
    kv::remove_value(&conn, &p, "g1", "k").unwrap();
    assert_eq!(kv::get_value(&conn, &p, "g1", "k").unwrap(), None);
    let long_key = "k".repeat(65);
    assert!(matches!(
        kv::set_value(&conn, &p, "g", &long_key, "1"),
        Err(AppError::Invalid(_))
    ));
    let big = "v".repeat(64 * 1024 + 1);
    assert!(matches!(
        kv::set_value(&conn, &p, "g", "k", &big),
        Err(AppError::Invalid(_))
    ));
    assert!(kv::set_value(&conn, &p, "g", &"k".repeat(64), &"v".repeat(64 * 1024)).is_ok());
}

#[test]
fn stats_increment_accumulates() {
    let conn = db();
    let p = make_profile(&conn, "P");
    assert_eq!(
        stats::increment_stat(&conn, &p, "sandbox", "plays", 1).unwrap(),
        1
    );
    assert_eq!(
        stats::increment_stat(&conn, &p, "sandbox", "plays", 2).unwrap(),
        3
    );
    assert_eq!(
        stats::all_stats(&conn, &p, "sandbox").unwrap().get("plays"),
        Some(&3)
    );
}

#[test]
fn settings_upsert_and_reset_all_data() {
    let conn = db();
    settings::set_setting(&conn, "music_volume", "0.5").unwrap();
    settings::set_setting(&conn, "music_volume", "0.9").unwrap();
    assert_eq!(
        settings::all_settings(&conn).unwrap()["music_volume"],
        "0.9"
    );
    let p = make_profile(&conn, "P");
    submit(&conn, &p, 1, "higher");
    settings::wipe_all_data(&conn).unwrap();
    assert!(settings::all_settings(&conn).unwrap().is_empty());
    assert!(profiles::list_profiles(&conn).unwrap().is_empty());
    let n: i64 = conn
        .query_row("SELECT count(*) FROM scores", [], |r| r.get(0))
        .unwrap();
    assert_eq!(n, 0);
}
