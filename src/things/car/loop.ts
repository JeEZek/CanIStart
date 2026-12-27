import { type Grip, handsOf, type Point } from '../../core/grab.ts';
import type { Walker } from '../../core/walk.ts';
import type { Spot } from './road.ts';
import { type Draws, LINKS, LOOP_LINKS, type Rope } from './rope.ts';

/** What one has to know about the car to find its loop. */
interface Tied {
  readonly x: number;
  readonly y: number;
  readonly rope: Rope;
  readonly isHeld: boolean;
  /** The visitor is so close to the loop that he can take it. */
  readonly isClose: boolean;
  readonly steps: number;
}

/** Where the rope is tied to the bumper, seen from the middle of the car on the ground. */
const TIED: Point = { x: -1.52, y: 0.62, z: 0.3 };
/** So far away from the bumper he can stand before the rope is tight, and here he stretches it most. */
const HELD = { free: 1.3, most: 2.4 };
/** When nobody holds it, all this is measured from the loop itself. The page soon says how to take it, but for that he has to come close. */
const LIES = { most: 4, says: 1, takes: 0.35 };
const CLOSE = 2.5;
/** Farther away the rope does not let him go. */
const REACHES = 2.6;
/** The words on the page stand to the right of his hands. There is the rope, so they get a place below it, on the empty road. */
const WORDS_BELOW = 0.62;
/** So quickly the loop goes into his hands. */
const CATCHES = 0.35;
/** When he comes near, the loop lifts itself up and beckons. The place is seen from the middle of the car. */
const BECKONS = { from: 5.2, x: -2.4, y: 0.72, z: 1.05, haste: 0.08 };
const WAVES = { aside: 0.16, down: 0.08, pace: 0.11 };

export const tiedAt = ({ x, y }: Pick<Tied, 'x' | 'y'>): Point => ({
  x: x + TIED.x,
  y: y + TIED.y,
  z: TIED.z,
});

/** Where one can hold the rope now. */
export function findGrip(car: Tied): Grip | null {
  const end = car.rope.at[LINKS];
  const neck = car.rope.at[LINKS - LOOP_LINKS];
  if (!end || !neck) return null;
  if (car.isHeld) return { at: { ...end, y: end.y - WORDS_BELOW }, root: tiedAt(car), ...HELD };
  return { at: end, root: neck, free: car.isClose ? LIES.takes : LIES.says, most: LIES.most };
}

export function isCloseTo({ at }: Rope, him: Spot): boolean {
  const neck = at[LINKS - LOOP_LINKS] ?? him;
  return Math.hypot(him.x - neck.x, him.z - neck.z) < CLOSE;
}

/** The rope is at its end: from where he is he cannot get farther away to this place. */
export function isTooFar(car: Tied, him: Spot, spot: Spot): boolean {
  const root = tiedAt(car);
  const farFrom = ({ x, z }: Spot) => Math.hypot(x - root.x, z - root.z);
  return car.isHeld && farFrom(spot) > Math.max(REACHES, farFrom(him));
}

/** What draws the loop: his hands, or its own wish to be taken. */
export function drawLoop(car: Tied, visitor: Walker, stretch: number): Draws | null {
  if (car.isHeld) return { to: handsOf(visitor, stretch), haste: CATCHES };
  const { from, y, z, haste } = BECKONS;
  const x = car.x + BECKONS.x;
  if (Math.hypot(visitor.x - x, visitor.z - z) > from) return null;
  const wave = Math.sin(car.steps * WAVES.pace);
  return { to: { x: x + wave * WAVES.aside, y: y - wave ** 2 * WAVES.down, z }, haste };
}
