import { type Grip, handsOf, type Point, stretchOf } from '../../core/grab.ts';
import type { Walker } from '../../core/walk.ts';
import { PIVOT, TIE } from './places.ts';
import { type Lean, lean, push, type Spring, swing, UPRIGHT, type Way } from './spring.ts';

export interface Alarm {
  readonly bell: Lean;
  /** How far the sock is out of the bell. */
  readonly slip: Spring;
  /** The lower end of the rope. */
  readonly end: Point;
  readonly isHeld: boolean;
  /** How far he has stretched the rope, from 0 to 1. */
  readonly stretch: number;
  /** So many pulls have moved the sock, and so many steps ago was the last one. */
  readonly pulls: number;
  readonly sincePull: number;
  /** To this side he has pulled, 1 long. */
  readonly away: Way;
  /** How often the bell has swung through its middle. */
  readonly strokes: number;
}

export const PULLS = 3;
/** So far the sock slips out with every pull. While he is still pulling, it gives way so often and so much, with a jerk each time. */
const SLIPS = { step: 0.31, jerks: 3, jerk: 0.035 };
const SLIDES = { pull: 190, brake: 13 };

/** Here the rope is tied to the bell. With its handle it is so long. */
const TIED: Point = { x: TIE.x, y: PIVOT.y + TIE.y, z: PIVOT.z + TIE.z };
const LONG = 2.38;

/** So far from the rope he can stand without stretching it, and there it slides out of his hands. */
const LEASH = { free: 1.65, most: 3.1 };
/** While nobody holds it, he has to come so near. */
const REACH = 0.6;
/** So many steps after a pull he has empty hands. */
const RESTS = 16;
const FOLLOWS = 0.35;

/** The bell leans over to him as soon as the rope is tight, and then more and more. */
const LEANS = { first: 0.1, more: 0.34 };
const TIGHT = { pull: 60, brake: 6 };
/** With the sock in it the bell calms down soon, without it it swings for a long time. */
const WEIGHT = 6.6;
const MUTE = { pull: WEIGHT, brake: 0.9 };
const RINGS = { pull: WEIGHT, brake: 0.35 };
const SHOT = 1;
const SLOWEST_STROKE = 0.35;

/** How low the sole of the sock hangs below the bell, and how far it slides until it is out. */
export const SOCK = { sole: 2.25, way: 1.27 };

export const start: Alarm = {
  bell: UPRIGHT,
  slip: { at: 0, speed: 0 },
  end: { ...TIED, y: TIED.y - LONG },
  isHeld: false,
  stretch: 0,
  pulls: 0,
  sincePull: 1000,
  away: { x: 0, z: 1 },
  strokes: 0,
};

export const isRepaired = ({ pulls }: Alarm): boolean => pulls === PULLS;

/** Only the last pull throws him over. Before that the rope just slides out of his hands. */
export function gripOf(alarm: Alarm): Grip | null {
  const { end, isHeld, pulls, sincePull } = alarm;
  if (isRepaired(alarm) || sincePull < RESTS) return null;
  const free = isHeld ? LEASH.free : REACH;
  return { at: end, root: TIED, free, most: LEASH.most, isSoft: pulls < PULLS - 1 };
}

function awayFrom({ x, z }: Point, visitor: Walker): Way {
  const far = Math.hypot(visitor.x - x, visitor.z - z) || 1;
  return { x: (visitor.x - x) / far, z: (visitor.z - z) / far };
}

/** Counts how often the bell swings through its middle. */
function countStrokes({ strokes, bell, away }: Alarm, before: Lean): number {
  const along = ({ x, z }: Lean, part: keyof Spring) => x[part] * away.x + z[part] * away.z;
  const isStroke = along(before, 'at') * along(bell, 'at') < 0;
  return isStroke && Math.abs(along(bell, 'speed')) > SLOWEST_STROKE ? strokes + 1 : strokes;
}

/** The sock shoots out, and the bell is free: it rings with all its weight. */
const setFree = (alarm: Alarm): Alarm => ({
  ...alarm,
  bell: push(alarm.bell, alarm.away, -SHOT),
  isHeld: false,
  stretch: 0,
  pulls: PULLS,
  sincePull: 0,
});

/** The rope slides out of his hands, and the sock is out by a clear step. */
const slideOut = (alarm: Alarm): Alarm => ({
  ...alarm,
  isHeld: false,
  stretch: 0,
  pulls: alarm.pulls + 1,
  sincePull: 0,
});

/** The end of the rope goes with his hands. Without them it hangs down and swings along with the bell. */
function hang({ end, bell }: Alarm, hands: Point | null): Point {
  const x = hands?.x ?? TIED.x + LONG * Math.sin(bell.x.at);
  const y = hands?.y ?? TIED.y - LONG;
  const z = hands?.z ?? TIED.z + LONG * Math.sin(bell.z.at);
  return {
    x: end.x + (x - end.x) * FOLLOWS,
    y: end.y + (y - end.y) * FOLLOWS,
    z: end.z + (z - end.z) * FOLLOWS,
  };
}

/** One step: he pulls the rope, the rope swings the bell, the bell loses the sock. */
export function step(alarm: Alarm, visitor: Walker, isHeld: boolean): Alarm {
  const stretch = isHeld ? stretchOf({ at: TIED, root: TIED, ...LEASH }, visitor) : 0;
  const away = isHeld ? awayFrom(TIED, visitor) : alarm.away;
  const isTight = stretch > 0;
  const jerks = Math.floor(stretch * (SLIPS.jerks + 1));
  const leans = isTight ? LEANS.first + LEANS.more * stretch : 0;
  const goal = { x: away.x * leans, z: away.z * leans };
  const next: Alarm = {
    ...alarm,
    bell: lean(alarm.bell, goal, isTight ? TIGHT : isRepaired(alarm) ? RINGS : MUTE),
    slip: swing(alarm.slip, alarm.pulls * SLIPS.step + jerks * SLIPS.jerk, SLIDES),
    end: hang(alarm, isHeld && stretch < 1 ? handsOf(visitor, stretch) : null),
    isHeld,
    stretch,
    sincePull: alarm.sincePull + 1,
    away,
  };
  const counted = { ...next, strokes: countStrokes(next, alarm.bell) };
  if (stretch < 1) return counted;
  return alarm.pulls === PULLS - 1 ? setFree(counted) : slideOut(counted);
}

/** The sock comes out at once, from wherever it is. */
export const finish = (alarm: Alarm): Alarm => (isRepaired(alarm) ? alarm : setFree(alarm));
