import { bootGame } from '@halo/platform-core';
import * as game from '@playable/game';
import { facebookAdapter } from './adapter';

bootGame({ adapter: facebookAdapter, game, mode: __GAME_MODE__ }).catch((error) => {
  console.error(error);
});
