/** The game moves in equal steps, so it behaves the same on every screen. */
export const STEP_SECONDS = 1 / 60;

/** After a long pause, for example in a hidden tab, the game does not try to catch up. */
const LONGEST_PAUSE_SECONDS = 0.1;

const ROUNDING = 1e-9;

export class StepCounter {
  #waiting = 0;

  /** Takes the time that has passed and returns how many whole steps to play now. */
  take(passedSeconds: number): number {
    this.#waiting += Math.min(Math.max(passedSeconds, 0), LONGEST_PAUSE_SECONDS);
    const steps = Math.floor(this.#waiting / STEP_SECONDS + ROUNDING);
    this.#waiting = Math.max(0, this.#waiting - steps * STEP_SECONDS);
    return steps;
  }

  /** How far the game is on its way to the next step, from 0 to 1. Keeps movement smooth. */
  get share(): number {
    return this.#waiting / STEP_SECONDS;
  }
}
