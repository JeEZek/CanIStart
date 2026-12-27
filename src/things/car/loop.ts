import { type Grip, handsOf, type Point } from '../../core/grab.ts';
import type { Walker } from '../../core/walk.ts';
import { pointFrom, RADIUS, type Spot, standAt } from './road.ts';
import { type Draws, type Knot, LINKS, LOOP_LINKS, type Rope } from './rope.ts';

/** What one has to know about the car to find its loop. */
interface Tied {
  readonly way: number;
  readonly y: number;
  readonly rope: Rope;
  readonly isHeld: boolean;
  /** The visitor is so close to the loop that he can take it. */
  readonly isClose: boolean;
  readonly steps: number;
}

/** Where the rope is tied to the bumper, seen from the middle of the car on the ground. */
export const TIED: Point = { x: -1.52, y: 0.62, z: 0.3 };
/** So far away from the bumper he can stand before the rope is tight, and here he stretches it most. */
const HELD = { free: 1.3, most: 2.1 };
/** When nobody holds it, all this is measured from the loop itself. The page soon says how to take it, but for that he has to come close. */
const LIES = { most: 4, says: 1, takes: 0.35 };
const CLOSE = 2.5;
/** Farther away the rope does not let him go. */
const REACHES = 2.3;
/** The words on the page stand to the right of the loop. There is the car, so they get a place below it, on the empty grass. */
const WORDS_BELOW = 0.62;
/** So quickly the loop goes into his hands. */
const CATCHES = 0.35;
/**
 * When he comes so near, the loop lifts itself up and beckons, always on his side of the car, so that he gets there.
 * It is before the bumper: a little nearer to the camera, or to the middle of the ring if he is there.
 */
const BECKONS = { from: 5.2, high: 0.72, haste: 0.08 };
const OUTSIDE = { x: -0.75, z: 1.05 };
const INSIDE = { x: -0.24, z: -1.69 };
const WAVES = { aside: 0.16, down: 0.08, pace: 0.11 };

export function knotOf({ way, y }: Pick<Tied, 'way' | 'y'>): Knot {
  const car = standAt(way);
  return { at: pointFrom(car, { ...TIED, y: y + TIED.y }), car };
}

const farFrom = (one: Spot, other: Spot): number => Math.hypot(one.x - other.x, one.z - other.z);

/** Where one can hold the rope now. */
export function findGrip(car: Tied): Grip | null {
  const end = car.rope.at[LINKS];
  const neck = car.rope.at[LINKS - LOOP_LINKS];
  if (!end || !neck) return null;
  const at = { ...end, y: end.y - WORDS_BELOW };
  if (car.isHeld) return { at, root: knotOf(car).at, ...HELD };
  return { at, root: neck, free: car.isClose ? LIES.takes : LIES.says, most: LIES.most };
}

export function isCloseTo({ at }: Rope, him: Spot): boolean {
  return farFrom(at[LINKS - LOOP_LINKS] ?? him, him) < CLOSE;
}

/** The rope is at its end: from where he is he cannot get farther away to this place. */
export function isTooFar(car: Tied, him: Spot, spot: Spot): boolean {
  if (!car.isHeld) return false;
  const root = knotOf(car).at;
  return farFrom(root, spot) > Math.max(REACHES, farFrom(root, him));
}

/** What draws the loop: his hands, or its own wish to be taken. */
export function drawLoop(car: Tied, visitor: Walker, stretch: number): Draws | null {
  if (car.isHeld) return { to: handsOf(visitor, stretch), haste: CATCHES };
  const { at, car: stand } = knotOf(car);
  if (farFrom(at, visitor) > BECKONS.from) return null;
  const isInside = Math.hypot(visitor.x, visitor.z) < RADIUS;
  const from = isInside
    ? pointFrom(stand, { x: TIED.x + INSIDE.x, y: 0, z: TIED.z + INSIDE.z })
    : { x: at.x + OUTSIDE.x, z: at.z + OUTSIDE.z };
  const wave = Math.sin(car.steps * WAVES.pace);
  const to = {
    x: from.x + wave * WAVES.aside,
    y: BECKONS.high - wave ** 2 * WAVES.down,
    z: from.z,
  };
  return { to, haste: BECKONS.haste };
}
