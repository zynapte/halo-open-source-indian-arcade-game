import { bootGame } from '@halo/platform-core';
import * as game from '@playable/game';
import { youtubeAdapter } from './adapter';

bootGame({ adapter: youtubeAdapter, game, mode: __GAME_MODE__ }).catch((error) => {
  console.error(error);
  youtubeAdapter.logError();
});
