import type { Move } from './logic/game';
import type { Mover, Spot } from './mover';
import { centre, type Geometry, type Strike } from './view/board-view';
import { Fx } from './view/fx';

const BITE_RAMP_MS = 120;
const BITE_FADE_MS = 400;
const DUST = 'rgba(255,255,255,0.75)';

/** Watches a move play out and turns it into effects: dust on landing, bite flash, ladder sparks. */
export class Director {
  readonly fx = new Fx();
  strike: Strike | null = null;
  private biter = -1;
  private bitten = false;

  /** A new move started. */
  onMove(move: Move): void {
    if (move.via !== 'snake') return;
    this.strike = { head: move.landed, amount: 0 };
    this.biter = move.who;
    this.bitten = false;
  }

  update(dtMs: number, mover: Mover, geo: Geometry | undefined): void {
    this.fx.update(dtMs);
    if (!geo) return;
    const at = (spot: Spot) => centre(geo, spot);
    mover.takeLandings().forEach((l) => this.fx.burst(at(l.spot), DUST, 4, 40));
    this.sparkLadders(mover, at);
    this.updateStrike(dtMs, mover, geo);
  }

  private sparkLadders(mover: Mover, at: (s: Spot) => { x: number; y: number }): void {
    for (let who = 0; who < 4; who += 1) {
      if (mover.sliding(who) === 'ladder') this.fx.spark(at(mover.spot(who)), '#FFD23F');
    }
  }

  private updateStrike(dtMs: number, mover: Mover, geo: Geometry): void {
    const s = this.strike;
    if (!s) return;
    const biting = mover.sliding(this.biter) === 'snake';
    if (biting && !this.bitten) {
      this.bitten = true;
      this.fx.burst(centre(geo, mover.spot(this.biter)), '#F43F5E', 14, 120);
    }
    s.amount = biting
      ? Math.min(1, s.amount + dtMs / BITE_RAMP_MS)
      : s.amount - dtMs / BITE_FADE_MS;
    if (!biting && !mover.busy && s.amount <= 0) this.strike = null;
  }
}
