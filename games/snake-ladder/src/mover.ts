import { CONFIG } from './config';
import { cellOf } from './logic/board';

export interface Spot {
  col: number;
  row: number;
}

/** How a token should be drawn this frame: height off the ground, size and rotation. */
export interface Pose {
  lift: number;
  scale: number;
  spin: number;
}

export interface Landing {
  who: number;
  spot: Spot;
}

type Via = 'ladder' | 'snake' | null;

interface Track {
  waypoints: Spot[];
  /** Index of the waypoint being walked toward. */
  leg: number;
  elapsed: number;
  /** Number of single-square hops before the final slide. */
  hops: number;
  via: Via;
}

const SLIDE_MS = 520;
const HOP_LIFT = 0.42;
const FLAT: Pose = { lift: 0, scale: 1, spin: 0 };
const TAU = Math.PI * 2;

/** Walks a token across the board one square at a time, then slides it along a snake or ladder. */
export class Mover {
  private spots: Spot[] = [];
  private tracks: (Track | null)[] = [];
  private landings: Landing[] = [];

  get busy(): boolean {
    return this.tracks.some((t) => t !== null);
  }

  spot(who: number): Spot {
    return this.spots[who] ?? cellOf(1);
  }

  /** Put a token straight onto a square (0 means waiting off the board, left of square 1). */
  place(who: number, square: number): void {
    const cell = cellOf(square);
    this.spots[who] = square === 0 ? { col: -0.8, row: 0 } : cell;
    this.tracks[who] = null;
  }

  /** Hop from `from` to `landed` square by square, then slide to `to` when it differs. */
  walk(who: number, move: { from: number; landed: number; to: number }): void {
    const waypoints: Spot[] = [];
    for (let s = move.from + 1; s <= move.landed; s++) waypoints.push(cellOf(s));
    const slide = move.to !== move.landed;
    const hops = waypoints.length;
    if (slide) waypoints.push(cellOf(move.to));
    if (waypoints.length === 0) return;
    const via: Via = !slide ? null : move.to < move.landed ? 'snake' : 'ladder';
    this.tracks[who] = { waypoints, leg: 0, elapsed: 0, hops, via };
  }

  /** Squares tokens finished hopping onto since the last call (for dust puffs). */
  takeLandings(): Landing[] {
    return this.landings.splice(0);
  }

  /** Which kind of slide a token is on right now, for trails and bite effects. */
  sliding(who: number): Via {
    const t = this.tracks[who];
    return t && t.leg >= t.hops ? t.via : null;
  }

  pose(who: number): Pose {
    const t = this.tracks[who];
    if (!t) return FLAT;
    const progress = Math.min(1, t.elapsed / this.legMs(t, t.leg));
    if (t.leg < t.hops) return { lift: Math.sin(progress * Math.PI) * HOP_LIFT, scale: 1, spin: 0 };
    if (t.via === 'snake') {
      return { lift: 0, scale: 1 - 0.35 * Math.sin(progress * Math.PI), spin: progress * TAU * 2 };
    }
    return {
      lift: Math.sin(progress * Math.PI) * 0.15,
      scale: 1 + 0.15 * Math.sin(progress * Math.PI),
      spin: 0,
    };
  }

  update(dtMs: number): void {
    this.tracks.forEach((_, who) => this.advance(who, dtMs));
  }

  private legMs(track: Track, leg: number): number {
    return leg >= track.hops ? SLIDE_MS : CONFIG.hopMs;
  }

  private advance(who: number, dtMs: number): void {
    const track = this.tracks[who];
    if (!track) return;
    track.elapsed += dtMs;
    let from = this.spot(who);
    while (track.leg < track.waypoints.length) {
      const total = this.legMs(track, track.leg);
      const to = track.waypoints[track.leg] as Spot;
      if (track.elapsed < total) {
        const t = track.elapsed / total;
        this.spots[who] = {
          col: from.col + (to.col - from.col) * t,
          row: from.row + (to.row - from.row) * t,
        };
        return;
      }
      track.elapsed -= total;
      from = to;
      this.spots[who] = to;
      if (track.leg < track.hops) this.landings.push({ who, spot: to });
      track.leg++;
    }
    this.tracks[who] = null;
  }
}
