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
}

/** Where the rope is tied to the bumper, seen from the middle of the car on the ground. */
const TIED: Point = { x: -1.52, y: 0.62, z: 0.3 };
/** So far away from the bumper he can stand before the rope is tight, and here he stretches it most. */
const HELD = { free: 1.3, most: 2.4 };
/** To take it he has to come to the loop itself, so this is measured from there. */
const LIES = { free: 0.35, most: 4 };
/** Farther away the rope does not let him go. */
const REACHES = 2.6;
/** The words on the page stand to the right of his hands. There is the rope, so they get a place below it, on the empty road. */
const WORDS_BELOW = 0.62;
/** So quickly the loop goes into his hands. */
const CATCHES = 0.35;

export const tiedAt = ({ x, y }: Pick<Tied, 'x' | 'y'>): Point => ({
  x: x + TIED.x,
  y: y + TIED.y,
  z: TIED.z,
});

export function gripOf(car: Tied): Grip | null {
  const end = car.rope.at[LINKS];
  const neck = car.rope.at[LINKS - LOOP_LINKS];
  if (!end || !neck) return null;
  return car.isHeld
    ? { at: { ...end, y: end.y - WORDS_BELOW }, root: tiedAt(car), ...HELD }
    : { at: end, root: neck, ...LIES };
}

/** The rope is at its end: from where he is he cannot get farther away to this place. */
export function isTooFar(car: Tied, him: Spot, spot: Spot): boolean {
  const root = tiedAt(car);
  const farFrom = ({ x, z }: Spot) => Math.hypot(x - root.x, z - root.z);
  return car.isHeld && farFrom(spot) > Math.max(REACHES, farFrom(him));
}

/** His hands draw the loop. */
export const drawLoop = (car: Tied, visitor: Walker, stretch: number): Draws | null =>
  car.isHeld ? { to: handsOf(visitor, stretch), haste: CATCHES } : null;
