/** So many pictures are watched before anything is decided. */
const WATCHED = 45;
/** One picture may take so many milliseconds. Slower does not feel smooth. */
const SLOW = 21;
/** A pause, for example in a hidden tab, says nothing about the speed. */
const PAUSE = 250;
/** If the simplest picture saves less than this, it is not the picture that is slow. */
const SAVES = 0.15;

export const FULL_BEAUTY = { hasLens: true, pixels: 1 } as const;
/** From full beauty to the simplest picture: through the lens or not, and what part of the pixels is drawn. */
export const LOOKS = [
  FULL_BEAUTY,
  { hasLens: true, pixels: 0.6 },
  { hasLens: false, pixels: 0.6 },
  { hasLens: false, pixels: 0.35 },
] as const;
export type Look = (typeof LOOKS)[number];

/** Watches how long the pictures take. On a slow computer it makes them simpler, step by step. */
export class Pace {
  #look = 0;
  #times: number[] = [];
  /** How long one picture took in full beauty. */
  #atFirst = 0;
  #isGivenUp = false;

  /** Takes the time that the last picture took and returns how to draw the next one. */
  take(milliseconds: number): Look {
    if (!this.#isGivenUp && milliseconds < PAUSE) this.#times.push(milliseconds);
    if (this.#times.length === WATCHED) this.#decide();
    return LOOKS[this.#look] ?? FULL_BEAUTY;
  }

  #decide(): void {
    const usual = this.#times.sort((a, b) => a - b)[Math.floor(WATCHED / 2)] ?? 0;
    this.#times = [];
    if (usual < SLOW) return;
    if (this.#look === 0) this.#atFirst = usual;
    if (this.#look < LOOKS.length - 1) this.#look++;
    else if (usual > this.#atFirst * (1 - SAVES)) {
      // Some browsers draw only 30 pictures per second to save the battery. Then beauty costs nothing.
      this.#look = 0;
      this.#isGivenUp = true;
    }
  }
}
