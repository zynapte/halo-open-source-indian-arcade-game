export interface AutoRepeatTiming {
  /** Wait before repeating starts (delayed auto-shift). */
  dasMs: number;
  /** Time between repeats once started (auto-repeat rate). */
  arrMs: number;
}

/** Hold-to-repeat: fires once on press, again after `dasMs`, then every `arrMs` while held. */
export class AutoRepeat {
  private active = false;
  private elapsed = 0;
  private repeating = false;

  constructor(private readonly timing: AutoRepeatTiming) {}

  get pressed(): boolean {
    return this.active;
  }

  press(fire: () => void): void {
    if (this.active) return;
    this.active = true;
    this.elapsed = 0;
    this.repeating = false;
    fire();
  }

  release(): void {
    this.active = false;
  }

  update(dtMs: number, fire: () => void): void {
    if (!this.active) return;
    this.elapsed += dtMs;
    let delay = this.repeating ? this.timing.arrMs : this.timing.dasMs;
    while (this.elapsed >= delay) {
      this.elapsed -= delay;
      this.repeating = true;
      delay = this.timing.arrMs;
      fire();
    }
  }
}
