/** His body, and what he runs into. */
type OfHim =
  | 'step-grass'
  | 'step-path'
  | 'step-stone'
  | 'step-wood'
  | 'step-water'
  | 'jump'
  | 'land'
  | 'climb'
  | 'heave'
  | 'slide'
  | 'bump';
/** What he takes in his hands and pulls at. */
type OfHands = 'take' | 'stretch' | 'let-go' | 'comes-off';
/** Something is repaired: the sign of joy, the tick on the list and the note of Kirill. */
type OfJoy = 'repaired' | 'tick' | 'note';
/** The buttons of the page, and paper. */
type OfPage = 'press' | 'map-up' | 'map-away' | 'cv-open' | 'cv-close';
/** The robot builds, and the visitor falls into the world. */
type OfBuilding =
  | 'click'
  | 'line'
  | 'unroll'
  | 'lake'
  | 'sky'
  | 'tree'
  | 'house'
  | 'thing'
  | 'ding'
  | 'colour'
  | 'slap'
  | 'flies-off'
  | 'carried'
  | 'bottom';
type OfEnd = 'card' | 'stamp' | 'plane' | 'spring' | 'robot-lands' | 'robot-rises' | 'robot-sinks';
type OfThings =
  | `car-${'nudge' | 'stumble' | 'crack' | 'horn' | 'putt' | 'leap' | 'land'}`
  | `stairs-${'push' | 'loose' | 'wheel' | 'bump' | 'stop' | 'fly' | 'sit' | 'door'}`
  | `alarm-${'swing' | 'slip' | 'pop' | 'bell' | 'sock' | 'bed' | 'fall' | 'step' | 'squirt' | 'water'}`
  | `professor-${'knock' | 'tip' | 'fall' | 'burst' | 'slam' | 'paper' | 'land'}`
  | `pizza-${'snap' | 'rattle' | 'bin'}`
  | `facade-${'fold' | 'bump' | 'rain'}`
  | `salmon-${'throw' | 'plunge'}`;

export type NoiseName = OfHim | OfHands | OfJoy | OfPage | OfBuilding | OfEnd | OfThings;

/** Something that one can hear. Whoever makes it only says what has happened, `sound/table.ts` knows how it sounds. */
export interface Noise {
  readonly name: NoiseName;
  /** Where it is. Without a place it is right beside the visitor. */
  readonly at?: { readonly x: number; readonly z: number };
  /** 1 is as loud as it was made. */
  readonly loud?: number;
  /** 1 is as high as it was made, 2 is an octave higher. */
  readonly pitch?: number;
  /** One hears it after so many seconds. */
  readonly later?: number;
}

/** Most of the time nothing happens. */
export const QUIET: readonly Noise[] = [];
