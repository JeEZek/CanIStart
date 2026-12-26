/** How much of its beauty the picture keeps. */
export interface Look {
  /** What part of the pixels is drawn. The browser makes the picture large again. */
  readonly pixels: number;
  /** Far things are soft, as in a photo of a miniature. */
  readonly hasLens: boolean;
  /** So much time one picture needs, compared with full beauty. Measured on the graphics card. */
  readonly work: number;
}

export const FULL_BEAUTY: Look = { pixels: 1, hasLens: true, work: 1 };
/** From the most beautiful one to the simplest one. */
const LOOKS: readonly Look[] = [
  FULL_BEAUTY,
  { pixels: 0.7, hasLens: true, work: 0.77 },
  { pixels: 0.7, hasLens: false, work: 0.6 },
  { pixels: 0.5, hasLens: false, work: 0.4 },
  { pixels: 0.33, hasLens: false, work: 0.3 },
];

/** So many pictures are watched before anything is decided. */
const WATCHED = 10;
/** A screen shows a new picture every 16.7 milliseconds, and the browser needs some of them for itself. */
const LONGEST = 13.5;

/**
 * Gives every picture as much beauty as the graphics card has time for. It asks the card itself and does not
 * look at the pictures per second: some browsers show only 30 of them to save the battery, and then a simpler
 * picture helps nobody.
 */
export class Pace {
  #at: number;
  #times: number[] = [];

  /** `rehearsed` says how many milliseconds the card needs for one picture of the finished world in full beauty. */
  constructor(rehearsed: number) {
    this.#at = this.#mostBeautiful(rehearsed);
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
    if (usual <= LONGEST) return;
    this.#at = Math.max(this.#at, this.#mostBeautiful(usual / this.look.work));
  }

  /** The best look that is quick enough, or the simplest one. */
  #mostBeautiful(atFullBeauty: number): number {
    const first = LOOKS.findIndex(({ work }) => atFullBeauty * work <= LONGEST);
    return first === -1 ? LOOKS.length - 1 : first;
  }
}
