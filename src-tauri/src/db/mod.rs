use crate::error::AppResult;
use rusqlite::Connection;
use rusqlite_migration::{Migrations, M};
use std::path::Path;

const MIGRATION_0001: &str = include_str!("migrations/0001_init.sql");

pub fn get_migrations() -> Migrations<'static> {
    Migrations::new(vec![M::up(MIGRATION_0001)])
}

pub fn open(path: &Path) -> AppResult<Connection> {
    let mut conn = Connection::open(path)?;
    init_connection(&mut conn)?;
    Ok(conn)
}

#[allow(dead_code)]
pub fn open_in_memory() -> AppResult<Connection> {
    let mut conn = Connection::open_in_memory()?;
    init_connection(&mut conn)?;
    Ok(conn)
}

fn init_connection(conn: &mut Connection) -> AppResult<()> {
    conn.execute_batch("PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;")?;
    let migrations = get_migrations();
    migrations.to_latest(conn)?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_migrations_apply_successfully() {
        let conn = open_in_memory().expect("failed to open in memory db");
        let migrations = get_migrations();
        assert!(migrations.validate().is_ok());
        let table_count: i64 = conn
            .query_row(
                "SELECT count(*) FROM sqlite_master WHERE type='table' AND name='profiles'",
                [],
                |r| r.get(0),
            )
            .expect("query failed");
        assert_eq!(table_count, 1);
    }
}
