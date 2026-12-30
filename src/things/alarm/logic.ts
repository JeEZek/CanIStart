import { type Grip, handsOf, type Point, stretchOf } from '../../core/grab.ts';
import { RUN_SPEED, type Walker } from '../../core/walk.ts';
import { type Chain, endOf, hangDown, swingChain, tieOf } from './chain.ts';
import { landingOf } from './landing.ts';
import { PIVOT, POSTS } from './places.ts';
import { type Lean, lean, push, type Spring, swing, UPRIGHT } from './spring.ts';
import type { Way } from './ways.ts';

export interface Alarm {
  readonly bell: Lean;
  /** The sock hangs in the bell and follows it, a little later. */
  readonly sock: Lean;
  /** How far the sock is out of the bell. */
  readonly slip: Spring;
  readonly rope: Chain;
  /** So many steps he has been holding the rope, 0 if nobody holds it. */
  readonly held: number;
  /** How far he has stretched it, from 0 to 1. */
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
/** So far the sock slips out with every pull. While he is still pulling, it gives way so often and so much, and the bell lurches. */
const SLIPS = { step: 0.31, jerks: 3, jerk: 0.035, lurch: 0.5 };
const SLIDES = { pull: 190, brake: 13 };

/** So far from the bell he can stand without stretching the rope. At the end of each pull it slides out of his hands, and the last one is the longest. */
const LEASH = { free: 1.3, most: 3, more: 0.12 };
/** Every pull begins near the bell, only there he can take the rope. */
const REACH = 0.5;
/** So many steps after a pull he has empty hands. */
const RESTS = 12;
/** At first his hands close softly around the handle, which may still swing. After some steps it goes where they go. */
const CATCHES = { first: 0.08, more: 0.03, most: 0.5 };

/** The bell leans over to him as soon as the rope is tight, and then more and more. */
const LEANS = { first: 0.1, more: 0.34 };
const TIGHT = { pull: 60, brake: 6 };
/** With the sock in it the bell calms down soon. Without it it swings for a long time, and at first the shot gives it this speed. */
const WEIGHT = 6.6;
const MUTE = { pull: WEIGHT, brake: 0.9 };
const RINGS = { pull: WEIGHT, brake: 0.35 };
const SHOT = 1;
const SLOWEST_STROKE = 0.35;
const DANGLES = { pull: 75, brake: 3.2 };

/** How low the sole of the sock hangs below the bell, and how far it slides until it is out. */
export const SOCK = { sole: 2.25, way: 1.27 };
/** Here his hair touches it: its leg hangs behind the rope, its foot looks to the right. `post` is how near he comes to a post. */
const TOUCH = { from: -0.8, to: 1.7, deep: 0.8, tall: 1.15, post: 0.35 };
const BUMP = 2.4;

/** The rope swings in the wind. When he is near it swings more, so that he sees what he can take. */
const WIND = { pace: 0.045, calm: 0.00006, near: 0.0003, from: 4.5 };

const TIED = tieOf(UPRIGHT);
const MIDDLE: Way = { x: 0, z: 0 };

export const start: Alarm = {
  bell: UPRIGHT,
  sock: UPRIGHT,
  slip: { at: 0, speed: 0 },
  rope: hangDown(TIED),
  held: 0,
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

/** Only the last pull throws him over, before that the rope just slides out of his hands. */
export function gripOf(alarm: Alarm): Grip | null {
  const { rope, held, pulls, sincePull } = alarm;
  if (isRepaired(alarm) || sincePull < RESTS) return null;
  return {
    at: endOf(rope),
    root: TIED,
    free: held > 0 ? LEASH.free : REACH,
    most: LEASH.most + pulls * LEASH.more,
    isSoft: pulls < PULLS - 1,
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

/** How often the sock has given way since he began to pull. */
const jerksAt = (stretch: number): number => Math.floor(stretch * (SLIPS.jerks + 1));

/** A tight rope pulls the bell over to him, and with every jerk of the sock it lurches. Else it swings by itself. */
function swingBell(alarm: Alarm, stretch: number, away: Way): Lean {
  if (stretch === 0) return lean(alarm.bell, MIDDLE, isRepaired(alarm) ? RINGS : MUTE);
  const far = LEANS.first + LEANS.more * stretch;
  const bell = lean(alarm.bell, { x: away.x * far, z: away.z * far }, TIGHT);
  return jerksAt(stretch) > jerksAt(alarm.stretch) ? push(bell, away, SLIPS.lurch) : bell;
}

/** The sock follows the bell. Whoever begins to run against something gives it a push. */
function swingSock({ sock, isBumping }: Alarm, bell: Lean, isAgain: boolean, visitor: Walker) {
  const swung = lean(sock, { x: bell.x.at, z: bell.z.at }, DANGLES);
  const run = { x: visitor.speedX / RUN_SPEED, z: visitor.speedZ / RUN_SPEED };
  return isAgain && !isBumping ? push(swung, run, BUMP) : swung;
}

/** Counts how often the bell swings through its middle. */
function countStrokes({ strokes, bell, away }: Alarm, before: Lean): number {
  const along = ({ x, z }: Lean, part: keyof Spring) => x[part] * away.x + z[part] * away.z;
  const isStroke = along(before, 'at') * along(bell, 'at') < 0;
  return isStroke && Math.abs(along(bell, 'speed')) > SLOWEST_STROKE ? strokes + 1 : strokes;
}

/** The sock is out by a clear step, and he has empty hands. */
const slideOut = (alarm: Alarm, pulls: number): Alarm => ({
  ...alarm,
  held: 0,
  stretch: 0,
  pulls,
  sincePull: 0,
});

/** The sock shoots out, and the bell is free: it rings with all its weight. */
const setFree = (alarm: Alarm): Alarm => ({
  ...slideOut(alarm, PULLS),
  bell: push(alarm.bell, alarm.away, -SHOT),
});

/** One step: he pulls the rope, the rope pulls the bell, and the bell loses the sock. */
export function step(alarm: Alarm, visitor: Walker, isHeld: boolean): Alarm {
  const steps = alarm.steps + 1;
  const held = isHeld ? alarm.held + 1 : 0;
  const grip = isHeld ? gripOf({ ...alarm, held }) : null;
  const stretch = grip ? stretchOf(grip, visitor) : 0;
  const x = visitor.x - TIED.x;
  const z = visitor.z - TIED.z;
  const far = Math.hypot(x, z);
  const away = grip && far > 0 ? { x: x / far, z: z / far } : alarm.away;

  const bell = swingBell(alarm, stretch, away);
  const isBumping = isAgainst(alarm, visitor);
  const blows = isRepaired(alarm) ? 0 : far < WIND.from ? WIND.near : WIND.calm;
  const next: Alarm = {
    ...alarm,
    bell,
    sock: swingSock(alarm, bell, isBumping, visitor),
    slip: swing(alarm.slip, alarm.pulls * SLIPS.step + jerksAt(stretch) * SLIPS.jerk, SLIDES),
    rope: swingChain(alarm.rope, {
      tie: tieOf(bell),
      hands: grip && stretch < 1 ? handsOf(visitor, stretch) : null,
      catches: Math.min(CATCHES.most, CATCHES.first + held * CATCHES.more),
      visitor,
      wind: Math.sin(steps * WIND.pace) * blows,
    }),
    held,
    stretch,
    sincePull: alarm.sincePull + 1,
    away,
    lands: grip ? landingOf(visitor, away) : alarm.lands,
    isBumping,
    steps,
  };
  const counted = { ...next, strokes: countStrokes(next, alarm.bell) };
  if (stretch < 1) return counted;
  const pulls = alarm.pulls + 1;
  return pulls === PULLS ? setFree(counted) : slideOut(counted, pulls);
}

/** The sock comes out at once, from wherever it is. */
export const finish = (alarm: Alarm): Alarm => (isRepaired(alarm) ? alarm : setFree(alarm));
