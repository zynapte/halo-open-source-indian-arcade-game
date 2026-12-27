# Project status

## Not verified
- iOS on a real device, including Sign in with Apple and local multiplayer discovery.
- Local multiplayer discovery on real Android devices.
- Cold start, back gesture, resume after kill and performance across a range of devices.
- Game balance: scores and mastery thresholds are estimates, not playtested.

## Not built
- Native Firebase on iOS (analytics, crash reports, push).
- `halo://join` deep-link registration ([local multiplayer](../architecture/p2p.md)).
- Features that need a server or backend code: periodic leaderboard payouts, clubs, referrals, internet multiplayer,
  live streaming.

## Open decisions
- Carrom, Chain Battle and Tic Tac Toe have a daily mode that is not in `launchModes` (a game shows at most three).
  Which mode should each replace?
- What should Arrow Escape, Brick Breaker, Memory, Nukkad Nawab, Oinkfall and Prime Ninja report as `level` and
  `cleared`? Endless games have no "cleared".

## Known issues
- `cargo deny check advisories` still fails on `libsqlite3-sys` (RUSTSEC-2026-0459), so the `rust` CI job is expected to
  fail. The fix needs a major `rusqlite` and `rusqlite_migration` upgrade, which touches the player database.
