import { type BufferGeometry, LatheGeometry, SphereGeometry, Vector2 } from 'three/webgpu';
import { carve, glue, PAINTED, POLISHED } from '../../shared/wood.ts';

export const HONEY = 0xeec08c;
export const DARK_WOOD = 0x85502f;

/** Orange like everything that somebody has to repair, but stronger, because light wood in the evening sun is nearly orange too. */
const ORANGE_PAINT = 0xff7a10;

const SIDES = 12;
/** A joint is a ball. Most of it is hidden between two parts. */
const JOINT = { radius: 0.86, sides: 10, rows: 5 };
/** How a rounded part swells between its ends: how high, and how much of its radius. */
const BARREL = [
  [0, 0.62],
  [0.1, 0.92],
  [0.45, 1.06],
  [0.88, 0.95],
  [1, 0.62],
] as const;
/** The last part ends round instead. */
const TIP = [
  [0, 0.62],
  [0.1, 0.92],
  [0.4, 1.02],
  [0.75, 0.88],
  [0.93, 0.55],
  [1, 0],
] as const;
/** Every part is a little thinner than the one below. */
const THINNER = 0.1;
/** Fingers of a relaxed hand bend to the front, more and more to their end. */
const BEND = 0.09;

interface Finger {
  /** How long its parts are, from the hand to the tip. */
  readonly parts: readonly number[];
  readonly radius: number;
  /** A finger that does not belong there has orange joints and an orange tip. */
  readonly isExtra: boolean;
}

/** Something that was made on a lathe: pairs of height and radius, turned around Y. */
export function turnWood(profile: readonly (readonly [number, number])[], sides: number) {
  return new LatheGeometry(
    profile.map(([high, radius]) => new Vector2(radius, high)),
    sides,
  );
}

/** A finger of a drawing puppet. It stands on its lowest joint and bends to Z. One that does not belong there is straight, `rubber.ts` bends it. */
export function createFinger({ parts, radius, isExtra }: Finger): BufferGeometry {
  const pieces: BufferGeometry[] = [];
  let low = 0;
  parts.forEach((long, i) => {
    const wide = radius * (1 - THINNER * i);
    const isTip = i === parts.length - 1;
    const joint = new SphereGeometry(wide * JOINT.radius, JOINT.sides, JOINT.rows);
    const part = turnWood(
      (isTip ? TIP : BARREL).map(([high, out]) => [high * (long - wide), out * wide]),
      SIDES,
    );
    pieces.push(
      carve(joint, isExtra ? ORANGE_PAINT : DARK_WOOD, isExtra ? PAINTED : POLISHED).translate(
        0,
        low,
        0,
      ),
      carve(
        part,
        isExtra && isTip ? ORANGE_PAINT : HONEY,
        isExtra && isTip ? PAINTED : POLISHED,
      ).translate(0, low + wide / 2, 0),
    );
    low += long;
  });
  return isExtra ? glue(pieces) : bend(glue(pieces));
}

function bend(finger: BufferGeometry): BufferGeometry {
  const place = finger.getAttribute('position');
  for (let i = 0; i < place.count; i++)
    place.setZ(i, place.getZ(i) + BEND * Math.max(0, place.getY(i)) ** 2);
  return finger;
}
