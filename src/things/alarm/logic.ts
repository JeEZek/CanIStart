import { type Grip, handsOf, type Point, stretchOf } from '../../core/grab.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import type { Walker } from '../../core/walk.ts';
import { PIVOT, TIE } from './places.ts';
import { PULLS, pull, type Slip, slide, stuck, tearOut } from './slip.ts';

export interface Alarm extends Slip {
  /** How far the bell swings to the right, in radians, and how fast. */
  readonly angle: number;
  readonly speed: number;
  /** The lower end of the rope. */
  readonly end: Point;
  readonly isHeld: boolean;
  /** How far he has stretched the rope, from 0 to 1. */
  readonly stretch: number;
  /** How often the bell has swung through its middle. */
  readonly strokes: number;
}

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

export const start: Alarm = {
  ...stuck,
  angle: 0,
  speed: 0,
  end: { ...TIED, y: TIED.y - LONG },
  isHeld: false,
  stretch: 0,
  strokes: 0,
};

export const isRepaired = (alarm: Alarm): boolean => alarm.slipped >= 1;

/** Only the last pull throws him over. Before that the rope just slides out of his hands. */
export function gripOf({ end, isHeld, pulls, sincePull }: Alarm): Grip | null {
  if (pulls === PULLS || sincePull < RESTS) return null;
  const free = isHeld ? LEASH.free : REACH;
  return { at: end, root: TIED, free, most: LEASH.most, isSoft: pulls < PULLS - 1 };
}

const limit = (value: number, most: number) => Math.min(most, Math.max(-most, value));
const signOf = (value: number) => (value < 0 ? -1 : 1);

/** Whoever pulls leans the bell over to his side. Without him it swings by itself. */
function swing(alarm: Alarm, { x, z }: Walker): Alarm {
  if (alarm.stretch > 0) {
    const side = (x - TIED.x) / Math.hypot(x - TIED.x, z - TIED.z);
    const angle = alarm.angle + (WIDEST * alarm.stretch * side - alarm.angle) * FOLLOWS;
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

/** The sock shoots away and the bell is free: it rings with all its weight. */
const setFree = (alarm: Alarm): Alarm => ({ ...alarm, speed: SHOT * signOf(alarm.speed) });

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
  const isPulled = stretch === 1;
  const hands = grip && !isPulled ? handsOf(visitor, stretch) : null;
  const held = { ...alarm, isHeld: hands !== null, stretch: hands ? stretch : 0 };
  const swung = swing({ ...held, end: hang(alarm, hands) }, visitor);
  const counted = count(swung, alarm.angle);
  const next = slide(isPulled ? pull(counted) : counted);
  return isRepaired(next) && !isRepaired(alarm) ? setFree(next) : next;
}

/** The sock comes out at once, and the next steps set the bell free. */
export const finish = (alarm: Alarm): Alarm => tearOut(alarm);
