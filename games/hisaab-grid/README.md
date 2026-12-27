# @games/hisaab-grid

Hisaab Grid: a maths crossword. Rows and columns are equations (`a + b = c`, later `a × b − c = d`) that cross each other;
some numbers are missing. Drop the tiles into the empty squares so every equation holds (multiplication and division
first). Any fill that makes all the equations true counts.

Modes: Classic (levels, three mistakes), Blitz (90 seconds, solves add time) and Daily (five puzzles, same for everyone).
Run rules come from `@halo/game-utils` (`puzzle-run`).

- `pnpm test` - unit tests (generator, rules, saving)
- `pnpm typecheck`
