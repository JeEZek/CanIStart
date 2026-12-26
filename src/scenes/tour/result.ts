export type Part = 'waits' | 'builds' | 'runs' | 'ends';

/** How smooth it was. Everything but the first and the last number is in frames per second. */
export interface Speed {
  readonly pictures: number;
  readonly average: number;
  readonly slowestSecond: number;
  /** The average of the slowest 1 % of the pictures. */
  readonly slowestPercent: number;
  readonly longestStopMs: number;
}

export type Speeds = Readonly<Record<'whole' | Part, Speed>>;

/** What drew the pictures. The sizes are those at the end of the tour. */
export interface Device {
  /** As the browser calls itself. */
  readonly browser: string;
  readonly system: 'WebGPU' | 'WebGL 2';
  readonly chip: string;
  readonly cores: number;
  readonly windowWidth: number;
  readonly windowHeight: number;
  readonly density: number;
  readonly drawnWidth: number;
  readonly drawnHeight: number;
  /** So long the graphics card needed for one picture in full beauty, before the curtain opened. */
  readonly pictureMs: number;
  /** So long it took from the click on the link until the curtain opened. */
  readonly opensAfterMs: number;
}

/** What the tour sends to /speed. Whoever reads it relies on these names. */
export interface TourResult extends Speeds, Device {
  readonly ended: 'at the end' | 'stopped' | 'without 3D';
  /** If one of these two is true, the numbers are worth nothing. */
  readonly wasHidden: boolean;
  readonly lostFocus: boolean;
  /** How the look of the pictures has changed on the way, the first one is the one it began with. */
  readonly looks: readonly string[];
}
