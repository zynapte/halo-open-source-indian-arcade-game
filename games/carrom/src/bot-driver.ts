import { pullForVelocity } from './aiming';
import { AI_CONFIGS, CONFIG } from './config';
import { computeAIShot, type AIShot } from './logic/ai';
import { getPlayer, teamColor, type GameState } from './logic/carrom-state';
import type { Vec } from './logic/frame';

export interface BotStep {
  /** Slider position (0..1) the bot has chosen, once it has a plan. */
  ratio: number | null;
  /** Aim band to show while the bot lines up. */
  pull: Vec | null;
  /** Set on the frame the bot flicks. */
  shot: AIShot | null;
}

/** Runs the bot's turn: plan once, slide to the spot, show the aim, then flick after a short think. */
export class BotDriver {
  private plan: AIShot | null = null;
  private ms = 0;

  reset(): void {
    this.plan = null;
    this.ms = 0;
  }

  step(state: GameState, dtMs: number): BotStep {
    this.ms += dtMs;
    const player = getPlayer(state, state.activePlayer);
    const delay = AI_CONFIGS[state.aiDifficulty].delayMs;
    let ratio: number | null = null;
    if (!this.plan) {
      const seat = { side: player.side, team: teamColor(player.team) };
      this.plan = computeAIShot(state.pieces, seat, state.aiDifficulty);
      ratio =
        (this.plan.sliderX - CONFIG.baselineMinX) / (CONFIG.baselineMaxX - CONFIG.baselineMinX);
    }
    const plan = this.plan;
    const aiming = this.ms > delay * 0.45;
    const pull = aiming ? pullForVelocity(plan.vx, plan.vy) : null;
    if (this.ms < delay) return { ratio, pull, shot: null };
    this.reset();
    return { ratio, pull, shot: plan };
  }
}
