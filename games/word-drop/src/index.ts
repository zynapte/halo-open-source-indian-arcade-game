import type { Game, GameContext } from '@halo/game-sdk';
import { loadDictionary } from './logic/dictionary';
import { manifest } from './manifest';
import { WordDropGame } from './word-drop-game';

export { manifest };

/** The game, which waits for the word list (a few small chunks) before it mounts. */
class WordDropEntry extends WordDropGame implements Game {
  override async mount(ctx: GameContext): Promise<void> {
    await loadDictionary();
    await super.mount(ctx);
  }
}

export function createGame(): Game {
  return new WordDropEntry();
}

export default createGame;
