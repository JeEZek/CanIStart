import { type Grip, handsOf, type Point, stretchOf } from '../../core/grab.ts';
import { RUN_SPEED, type Walker } from '../../core/walk.ts';
import { type Chain, endOf, hangDown, swingChain, tieOf } from './chain.ts';
import { PIVOT, POSTS } from './places.ts';
import { type Lean, lean, push, type Spring, swing, UPRIGHT, type Way } from './spring.ts';

export interface Alarm {
  readonly bell: Lean;
  /** The sock hangs in the bell and follows it, a little later. */
  readonly sock: Lean;
  /** How far the sock is out of the bell. */
  readonly slip: Spring;
  readonly rope: Chain;
  readonly isHeld: boolean;
  /** How far he has stretched the rope, from 0 to 1. */
  readonly stretch: number;
  /** So many pulls have moved the sock, and so many steps ago was the last one. */
  readonly pulls: number;
  readonly sincePull: number;
  /** To this side he has pulled, 1 long. */
  readonly away: Way;
  /** There the sock comes down. */
  readonly lands: Point;
  /** He runs against something that makes the sock swing. */
  readonly isBumping: boolean;
  /** How often the bell has swung through its middle. */
  readonly strokes: number;
  readonly steps: number;
}

export const PULLS = 3;
/** So far the sock slips out with every pull. While he is still pulling, it gives way so often and so much, with a jerk each time. */
const SLIPS = { step: 0.31, jerks: 3, jerk: 0.035 };
const SLIDES = { pull: 190, brake: 13 };

/** So far from the rope he can stand without stretching it, and there it slides out of his hands. */
const LEASH = { free: 1.65, most: 3.1 };
/** While nobody holds the rope, he has to come so near to its handle. */
const REACH = 0.6;
/** So many steps after a pull he has empty hands. */
const RESTS = 16;

/** The bell leans over to him as soon as the rope is tight, and then more and more. */
const LEANS = { first: 0.1, more: 0.34 };
const TIGHT = { pull: 60, brake: 6 };
/** With the sock in it the bell calms down soon, without it it swings for a long time. */
const WEIGHT = 6.6;
const MUTE = { pull: WEIGHT, brake: 0.9 };
const RINGS = { pull: WEIGHT, brake: 0.35 };
const SHOT = 1;
const SLOWEST_STROKE = 0.35;
const DANGLES = { pull: 75, brake: 3.2 };

/** How low the sole of the sock hangs below the bell, and how far it slides until it is out. */
export const SOCK = { sole: 2.25, way: 1.27 };
/** Here he touches it: its leg hangs behind the rope, its foot looks to the right. */
const TOUCH = { from: -0.8, to: 1.7, deep: 0.8, tall: 1.03, post: 0.35 };
const BUMP = 2.4;

/** The rope swings in the wind. When he is near it swings more, so that he sees what he can take. */
const WIND = { pace: 0.045, calm: 0.00006, near: 0.0003, from: 4.5 };

/** The sock comes down behind him, so far to the side and to the camera that one sees both of them. */
const BEHIND = { side: 2.4, camera: 1.7, aside: 1.2, nearer: 0.8, least: 0.6 };
/** Behind the bell there is only room between the bed and the house. */
const BACK = { from: -0.4, wide: 0.9, z: -4.4 };

const TIED = tieOf(UPRIGHT);

export const start: Alarm = {
  bell: UPRIGHT,
  sock: UPRIGHT,
  slip: { at: 0, speed: 0 },
  rope: hangDown(TIED),
  isHeld: false,
  stretch: 0,
  pulls: 0,
  sincePull: 1000,
  away: { x: 0, z: 1 },
  lands: { x: 1.4, y: 0, z: 2.6 },
  isBumping: false,
  strokes: 0,
  steps: 0,
};

export const isRepaired = ({ pulls }: Alarm): boolean => pulls === PULLS;

/** Only the last pull throws him over. Before that the rope just slides out of his hands. */
export function gripOf(alarm: Alarm): Grip | null {
  const { rope, isHeld, pulls, sincePull } = alarm;
  if (isRepaired(alarm) || sincePull < RESTS) return null;
  const at = endOf(rope);
  const isSoft = pulls < PULLS - 1;
  if (isHeld) return { at, root: TIED, ...LEASH, isSoft };
  // Nobody holds it, so he has to go where it swings.
  return { at, root: { ...at, y: TIED.y }, free: REACH, most: LEASH.most, isSoft };
}

function awayFrom({ x, z }: Point, visitor: Walker): Way {
  const far = Math.hypot(visitor.x - x, visitor.z - z) || 1;
  return { x: (visitor.x - x) / far, z: (visitor.z - z) / far };
}

function landingOf({ x, y, z }: Walker, away: Way): Point {
  if (away.z < BACK.from) return { x: Math.min(BACK.wide, Math.max(-BACK.wide, x)), y, z: BACK.z };
  const { side, camera, aside, nearer, least } = BEHIND;
  const beside = Math.abs(away.z) * aside * (away.x < 0 ? -1 : 1);
  return {
    x: x + away.x * side + beside,
    y,
    z: Math.max(least, z + away.z * camera + Math.abs(away.x) * nearer),
  };
}

/** Does he run against a post, or against the sock as soon as it hangs low enough? */
function isAgainst({ slip }: Alarm, { x, y, z }: Walker): boolean {
  const { from, to, deep, tall, post } = TOUCH;
  const sole = PIVOT.y - SOCK.sole - slip.at * SOCK.way;
  const isUnderSock = x > from && x < to && Math.abs(z - PIVOT.z) < deep;
  const isAtPost = POSTS.some((one) => Math.hypot(x - one.x, z - one.z) < one.radius + post);
  return isAtPost || (isUnderSock && y + tall > sole);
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

/** One step: he pulls the rope, the rope pulls the bell, and the bell loses the sock. */
export function step(alarm: Alarm, visitor: Walker, isHeld: boolean): Alarm {
  const isFree = isRepaired(alarm);
  const stretch = isHeld ? stretchOf({ at: TIED, root: TIED, ...LEASH }, visitor) : 0;
  const away = isHeld ? awayFrom(TIED, visitor) : alarm.away;
  const isTight = stretch > 0;
  const isBumping = isAgainst(alarm, visitor);
  const steps = alarm.steps + 1;

  const jerks = Math.floor(stretch * (SLIPS.jerks + 1));
  const leans = isTight ? LEANS.first + LEANS.more * stretch : 0;
  const goal = { x: away.x * leans, z: away.z * leans };
  const bell = lean(alarm.bell, goal, isTight ? TIGHT : isFree ? RINGS : MUTE);
  const sock = lean(alarm.sock, { x: bell.x.at, z: bell.z.at }, DANGLES);
  const run = { x: visitor.speedX / RUN_SPEED, z: visitor.speedZ / RUN_SPEED };
  const isNear = Math.hypot(visitor.x - TIED.x, visitor.z - TIED.z) < WIND.from;
  const blows = isFree || isHeld ? 0 : isNear ? WIND.near : WIND.calm;
  const hands = isHeld && stretch < 1 ? handsOf(visitor, stretch) : null;
  const wind = Math.sin(steps * WIND.pace) * blows;

  const next: Alarm = {
    ...alarm,
    bell,
    sock: isBumping && !alarm.isBumping ? push(sock, run, BUMP) : sock,
    slip: swing(alarm.slip, alarm.pulls * SLIPS.step + jerks * SLIPS.jerk, SLIDES),
    rope: swingChain(alarm.rope, tieOf(bell), hands, visitor, wind),
    isHeld,
    stretch,
    sincePull: alarm.sincePull + 1,
    away,
    lands: isHeld ? landingOf(visitor, away) : alarm.lands,
    isBumping,
    steps,
  };
  const counted = { ...next, strokes: countStrokes(next, alarm.bell) };
  if (stretch < 1) return counted;
  return alarm.pulls === PULLS - 1 ? setFree(counted) : slideOut(counted);
}

/** The sock comes out at once, from wherever it is. */
export const finish = (alarm: Alarm): Alarm => (isRepaired(alarm) ? alarm : setFree(alarm));
