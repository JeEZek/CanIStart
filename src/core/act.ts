import type { Walker } from './walk.ts';

/** What the visitor does when he does not simply run. `world/visitor/deeds/` has a pose for each of them. */
export type Deed =
  | 'climbs'
  | 'slides'
  | 'pushes'
  | 'rides'
  | 'ducks'
  | 'scoops'
  | 'cheers'
  | 'hangs'
  | 'flies'
  | 'picnics'
  | 'tugs'
  | 'cowers'
  | 'peeks'
  | 'braces';

/** For a while he does not simply run: he climbs, or something takes him along. His body follows. */
export interface Act {
  readonly deed: Deed;
  /** Where he is now, in the world of whoever moves him. When the act is over he runs on from here with this speed. */
  readonly walker: Walker;
  /** How far he is with it, from 0 to 1, or how strongly he does it. Every pose says what it means. */
  readonly part: number;
  /** What the hint beside him says that space does right now. */
  readonly hint?: string;
  /** He swings to and fro around one place. The camera and the hint stay there, so he moves and not the whole picture. */
  readonly around?: Walker;
  /** The arrow key that is right at this moment: -1 is left, 1 is right. It stands so far beside `around` and so high. */
  readonly arrow?: {
    readonly to: number;
    readonly isDown: boolean;
    readonly far: number;
    readonly high: number;
  };
}
