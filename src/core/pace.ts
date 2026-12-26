/** How much of its beauty the picture keeps. */
export interface Look {
  /** What part of the pixels is drawn. The browser makes the picture large again. */
  readonly pixels: number;
  /** Far things are soft, as in a photo of a miniature. */
  readonly hasLens: boolean;
  /** Forest and meadow have fewer leaves and blades. */
  readonly isPlain: boolean;
  /** So much time one picture needs, compared with full beauty. Measured on the graphics card. */
  readonly work: number;
}

export const FULL_BEAUTY: Look = { pixels: 1, hasLens: true, isPlain: false, work: 1 };
/**
 * From the most beautiful one to the simplest one. Fewer leaves and blades save the most and are hardly noticed,
 * so they come first.
 */
const LOOKS: readonly Look[] = [
  FULL_BEAUTY,
  { pixels: 1, hasLens: true, isPlain: true, work: 0.66 },
  { pixels: 0.7, hasLens: true, isPlain: true, work: 0.55 },
  { pixels: 0.7, hasLens: false, isPlain: true, work: 0.46 },
  { pixels: 0.45, hasLens: false, isPlain: true, work: 0.36 },
  { pixels: 0.3, hasLens: false, isPlain: true, work: 0.28 },
];

/** So many pictures are watched before anything is decided. */
const WATCHED = 10;
/**
 * A screen shows a new picture every 16.7 milliseconds, and the browser needs some of them for itself.
 * More beauty is only allowed if there is time to spare, otherwise the look would change all the time.
 */
const LONGEST = { now: 13.5, forMore: 10 };
/** After so many pictures with time to spare the next better look comes. */
const PATIENCE = 600;
/** In the rehearsal nothing was in the way. The world cannot be much easier to draw than it was there. */
const TRUST = 0.8;

const isQuickEnough = (atFullBeauty: number, longest: number) => (look: Look) =>
  atFullBeauty * look.work <= longest;

/**
 * Gives every picture as much beauty as the graphics card has time for. It asks the card itself and does not
 * look at the pictures per second: some browsers show only 30 of them to save the battery, and then a simpler
 * picture helps nobody.
 */
export class Pace {
  #at: number;
  #times: number[] = [];
  #spare = 0;
  readonly #least: number;

  /** `rehearsed` says how many milliseconds the card needs for one picture of the finished world in full beauty. */
  constructor(rehearsed: number) {
    this.#at = this.#mostBeautiful(rehearsed);
    this.#least = rehearsed * TRUST;
  }

  /** How to draw the next picture. */
  get look(): Look {
    return LOOKS[this.#at] ?? FULL_BEAUTY;
  }

  /** Takes the milliseconds that the graphics card has needed for one picture. */
  take(milliseconds: number): void {
    this.#times.push(milliseconds);
    if (this.#times.length < WATCHED) return;
    // The one in the middle. A single slow picture says nothing.
    const usual = this.#times.sort((a, b) => a - b)[WATCHED / 2] ?? 0;
    this.#times = [];
    const atFullBeauty = usual / this.look.work;
    const better = LOOKS[this.#at - 1];
    if (usual > LONGEST.now) {
      this.#at = Math.max(this.#at, this.#mostBeautiful(atFullBeauty));
      this.#spare = 0;
    } else if (
      better &&
      isQuickEnough(Math.max(atFullBeauty, this.#least), LONGEST.forMore)(better)
    ) {
      this.#spare += WATCHED;
    } else this.#spare = 0;
    if (this.#spare < PATIENCE) return;
    this.#spare = 0;
    this.#at--;
  }

  /** The best look that is quick enough, or the simplest one. */
  #mostBeautiful(atFullBeauty: number): number {
    const first = LOOKS.findIndex(isQuickEnough(atFullBeauty, LONGEST.now));
    return first === -1 ? LOOKS.length - 1 : first;
  }
}
