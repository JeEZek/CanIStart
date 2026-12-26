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
}

export type TourResult = Speeds & Device;
