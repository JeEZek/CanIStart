import { type Grip, handsOf, type Point, stretchOf } from '../../core/grab.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import type { Walker } from '../../core/walk.ts';
import { PIVOT, TIE } from './places.ts';
import { type Spring, swing } from './spring.ts';

export interface Alarm {
  /** How far the bell swings to the right, in radians, and how fast. */
  readonly angle: number;
  readonly speed: number;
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

const WEIGHT = 6.6;
const BRAKE = 0.9;
/** The free bell swings longer. */
const FREE_BRAKE = 0.35;
const WIDEST = 0.75;
const SHOT = 2.6;
const SLOWEST_STROKE = 0.35;

/** How low the sole of the sock hangs below the bell, and how far it slides until it is out. */
export const SOCK = { sole: 2.25, way: 1.27 };

export const start: Alarm = {
  angle: 0,
  speed: 0,
  slip: { at: 0, speed: 0 },
  end: { ...TIED, y: TIED.y - LONG },
  isHeld: false,
  stretch: 0,
  pulls: 0,
  sincePull: 1000,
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

const limit = (value: number, most: number) => Math.min(most, Math.max(-most, value));
const signOf = (value: number) => (value < 0 ? -1 : 1);

/** Whoever pulls leans the bell over to his side. Without him it swings by itself. */
function swingBell(alarm: Alarm, stretch: number, { x, z }: Walker): Alarm {
  if (stretch > 0) {
    const side = (x - TIED.x) / Math.hypot(x - TIED.x, z - TIED.z);
    const angle = alarm.angle + (WIDEST * stretch * side - alarm.angle) * FOLLOWS;
    return { ...alarm, angle, speed: (angle - alarm.angle) / STEP_SECONDS };
  }
  const brake = isRepaired(alarm) ? FREE_BRAKE : BRAKE;
  const pull = -WEIGHT * Math.sin(alarm.angle) - brake * alarm.speed;
  const speed = alarm.speed + pull * STEP_SECONDS;
  const angle = limit(alarm.angle + speed * STEP_SECONDS, WIDEST);
  return { ...alarm, angle, speed: Math.abs(angle) === WIDEST ? 0 : speed };
}

/** Counts how often the bell swings through its middle. */
function count(alarm: Alarm, before: number): Alarm {
  const isStroke = before * alarm.angle <= 0 && before !== alarm.angle;
  if (!isStroke || Math.abs(alarm.speed) <= SLOWEST_STROKE) return alarm;
  return { ...alarm, strokes: alarm.strokes + 1 };
}

/** The sock shoots out, and the bell is free: it rings with all its weight. */
const setFree = (alarm: Alarm): Alarm => ({
  ...alarm,
  speed: -SHOT * signOf(alarm.angle),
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
function hang({ end, angle }: Alarm, hands: Point | null): Point {
  const x = hands?.x ?? TIED.x + LONG * Math.sin(angle);
  const y = hands?.y ?? TIED.y - LONG * Math.cos(angle);
  const z = hands?.z ?? TIED.z;
  return {
    x: end.x + (x - end.x) * FOLLOWS,
    y: end.y + (y - end.y) * FOLLOWS,
    z: end.z + (z - end.z) * FOLLOWS,
  };
}

/** One step: he pulls the rope, the rope swings the bell, the bell loses the sock. */
export function step(alarm: Alarm, visitor: Walker, isHeld: boolean): Alarm {
  const grip = isHeld ? gripOf({ ...alarm, isHeld }) : null;
  const stretch = grip ? stretchOf(grip, visitor) : 0;
  const jerks = Math.floor(stretch * (SLIPS.jerks + 1));
  const next: Alarm = {
    ...swingBell(alarm, stretch, visitor),
    slip: swing(alarm.slip, alarm.pulls * SLIPS.step + jerks * SLIPS.jerk, SLIDES),
    end: hang(alarm, grip && stretch < 1 ? handsOf(visitor, stretch) : null),
    isHeld: grip !== null,
    stretch,
    sincePull: alarm.sincePull + 1,
  };
  const counted = count(next, alarm.angle);
  if (stretch < 1) return counted;
  return alarm.pulls === PULLS - 1 ? setFree(counted) : slideOut(counted);
}

/** The sock comes out at once, from wherever it is. */
export const finish = (alarm: Alarm): Alarm => (isRepaired(alarm) ? alarm : setFree(alarm));
