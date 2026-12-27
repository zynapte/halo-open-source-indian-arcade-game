/** How many lives a player has inside one run: Relaxed (5), Standard (the game's own) or Hardcore (1). */
export type LivesMode = 'relaxed' | 'standard' | 'hardcore';

/** Home screen shelves, in the order they are shown. */
export type GameCategory = 'street' | 'puzzle' | 'maths' | 'word' | 'arcade' | 'versus';

export interface GameMode {
  id: string;
  name: string;
  description?: string;
}

export interface GameManifest {
  id: string; // kebab-case /^[a-z0-9-]{3,32}$/ ; immutable; DB key
  name: string;
  tagline: string; // <= 40 chars
  category: GameCategory;
  version: string; // semver of the game
  sdkVersion: string; // semver range, e.g. "^1.0.0"
  icon: string; // icon name shown on the generated cover (see @halo/ui icons)
  credits?: string; // attribution shown in Settings > Credits
  accent: string; // hex colour, e.g. "#7C5CFF"
  coverImage?: string; // optional asset URL; otherwise gradient + icon cover
  scoring: {
    direction: 'higher' | 'lower';
    unit: string;
    format: 'int' | 'time-ms';
  };
  modes: GameMode[]; // >= 1; first = default
  /**
   * Set when one mode is a ladder of levels: the shell lets the player start on any level up to the newest unlocked
   * one. Without `count` the ladder never ends. `progressKey` is the storage key the game's `CampaignProgress` uses.
   */
  levels?: { mode: string; progressKey: string; count?: number };
  /** Mode ids offered in the picker and leaderboards at launch (others stay in the game but are hidden). Default: all. */
  launchModes?: string[];
  /** Set when the game has in-run lives and supports the lives modes. `base` is its Standard lives (or strikes). */
  lives?: {
    base: number;
    /** Mode ids where lives matter (default: all). In the others every run is Standard and no offer is made. */
    modes?: string[];
  };
  tier: 'free' | 'premium';
  status: 'live' | 'coming-soon';
  debugOnly?: boolean;
}

/** Whether a run of this mode uses the lives modes (and so can be Hardcore or Relaxed). */
export function usesLivesMode(manifest: GameManifest, mode: string): boolean {
  const lives = manifest.lives;
  return lives !== undefined && (lives.modes === undefined || lives.modes.includes(mode));
}

/** The modes players see: the launch list when the game sets one, otherwise every mode. The first is the default. */
export function offeredModes(manifest: GameManifest): GameMode[] {
  const wanted = manifest.launchModes;
  if (!wanted || wanted.length === 0) return manifest.modes;
  const shown = manifest.modes.filter((m) => wanted.includes(m.id));
  return shown.length > 0 ? shown : manifest.modes;
}
