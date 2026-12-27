# @games/ankfall

Steer falling number pairs (and the odd operator) into a 5 x 9 well.

## Rules
- Touching tiles with the **same number** merge into one tile worth the **sum** (three 2s become a 6). Merged tiles fall and can merge again; every pass raises the chain multiplier.
- **Operators** fall alone and change the top tile of the column they land on: x2, /2 (even numbers only) and +1.
- Any tile that reaches the **target** (16, then 32, 64 ...) is cashed out for bonus points and the target doubles.
- A new piece that has no room ends the run. Level (and speed) rise every 10 pieces.
- Daily mode deals the same piece order for everyone that day; piece `n` comes from `rng.fork('piece-n')`.

## Controls
Tap rotates, drag slides the piece, a fast flick down drops it, or use the on-screen pad (hold left/right/down to repeat). Keys: arrows/WASD, space to drop.

## Code map
`src/logic` is pure and immutable (`board`, `resolve`, `piece`, `game`, `persistence`); `src/view` has the layout, a `TweenRunner` driven `stage`, drawing and the DOM pad.
