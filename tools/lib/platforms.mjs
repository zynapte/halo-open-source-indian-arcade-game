const MIB = 1024 * 1024;
const KIB = 1024;

/**
 * Per-platform packaging rules. `limits` entries are `null` when the platform has no such rule:
 * a "must" limit fails the build, a "should" limit only warns.
 */
export const PLATFORMS = {
  youtube: {
    label: 'YouTube Playable',
    filter: '@halo/youtube-playable',
    // https://developers.google.com/youtube/gaming/playables (stability + integration requirements)
    rules: {
      sdk: {
        label: 'Playables SDK',
        pattern: /<script[^>]+src=["']https:\/\/www\.youtube\.com\/game_api\/v1["']/,
        host: 'youtube.com',
      },
      limits: {
        fileMust: 30 * MIB,
        fileShould: 512 * KIB,
        totalMust: 250 * MIB,
        initialMust: 30 * MIB,
        initialShould: 15 * MIB,
        files: 8000,
      },
      strictNames: true,
      requiredFiles: [],
    },
    next: 'Run the Playables SDK Test Suite on the zip, then upload it in the Playables Developer Portal.',
  },
  telegram: {
    label: 'Telegram Mini App',
    filter: '@halo/telegram-game',
    rules: {
      sdk: {
        label: 'Telegram Web App SDK',
        pattern: /<script[^>]+src=["']https:\/\/telegram\.org\/js\/telegram-web-app\.js["']/,
        host: 'telegram.org',
      },
      limits: { initialShould: 5 * MIB },
      strictNames: false,
      requiredFiles: [],
    },
    next:
      'Host the bundle folder (or unzip the zip) on any HTTPS static host, then register its URL with ' +
      '@BotFather (/newapp, or /newgame for a Telegram Game).',
  },
  facebook: {
    label: 'Facebook Instant Game',
    filter: '@halo/facebook-game',
    rules: {
      sdk: {
        label: 'Instant Games SDK',
        pattern: /<script[^>]+src=["']https:\/\/connect\.facebook\.net\/[^"']*fbinstant[^"']*["']/,
        host: 'facebook.net',
      },
      limits: { totalMust: 200 * MIB, initialShould: 5 * MIB },
      strictNames: false,
      requiredFiles: [
        {
          path: 'fbapp-config.json',
          validate: (text) => {
            try {
              return JSON.parse(text)?.instant_games ? null : 'missing "instant_games"';
            } catch {
              return 'is not valid JSON';
            }
          },
        },
      ],
    },
    next:
      'Upload the zip under App Dashboard > Instant Games > Web Hosting, create a leaderboard named ' +
      '<game-id>_<mode> for each scored mode, then test and submit for review.',
  },
};
