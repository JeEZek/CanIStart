import { closer } from '../../core/curves.ts';
import type { Point } from '../../core/grab.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import type { Spot } from './road.ts';

/** The body of the car on its springs, and the driver in it. It only shows what happens, nothing depends on it. */
export interface Cabin {
  /** How far the body leans along the road, how much higher it gets, and how far it leans out of the ring. And how fast. */
  readonly leans: Point;
  readonly leaning: Point;
  /** So many steps longer the driver looks at the visitor, and so many he throws his arms up. */
  readonly watches: number;
  readonly cheers: number;
  /** How awake he is, from 0 to 1, and where the visitor is, in radians. 0 is straight ahead, and plus is out of the ring. */
  readonly awake: number;
  readonly look: number;
}

const NOWHERE: Point = { x: 0, y: 0, z: 0 };
export const QUIET: Cabin = {
  leans: NOWHERE,
  leaning: NOWHERE,
  watches: 0,
  cheers: 0,
  awake: 0,
  look: 0,
};

/** How hard the springs are, how soon they are quiet, and how far a rope and a quick bend pull the body out. */
const SPRINGS = { pull: 210, brake: 6.5, gives: 0.09, bend: 0.0022 };
/** What a crash of the car does to the body. */
const SHAKEN = { along: 0.3, down: 0.4 };
const WATCHES_STEPS = 100;
/** From this strength on he likes a crash. */
const CHEERS = { from: 1.5, steps: 48 };
/** Where he sits, seen from the middle of the car, and how far he can look over his shoulders into the ring and out of it. */
const SEAT = { x: 0.37, z: 0.2 };
const NECK = { inside: -1.5, outside: 2.9 };

/** What happens to the car in this step. */
interface Happens {
  /** How hard the rope pulls it, from -1 to 1. */
  readonly tension: number;
  /** How hard it has just crashed down. */
  readonly hit: number;
  /** How hard somebody has just run into it, along the road and from the side. */
  readonly bump: Spot;
  /** How many meters it drives in a second. */
  readonly pace: number;
  /** Somebody holds the rope or leans on the car. */
  readonly isTouched: boolean;
}

function swing(at: number, speed: number, to: number, kick: number): readonly [number, number] {
  const { pull, brake } = SPRINGS;
  const next = speed + kick + ((to - at) * pull - speed * brake) * STEP_SECONDS;
  return [at + next * STEP_SECONDS, next];
}

/** One step. `him` is the visitor, seen from the car. */
export function shake(cabin: Cabin, him: Spot, happens: Happens): Cabin {
  const { tension, hit, bump, pace, isTouched } = happens;
  const { leans, leaning, watches, cheers, awake, look } = cabin;
  const along = hit * SHAKEN.along + bump.x;
  const [x, speedX] = swing(leans.x, leaning.x, tension * SPRINGS.gives, along);
  const [y, speedY] = swing(leans.y, leaning.y, 0, -Math.abs(hit) * SHAKEN.down);
  const [z, speedZ] = swing(leans.z, leaning.z, pace ** 2 * SPRINGS.bend, bump.z);
  const way = Math.atan2(him.z - SEAT.z, SEAT.x - him.x);
  return {
    leans: { x, y, z },
    leaning: { x: speedX, y: speedY, z: speedZ },
    watches: isTouched ? WATCHES_STEPS : Math.max(0, watches - 1),
    cheers: Math.abs(hit) > CHEERS.from ? CHEERS.steps : Math.max(0, cheers - 1),
    awake: closer(awake, watches > 0 ? 1 : 0),
    look: closer(look, Math.min(NECK.outside, Math.max(NECK.inside, way))),
  };
}
