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
/** A screen shows a new picture every 16.7 milliseconds. If more pass between two pictures, some of them come too late. */
const LATE = 18.5;
/** A card that draws nearly all the time has no time to spare. */
const BUSY = 0.8;
/** One picture should need less than this. The browser needs the rest of the 16.7 milliseconds for itself. */
const LONGEST = 13.5;
/** After so many pictures in time the next better look is tried. After every mistake it takes twice as long. */
const PATIENCE = 600;

const middle = (times: number[]) => times.sort((a, b) => a - b)[times.length >> 1] ?? 0;

/**
 * Gives every picture as much beauty as there is time for. It becomes simpler only if the pictures come too late and
 * the graphics card is busy all the time. If the card is not, a simpler picture helps nobody: some browsers show only
 * 30 pictures per second to save the battery. And a card that has little to do slows down by itself,
 * so its time alone says nothing.
 */
export class Pace {
  #at: number;
  /** In the rehearsal nothing was in the way, so it never becomes more beautiful than that. */
  readonly #best: number;
  #card: number[] = [];
  #between: number[] = [];
  #inTime = 0;
  #patience = PATIENCE;
  #isTrying = false;

  /** `rehearsed` says how many milliseconds the card needs for one picture of the finished world in full beauty. */
  constructor(rehearsed: number) {
    this.#best = this.#at = this.#mostBeautiful(rehearsed);
  }

  /** How to draw the next picture. */
  get look(): Look {
    return LOOKS[this.#at] ?? FULL_BEAUTY;
  }

  /** `card` is how many milliseconds the graphics card has drawn, `between` how many have passed since the picture before. */
  take(card: number, between: number): void {
    this.#card.push(card);
    this.#between.push(between);
    if (this.#card.length < WATCHED) return;
    // A single slow picture says nothing, so the slowest one does not count.
    const quicker = this.#between.sort((a, b) => a - b).slice(0, -1);
    const usual = quicker.reduce((sum, one) => sum + one, 0) / quicker.length;
    const drawing = middle(this.#card);
    this.#card = [];
    this.#between = [];
    if (usual <= LATE) this.#goOn();
    else if (drawing > usual * BUSY) this.#hurry(drawing / this.look.work);
  }

  #goOn(): void {
    this.#inTime += WATCHED;
    if (this.#inTime < this.#patience) return;
    this.#inTime = 0;
    this.#isTrying = this.#at > this.#best;
    if (this.#isTrying) this.#at--;
  }

  #hurry(atFullBeauty: number): void {
    const simpler = Math.min(LOOKS.length - 1, this.#at + 1);
    // After a try that was too slow the look before it is right.
    this.#at = this.#isTrying ? simpler : Math.max(simpler, this.#mostBeautiful(atFullBeauty));
    if (this.#isTrying) this.#patience *= 2;
    this.#isTrying = false;
    this.#inTime = 0;
  }

  /** The best look that is quick enough, or the simplest one. */
  #mostBeautiful(atFullBeauty: number): number {
    const first = LOOKS.findIndex(({ work }) => atFullBeauty * work <= LONGEST);
    return first === -1 ? LOOKS.length - 1 : first;
  }
}
