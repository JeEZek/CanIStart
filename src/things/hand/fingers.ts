import { type BufferGeometry, LatheGeometry, Vector2 } from 'three/webgpu';
import { carve, PAINTED, POLISHED } from '../../shared/wood.ts';

export const HONEY = 0xeec08c;
export const DARK_WOOD = 0x85502f;

/** Orange like everything that somebody has to repair, but stronger, because light wood in the evening sun is nearly orange too. */
const ORANGE_PAINT = 0xff7a10;

const SIDES = 12;
/** How a finger swells and ends round: how high, and how much of its radius. */
const SWELLS = [
  [0, 0.62],
  [0.1, 0.92],
  [0.4, 1.02],
  [0.75, 0.88],
  [0.93, 0.55],
  [1, 0],
] as const;

interface Finger {
  readonly long: number;
  readonly radius: number;
  /** A finger that does not belong there is painted orange. */
  readonly isExtra: boolean;
}

/** Something that was made on a lathe: pairs of height and radius, turned around Y. */
export function turnWood(profile: readonly (readonly [number, number])[], sides: number) {
  return new LatheGeometry(
    profile.map(([high, radius]) => new Vector2(radius, high)),
    sides,
  );
}

/** A finger in one piece. It stands on its lower end. */
export function createFinger({ long, radius, isExtra }: Finger): BufferGeometry {
  const finger = turnWood(
    SWELLS.map(([high, out]) => [high * long, out * radius]),
    SIDES,
  );
  return carve(finger, isExtra ? ORANGE_PAINT : HONEY, isExtra ? PAINTED : POLISHED);
}
