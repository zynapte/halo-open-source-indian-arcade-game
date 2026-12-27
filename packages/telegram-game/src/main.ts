import { bootGame } from '@halo/platform-core';
import * as game from '@playable/game';
import { telegramAdapter } from './adapter';

bootGame({ adapter: telegramAdapter, game, mode: __GAME_MODE__ }).catch((error) => {
  console.error(error);
});
